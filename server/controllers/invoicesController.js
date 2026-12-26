const crypto = require("crypto");
const mongoose = require("mongoose");
const Invoice = require("../models/Invoice");
const Notification = require("../models/Notification");
const { writeAudit } = require("../utils/audit");
const { publicInvoiceUrl } = require("../utils/publicUrl");
const { emailSubject, emailText, invoiceFacts, whatsappMessage } = require("../utils/invoiceMessage");
const { isEmailConfigured, sendInvoiceEmail } = require("../config/email");

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const toNumber = (v) => {
  const n = parseFloat(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const FIRM_STATE_CODE = "36";
const DUE_DAYS = 7;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
// Due date defaults to 7 days after the invoice date.
const defaultDueDate = (invoiceDate) => {
  const base = ISO_DATE.test(invoiceDate) ? new Date(`${invoiceDate}T00:00:00Z`) : new Date();
  base.setUTCDate(base.getUTCDate() + DUE_DAYS);
  return base.toISOString().slice(0, 10);
};

// Normalise the payload and recompute totals on the server so stored figures are consistent.
const buildInvoice = (body = {}) => {
  const items = (Array.isArray(body.items) ? body.items : [])
    .map((it) => ({
      description: String(it?.description || "").trim(),
      hsn: String(it?.hsn || "").trim(),
      amount: round2(toNumber(it?.amount)),
    }))
    .filter((it) => it.description || it.amount);
  const gstRate = toNumber(body.gstRate);
  const placeOfSupply = String(body.placeOfSupply || FIRM_STATE_CODE).trim();
  const subTotal = round2(items.reduce((sum, it) => sum + it.amount, 0));
  let taxTotal = 0;
  if (gstRate > 0) {
    if (placeOfSupply === FIRM_STATE_CODE) taxTotal = round2(round2((subTotal * gstRate) / 200) * 2);
    else taxTotal = round2((subTotal * gstRate) / 100);
  }
  const total = round2(subTotal + taxTotal);
  const previousBalance = round2(toNumber(body.previousBalance));
  const amountPaid = round2(toNumber(body.amountPaid));
  const clientId = body.clientId && mongoose.isValidObjectId(body.clientId) ? body.clientId : null;

  return {
    invoiceNumber: String(body.invoiceNumber || "").trim(),
    invoiceDate: String(body.invoiceDate || "").trim(),
    dueDate: ISO_DATE.test(String(body.dueDate || "").trim()) ? String(body.dueDate).trim() : defaultDueDate(String(body.invoiceDate || "").trim()),
    client: clientId,
    billName: String(body.billName || "").trim(),
    billAddress: String(body.billAddress || ""),
    billGstin: String(body.billGstin || "").trim().toUpperCase(),
    placeOfSupply,
    gstRate,
    items,
    previousBalance,
    amountPaid,
    notes: String(body.notes || ""),
    subTotal,
    taxTotal,
    total,
    balance: round2(total + previousBalance - amountPaid),
  };
};

const validate = (data) => {
  if (!data.invoiceNumber) return "Invoice number is required";
  if (!data.billName) return "Client (Bill To) name is required";
  if (!data.items.length) return "Add at least one item";
  if (data.subTotal <= 0) return "Invoice amount must be greater than zero";
  return "";
};

const duplicateNumber = (res, number) =>
  res.status(409).json({ success: false, message: `Invoice number ${number} is already used by another saved invoice` });

exports.listInvoices = async (req, res, next) => {
  try {
    const { search = "", limit = 50 } = req.query;
    const filter = {};
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ invoiceNumber: regex }, { billName: regex }, { billGstin: regex }];
    }
    const invoices = await Invoice.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(200, Math.max(1, Number(limit) || 50)))
      .lean();
    res.json({ success: true, invoices });
  } catch (err) {
    next(err);
  }
};

// Next serial for the financial year, e.g. ?fy=2627 -> highest INV/2627/<n> + 1.
exports.nextInvoiceNumber = async (req, res, next) => {
  try {
    const fy = String(req.query.fy || "").replace(/\D/g, "").slice(0, 4);
    if (fy.length !== 4) return res.status(400).json({ success: false, message: "Valid financial year is required" });
    const prefix = `INV/${fy}/`;
    const rows = await Invoice.find({ invoiceNumber: new RegExp(`^${escapeRegex(prefix)}\\d+$`) })
      .select("invoiceNumber")
      .lean();
    const max = rows.reduce((m, r) => Math.max(m, Number(r.invoiceNumber.slice(prefix.length)) || 0), 0);
    res.json({ success: true, lastSerial: max || null, nextNumber: max ? `${prefix}${max + 1}` : null });
  } catch (err) {
    next(err);
  }
};

exports.getInvoice = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Invoice not found" });
    const invoice = await Invoice.findById(req.params.id).lean();
    if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });
    res.json({ success: true, invoice });
  } catch (err) {
    next(err);
  }
};

exports.createInvoice = async (req, res, next) => {
  try {
    const data = buildInvoice(req.body);
    const problem = validate(data);
    if (problem) return res.status(400).json({ success: false, message: problem });
    if (await Invoice.exists({ invoiceNumber: data.invoiceNumber })) return duplicateNumber(res, data.invoiceNumber);
    const invoice = await Invoice.create({ ...data, createdBy: req.admin?._id, updatedBy: req.admin?._id });
    await writeAudit(req, "INVOICE_GENERATED", "INVOICES", `${req.admin?.email} saved invoice ${data.invoiceNumber} for ${data.billName}`);
    res.status(201).json({ success: true, invoice });
  } catch (err) {
    if (err?.code === 11000) return duplicateNumber(res, req.body?.invoiceNumber);
    next(err);
  }
};

exports.updateInvoice = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Invoice not found" });
    const data = buildInvoice(req.body);
    const problem = validate(data);
    if (problem) return res.status(400).json({ success: false, message: problem });
    if (await Invoice.exists({ invoiceNumber: data.invoiceNumber, _id: { $ne: req.params.id } })) {
      return duplicateNumber(res, data.invoiceNumber);
    }
    const invoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      { ...data, updatedBy: req.admin?._id },
      { new: true, runValidators: true }
    );
    if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });
    await writeAudit(req, "INVOICE_UPDATED", "INVOICES", `${req.admin?.email} updated invoice ${data.invoiceNumber} for ${data.billName}`);
    res.json({ success: true, invoice });
  } catch (err) {
    if (err?.code === 11000) return duplicateNumber(res, req.body?.invoiceNumber);
    next(err);
  }
};

exports.deleteInvoice = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Invoice not found" });
    const invoice = await Invoice.findByIdAndDelete(req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });
    await writeAudit(req, "INVOICE_DELETED", "INVOICES", `${req.admin?.email} deleted invoice ${invoice.invoiceNumber} for ${invoice.billName}`);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

/* ---------- sharing ---------- */

const newShareToken = () => crypto.randomBytes(24).toString("base64url");
const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32}$/;

const shareInfo = (invoice) => ({
  token: invoice.shareToken || "",
  sharedAt: invoice.sharedAt || null,
  views: invoice.shareViews || 0,
  lastViewedAt: invoice.shareLastViewedAt || null,
});

// Gives the invoice a public link token if it has none. Atomic: two requests at once
// (double click, React StrictMode, list + editor) always end up with the same link.
const ensureShareToken = async (req, id) => {
  const created = await Invoice.findOneAndUpdate(
    { _id: id, $or: [{ shareToken: { $exists: false } }, { shareToken: null }, { shareToken: "" }] },
    { $set: { shareToken: newShareToken(), sharedAt: new Date() } },
    { new: true }
  ).populate("client", "email phone partners");
  const invoice = created || (await Invoice.findById(id).populate("client", "email phone partners"));
  if (invoice && created) {
    await writeAudit(req, "INVOICE_SHARE_LINK_CREATED", "INVOICES", `${req.admin?.email} created a public link for invoice ${invoice.invoiceNumber}`);
  }
  return invoice;
};

const clientContact = (invoice) => {
  const c = invoice.client || {};
  const partner = (c.partners || []).find((p) => p.email || p.phone) || {};
  return { email: c.email || partner.email || "", phone: c.phone || partner.phone || "" };
};

// Turns on the public link and returns it with the ready-to-send WhatsApp / email wording.
exports.shareInvoice = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Invoice not found" });
    const invoice = await ensureShareToken(req, req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });
    const url = publicInvoiceUrl(req, invoice.shareToken);
    res.json({
      success: true,
      share: {
        ...shareInfo(invoice),
        url,
        contact: clientContact(invoice),
        emailConfigured: isEmailConfigured(),
        messages: {
          whatsapp: whatsappMessage(invoice, url),
          emailSubject: emailSubject(invoice),
          emailText: emailText(invoice, url),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

const EMAIL_PATTERN = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
const parseEmails = (value) =>
  String(value || "")
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

// Emails the invoice to the client: PDF attached (built in the browser, sent as base64) and the public link in the body.
exports.emailInvoice = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Invoice not found" });
    const to = parseEmails(req.body?.to);
    const cc = parseEmails(req.body?.cc);
    if (!to.length) return res.status(400).json({ success: false, message: "Enter the client's email address" });
    const invalid = [...to, ...cc].find((e) => !EMAIL_PATTERN.test(e));
    if (invalid) return res.status(400).json({ success: false, message: `${invalid} is not a valid email address` });
    if (to.length + cc.length > 10) return res.status(400).json({ success: false, message: "Send to at most 10 addresses at a time" });
    if (!isEmailConfigured()) return res.status(503).json({ success: false, message: "Email is not set up on the server yet. Please contact the administrator." });

    const pdf = Buffer.from(String(req.body?.pdfBase64 || "").replace(/^data:[^,]*,/, ""), "base64");
    if (pdf.length < 100 || pdf.subarray(0, 5).toString() !== "%PDF-") {
      return res.status(400).json({ success: false, message: "The invoice PDF is missing. Please try again." });
    }

    const invoice = await ensureShareToken(req, req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });
    const url = publicInvoiceUrl(req, invoice.shareToken);
    const filename = String(req.body?.fileName || `${invoice.billName} - ${invoice.invoiceNumber}.pdf`)
      .replace(/[\\/:*?"<>|\r\n]+/g, "-")
      .slice(0, 150);

    await sendInvoiceEmail({
      to: to.join(", "),
      cc: cc.join(", "),
      subject: emailSubject(invoice),
      text: emailText(invoice, url),
      facts: invoiceFacts(invoice),
      link: url,
      attachment: { filename: /\.pdf$/i.test(filename) ? filename : `${filename}.pdf`, content: pdf },
    });

    await Notification.create({
      user: req.admin._id,
      url: `/admin/invoices/${invoice._id}`,
      title: "Invoice emailed",
      message: `${filename} emailed to ${to.join(", ")}.`,
      type: "invoice_emailed",
    });
    await writeAudit(req, "INVOICE_EMAILED", "INVOICES", `${req.admin?.email} emailed invoice ${invoice.invoiceNumber} to ${[...to, ...cc].join(", ")}`);
    res.json({ success: true, message: `Invoice emailed to ${to.join(", ")}` });
  } catch (err) {
    if (err?.code === "EMAIL_CONFIG_MISSING") return res.status(503).json({ success: false, message: "Email is not set up on the server yet." });
    // Any mail-transport failure (refused login, unreachable or blocked SMTP port, timeout,
    // DNS) gets a clear 502 instead of a generic 500, with the real cause in the logs.
    const MAIL_ERRORS = ["EAUTH", "ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ECONNREFUSED", "ECONNRESET", "EENVELOPE", "EMESSAGE"];
    if (err?.responseCode || MAIL_ERRORS.includes(err?.code)) {
      console.error("[invoice-email-failed]", err.code, err.message);
      return res.status(502).json({ success: false, message: "The email server did not accept the message. Please try again in a moment." });
    }
    next(err);
  }
};

// Turns the public link off; the old link stops working immediately.
exports.unshareInvoice = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Invoice not found" });
    const invoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      { $unset: { shareToken: 1 }, $set: { sharedAt: null, shareViews: 0, shareLastViewedAt: null } },
      { new: true }
    );
    if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });
    await writeAudit(req, "INVOICE_SHARE_LINK_REVOKED", "INVOICES", `${req.admin?.email} disabled the public link for invoice ${invoice.invoiceNumber}`);
    res.json({ success: true, share: shareInfo(invoice) });
  } catch (err) {
    next(err);
  }
};

// Records a download or share in the user's notifications, e.g. "S INFRA - INV/2627/126.pdf downloaded".
const ACTIVITY = {
  downloaded: { title: "Invoice downloaded", verb: "downloaded", audit: "INVOICE_DOWNLOADED" },
  shared_file: { title: "Invoice shared", verb: "shared as a PDF file", audit: "INVOICE_SHARED_FILE" },
  shared_link: { title: "Invoice link shared", verb: "shared as a link", audit: "INVOICE_SHARED_LINK" },
};

exports.recordActivity = async (req, res, next) => {
  try {
    const activity = ACTIVITY[req.body?.action];
    if (!activity) return res.status(400).json({ success: false, message: "Unknown invoice activity" });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Invoice not found" });
    const invoice = await Invoice.findById(req.params.id).select("invoiceNumber billName").lean();
    if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found" });
    const fileName = String(req.body?.fileName || `${invoice.billName} - ${invoice.invoiceNumber}.pdf`).slice(0, 200);
    const notification = await Notification.create({
      user: req.admin._id,
      url: `/admin/invoices/${invoice._id}`,
      title: activity.title,
      message: `${fileName} ${activity.verb}.`,
      type: `invoice_${req.body.action}`,
    });
    await writeAudit(req, activity.audit, "INVOICES", `${req.admin?.email} ${activity.verb} invoice ${invoice.invoiceNumber} (${fileName})`);
    res.status(201).json({ success: true, notification });
  } catch (err) {
    next(err);
  }
};

// Public, no sign-in: the invoice behind a share link. Returns only what is printed on the invoice.
exports.getSharedInvoice = async (req, res, next) => {
  try {
    const token = String(req.params.token || "");
    if (!SHARE_TOKEN_PATTERN.test(token)) return res.status(404).json({ success: false, message: "This invoice link is invalid or has been disabled." });
    const invoice = await Invoice.findOneAndUpdate(
      { shareToken: token },
      { $inc: { shareViews: 1 }, $set: { shareLastViewedAt: new Date() } },
      { new: true }
    )
      .select("-_id invoiceNumber invoiceDate billName billAddress billGstin placeOfSupply gstRate items previousBalance amountPaid notes subTotal taxTotal total balance")
      .lean();
    if (!invoice) return res.status(404).json({ success: false, message: "This invoice link is invalid or has been disabled." });
    res.set("Cache-Control", "no-store");
    res.set("X-Robots-Tag", "noindex, nofollow");
    res.json({ success: true, invoice });
  } catch (err) {
    next(err);
  }
};
