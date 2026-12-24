const Client = require("../models/Client");
const BillingItem = require("../models/BillingItem");
const Task = require("../models/Task");
const Invoice = require("../models/Invoice");
const Notification = require("../models/Notification");
const { writeAudit } = require("../utils/audit");

const RETURN_FREQUENCIES = ["MONTHLY", "QUARTERLY", "YEARLY", "COMPOSITION", "NONE"];

const returnFrequencySortExpression = {
  $switch: {
    branches: [
      { case: { $eq: ["$returnFrequency", "MONTHLY"] }, then: 0 },
      { case: { $eq: ["$returnFrequency", "QUARTERLY"] }, then: 1 },
      { case: { $eq: ["$returnFrequency", "YEARLY"] }, then: 2 },
      { case: { $in: ["$returnFrequency", ["COMPOSITION", "OTHER"]] }, then: 3 },
    ],
    default: 4,
  },
};

const billingSummaryPipeline = (clientIds, groupByClient = true) => {
  const balanceExpression = {
    $subtract: [
      { $ifNull: ["$amount", 0] },
      { $ifNull: ["$paidAmount", 0] },
    ],
  };

  return [
    {
      $match: {
        client: { $in: clientIds },
        isInvoiceGroupPrimary: { $ne: false },
        invoiceRaisedAt: { $exists: true, $ne: null },
      },
    },
    {
      $group: {
        _id: groupByClient ? "$client" : null,
        paymentPendingAmount: {
          $sum: {
            $cond: [{ $gt: [balanceExpression, 0] }, balanceExpression, 0],
          },
        },
        invoicesRaisedCount: { $sum: 1 },
        pendingInvoicesCount: {
          $sum: {
            $cond: [{ $gt: [balanceExpression, 0] }, 1, 0],
          },
        },
      },
    },
  ];
};

const serialize = (client, billingSummary = {}) => ({
  id: client._id,
  name: client.name,
  companyName: client.companyName,
  clientType: client.clientType,
  contactPerson: client.contactPerson,
  email: client.email,
  phone: client.phone,
  partners: client.partners || [],
  pan: client.pan,
  gstin: client.gstin,
  address: client.address,
  service: client.service,
  returnFrequency: client.returnFrequency === "OTHER" ? "COMPOSITION" : client.returnFrequency || "NONE",
  status: client.status,
  notes: client.notes,
  paymentPendingAmount: billingSummary.paymentPendingAmount || 0,
  invoicesRaisedCount: billingSummary.invoicesRaisedCount || 0,
  pendingInvoicesCount: billingSummary.pendingInvoicesCount || 0,
  createdAt: client.createdAt,
  updatedAt: client.updatedAt,
});

const normalizeClientPayload = (payload) => {
  const body = { ...payload };
  const partners = Array.isArray(body.partners)
    ? body.partners.map((partner) => ({
        name: partner?.name || "",
        phone: partner?.phone || "",
        email: partner?.email || "",
        address: partner?.address || "",
      })).filter((partner) => partner.name || partner.phone || partner.email || partner.address)
    : [];

  body.companyName = String(body.companyName || "").toUpperCase();
  body.returnFrequency = RETURN_FREQUENCIES.includes(body.returnFrequency)
    ? body.returnFrequency
    : "NONE";
  body.partners = body.clientType === "Partnership" ? partners : [];

  if (body.clientType === "Partnership") {
    const primaryPartner = body.partners[0] || body.partners.find(
      (partner) => partner.phone || partner.email || partner.name || partner.address,
    );
    body.phone = primaryPartner?.phone || "";
    body.email = primaryPartner?.email || "";
    body.contactPerson = primaryPartner?.name || "";
  }

  return body;
};

exports.listClients = async (req, res, next) => {
  try {
    const { search = "", status = "", billing = "", page = 1, limit = 10 } = req.query;
    const showAll = String(limit).toLowerCase() === "all";
    const numericLimit = Math.max(1, Number(limit) || 10);
    const currentPage = showAll ? 1 : Math.max(1, Number(page) || 1);
    const filter = {};
    if (status && status !== "All") filter.status = status;
    if (search) {
      // Escape the text so symbols like "(" or "+" are matched literally instead of breaking the query.
      const regex = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { name: regex },
        { companyName: regex },
        { contactPerson: regex },
        { email: regex },
        { phone: regex },
        { pan: regex },
        { gstin: regex },
        { service: regex },
        { clientType: regex },
        { "partners.name": regex },
        { "partners.email": regex },
        { "partners.phone": regex },
      ];
    }
    // Card totals ignore the billing filter, so they stay put while a card is used as a filter.
    const summaryFilter = { ...filter };
    if (billing) {
      const baseBillingMatch = {
        isInvoiceGroupPrimary: { $ne: false },
        invoiceRaisedAt: { $exists: true, $ne: null },
      };
      let billingClientIds = [];

      if (billing === "PAYMENT_PENDING") {
        const balanceExpression = {
          $subtract: [
            { $ifNull: ["$amount", 0] },
            { $ifNull: ["$paidAmount", 0] },
          ],
        };
        billingClientIds = (
          await BillingItem.aggregate([
            { $match: baseBillingMatch },
            { $match: { $expr: { $gt: [balanceExpression, 0] } } },
            { $group: { _id: "$client" } },
          ])
        ).map((item) => item._id);
      } else if (billing === "PAID") {
        billingClientIds = await BillingItem.distinct("client", {
          ...baseBillingMatch,
          status: "PAID",
        });
      } else if (billing === "INVOICE_RAISED") {
        billingClientIds = await BillingItem.distinct("client", baseBillingMatch);
      }

      filter._id = { $in: billingClientIds };
    }

    const skip = (currentPage - 1) * numericLimit;
    const [clients, total, matchingClientIds] = await Promise.all([
      Client.aggregate([
        { $match: filter },
        {
          $addFields: {
            returnFrequencySort: returnFrequencySortExpression,
            clientNameSort: {
              $toUpper: {
                $ifNull: [
                  {
                    $cond: [
                      { $ne: [{ $ifNull: ["$companyName", ""] }, ""] },
                      "$companyName",
                      "$name",
                    ],
                  },
                  "",
                ],
              },
            },
          },
        },
        { $sort: { returnFrequencySort: 1, clientNameSort: 1, createdAt: -1 } },
        ...(showAll ? [] : [{ $skip: skip }, { $limit: numericLimit }]),
        { $project: { returnFrequencySort: 0, clientNameSort: 0 } },
      ]),
      Client.countDocuments(filter),
      Client.distinct("_id", filter),
    ]);
    const clientIds = clients.map((client) => client._id);
    const pendingTotals = clientIds.length
      ? await BillingItem.aggregate(billingSummaryPipeline(clientIds, true))
      : [];
    const summaryClientIds = billing ? await Client.distinct("_id", summaryFilter) : matchingClientIds;
    const [billingTotals = {}] = summaryClientIds.length
      ? await BillingItem.aggregate(billingSummaryPipeline(summaryClientIds, false))
      : [];
    const billingByClient = new Map(
      pendingTotals.map((item) => [
        String(item._id),
        {
          paymentPendingAmount: Math.max(0, Number(item.paymentPendingAmount || 0)),
          invoicesRaisedCount: Number(item.invoicesRaisedCount || 0),
          pendingInvoicesCount: Number(item.pendingInvoicesCount || 0),
        },
      ])
    );

    res.json({
      success: true,
      clients: clients.map((client) => serialize(client, billingByClient.get(String(client._id)) || {})),
      total,
      page: currentPage,
      pages: showAll ? 1 : Math.ceil(total / numericLimit),
      summary: {
        totalClients: billing ? summaryClientIds.length : total,
        invoicesRaisedCount: Number(billingTotals.invoicesRaisedCount || 0),
        pendingInvoicesCount: Number(billingTotals.pendingInvoicesCount || 0),
        paymentPendingAmount: Math.max(0, Number(billingTotals.paymentPendingAmount || 0)),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.createClient = async (req, res, next) => {
  try {
    if (!req.body.name) {
      return res.status(400).json({ success: false, message: "Client name is required" });
    }

    const client = await Client.create({ ...normalizeClientPayload(req.body), createdBy: req.admin._id });
    await writeAudit(req, "CLIENT_CREATED", "CLIENTS", `${req.admin.email} created client ${client.name}`);
    res.status(201).json({ success: true, client: serialize(client) });
  } catch (err) {
    next(err);
  }
};

exports.getClient = async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ success: false, message: "Client not found" });
    res.json({ success: true, client: serialize(client) });
  } catch (err) {
    next(err);
  }
};

exports.updateClient = async (req, res, next) => {
  try {
    const protectedFields = ["_id", "id", "createdBy", "createdAt", "updatedAt"];
    protectedFields.forEach((field) => delete req.body[field]);

    const client = await Client.findByIdAndUpdate(req.params.id, normalizeClientPayload(req.body), {
      new: true,
      runValidators: true,
    });
    if (!client) return res.status(404).json({ success: false, message: "Client not found" });
    await writeAudit(req, "CLIENT_UPDATED", "CLIENTS", `${req.admin.email} updated client ${client.name}`);
    res.json({ success: true, client: serialize(client) });
  } catch (err) {
    next(err);
  }
};

// Changes only the status, so a quick Active / Inactive switch cannot touch other fields.
exports.updateClientStatus = async (req, res, next) => {
  try {
    const status = String(req.body?.status || "");
    if (!["Active", "Inactive"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }
    const client = await Client.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
    if (!client) return res.status(404).json({ success: false, message: "Client not found" });
    await writeAudit(req, "CLIENT_STATUS_UPDATED", "CLIENTS", `${req.admin.email} marked client ${client.name} as ${status}`);
    res.json({ success: true, client: serialize(client) });
  } catch (err) {
    next(err);
  }
};

exports.deleteClient = async (req, res, next) => {
  try {
    const client = await Client.findByIdAndDelete(req.params.id);
    if (!client) return res.status(404).json({ success: false, message: "Client not found" });
    // Remove the client's work so it no longer counts in task lists, reminders and the
    // dashboard billing totals. Tax invoices are kept: they are legal records and carry
    // the billed name and address themselves.
    const tasks = await Task.find({ client: client._id }).select("_id").lean();
    const taskIds = tasks.map((t) => t._id);
    const [removedTasks, removedBilling] = await Promise.all([
      Task.deleteMany({ _id: { $in: taskIds } }),
      BillingItem.deleteMany({ client: client._id }),
      Notification.deleteMany({ task: { $in: taskIds } }),
      Invoice.updateMany({ client: client._id }, { $set: { client: null } }),
    ]);
    await writeAudit(
      req,
      "CLIENT_DELETED",
      "CLIENTS",
      `${req.admin.email} deleted client ${client.name} with ${removedTasks.deletedCount} task(s) and ${removedBilling.deletedCount} billing item(s)`
    );
    res.json({ success: true, message: "Client deleted" });
  } catch (err) {
    next(err);
  }
};
