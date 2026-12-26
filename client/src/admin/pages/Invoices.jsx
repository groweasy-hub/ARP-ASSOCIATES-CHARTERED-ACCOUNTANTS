import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import styled, { createGlobalStyle } from "styled-components";
import api from "../api";
import { toast } from "../components/Toast";
import InvoiceShareDialog from "../components/InvoiceShareDialog";
import { createInvoicePdfBlob, downloadInvoicePdf, invoiceFileName, requestNotificationPermission } from "../utils/invoicePdf";
import { isShareCancel, reportInvoiceActivity } from "../utils/invoiceActivity";

/*
 * Tax invoice generator. The preview reproduces the firm's Zoho-style
 * tax invoice (INV/2627/126) on an A4 page measured in PDF points, using the
 * coordinates of the original document. The letterhead logo is the original
 * image embedded in that PDF, served unchanged from /images.
 */

const LETTERHEAD_SRC = "/images/arp-invoice-letterhead.jpg";
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;700&display=swap";
const SERIAL_KEY = "arp-invoice-last-serial";

// Fixed firm details printed under the letterhead logo, exactly as on the original invoice.
const FIRM_LINES = [
  "1-11-122, Shyamlal Buildings",
  "Begumpet",
  "Hyderabad Telangana 500016",
  "India",
  "GSTIN 36AAPFA6860R1ZJ",
];

const DEFAULT_NOTES = [
  "Account Name        : ARP & Associates",
  "HDFC Account No  : 50200026191981",
  "IFSC Code               : HDFC0000621",
  "Bank Name              : HDFC Bank",
  "Branch                     : Begumpet Extn Ctr Branch",
].join("\n");

const STATES = [
  ["01", "Jammu and Kashmir"], ["02", "Himachal Pradesh"], ["03", "Punjab"], ["04", "Chandigarh"],
  ["05", "Uttarakhand"], ["06", "Haryana"], ["07", "Delhi"], ["08", "Rajasthan"], ["09", "Uttar Pradesh"],
  ["10", "Bihar"], ["11", "Sikkim"], ["12", "Arunachal Pradesh"], ["13", "Nagaland"], ["14", "Manipur"],
  ["15", "Mizoram"], ["16", "Tripura"], ["17", "Meghalaya"], ["18", "Assam"], ["19", "West Bengal"],
  ["20", "Jharkhand"], ["21", "Odisha"], ["22", "Chhattisgarh"], ["23", "Madhya Pradesh"], ["24", "Gujarat"],
  ["26", "Dadra and Nagar Haveli and Daman and Diu"], ["27", "Maharashtra"], ["29", "Karnataka"], ["30", "Goa"],
  ["31", "Lakshadweep"], ["32", "Kerala"], ["33", "Tamil Nadu"], ["34", "Puducherry"],
  ["35", "Andaman and Nicobar Islands"], ["36", "Telangana"], ["37", "Andhra Pradesh"], ["38", "Ladakh"],
  ["97", "Other Territory"],
];
const FIRM_STATE_CODE = "36";

/* ---------- helpers ---------- */

const pad = (n) => String(n).padStart(2, "0");
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const formatDate = (iso) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};
// Payment is due 7 days after the invoice date unless changed.
const DUE_DAYS = 7;
export const defaultDueDate = (iso) => {
  const d = iso ? new Date(`${iso}T00:00:00`) : new Date();
  d.setDate(d.getDate() + DUE_DAYS);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const financialYearCode = (iso) => {
  const d = iso ? new Date(`${iso}T00:00:00`) : new Date();
  const start = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${String(start).slice(-2)}${String(start + 1).slice(-2)}`;
};
const previousMonthLabel = (iso) => {
  const d = iso ? new Date(`${iso}T00:00:00`) : new Date();
  const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  return prev.toLocaleString("en-US", { month: "long", year: "numeric" });
};
const toNumber = (v) => {
  const n = parseFloat(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const money = (n) =>
  Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven",
  "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const twoDigits = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : ""));
const threeDigits = (n) => {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${ONES[h]} Hundred` : "", r ? twoDigits(r) : ""].filter(Boolean).join(" ");
};
const integerWords = (n) => {
  if (n === 0) return "Zero";
  const parts = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;
  if (crore) parts.push(`${integerWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));
  return parts.join(" ");
};
const amountInWords = (amount) => {
  const total = round2(amount);
  const rupees = Math.floor(total);
  const paise = Math.round((total - rupees) * 100);
  return `Indian Rupee ${integerWords(rupees)}${paise ? ` and ${twoDigits(paise)} Paise` : ""} Only`;
};

const clientId = (c) => String(c?.id || c?._id || "");
const clientDisplayName = (c) => (c.companyName || c.name || "").toUpperCase();

const newItem = (invoiceDate) => ({
  description: `Accounting,GST&TDS Consultancy Services-${previousMonthLabel(invoiceDate)}`,
  hsn: "998210",
  amount: "",
});

const nextInvoiceNumber = (invoiceDate) => {
  const last = Number(localStorage.getItem(SERIAL_KEY)) || 0;
  return `INV/${financialYearCode(invoiceDate)}/${last ? last + 1 : ""}`;
};

const blankInvoice = () => {
  const date = todayISO();
  return {
    savedId: "",
    invoiceNumber: nextInvoiceNumber(date),
    invoiceDate: date,
    dueDate: defaultDueDate(date),
    clientId: "",
    billName: "",
    billAddress: "",
    billGstin: "",
    placeOfSupply: FIRM_STATE_CODE,
    gstRate: "18",
    items: [newItem(date)],
    previousBalance: "",
    amountPaid: "",
    notes: DEFAULT_NOTES,
  };
};

// Shape sent to / received from the /invoices API.
const toPayload = (inv) => ({
  ...inv,
  items: inv.items.map((it) => ({ description: it.description, hsn: it.hsn, amount: toNumber(it.amount) })),
  previousBalance: toNumber(inv.previousBalance),
  amountPaid: toNumber(inv.amountPaid),
  gstRate: toNumber(inv.gstRate),
});
const amountField = (n) => (Number(n) ? String(n) : "");
export const fromSaved = (doc) => ({
  savedId: String(doc._id),
  invoiceNumber: doc.invoiceNumber || "",
  invoiceDate: doc.invoiceDate || todayISO(),
  dueDate: doc.dueDate || defaultDueDate(doc.invoiceDate || todayISO()),
  clientId: doc.client ? String(doc.client) : "",
  billName: doc.billName || "",
  billAddress: doc.billAddress || "",
  billGstin: doc.billGstin || "",
  placeOfSupply: doc.placeOfSupply || FIRM_STATE_CODE,
  gstRate: String(doc.gstRate ?? 18),
  items: (doc.items || []).map((it) => ({ description: it.description || "", hsn: it.hsn || "", amount: amountField(it.amount) })),
  previousBalance: amountField(doc.previousBalance),
  amountPaid: amountField(doc.amountPaid),
  notes: doc.notes ?? DEFAULT_NOTES,
});

const rememberSerial = (invoiceNumber) => {
  const serial = Number(String(invoiceNumber).split("/").pop());
  if (Number.isFinite(serial) && serial > (Number(localStorage.getItem(SERIAL_KEY)) || 0)) {
    localStorage.setItem(SERIAL_KEY, String(serial));
  }
};

// Ask the server for the next free number in the invoice date's financial year.
const fetchNextNumber = async (invoiceDate) => {
  const res = await api.get(`/invoices/next-number?fy=${financialYearCode(invoiceDate)}`);
  if (res?.success && res.lastSerial) rememberSerial(res.nextNumber.replace(/\d+$/, String(res.lastSerial)));
  return res?.success && res.nextNumber ? res.nextNumber : nextInvoiceNumber(invoiceDate);
};

export const computeTotals = (inv) => {
  const subTotal = round2(inv.items.reduce((sum, it) => sum + toNumber(it.amount), 0));
  const rate = toNumber(inv.gstRate);
  const intraState = inv.placeOfSupply === FIRM_STATE_CODE;
  const taxes = [];
  if (rate > 0) {
    if (intraState) {
      const half = rate / 2;
      const each = round2((subTotal * half) / 100);
      taxes.push({ label: `CGST${half} (${half}%)`, amount: each });
      taxes.push({ label: `SGST${half} (${half}%)`, amount: each });
    } else {
      taxes.push({ label: `IGST${rate} (${rate}%)`, amount: round2((subTotal * rate) / 100) });
    }
  }
  const total = round2(subTotal + taxes.reduce((s, t) => s + t.amount, 0));
  const previous = round2(toNumber(inv.previousBalance));
  const paid = round2(toNumber(inv.amountPaid));
  return { subTotal, taxes, total, previous, paid, balance: round2(total + previous - paid) };
};

/* ---------- invoice document (inline styles so it prints identically) ---------- */

const PAGE_W = 595.42;
const PAGE_H = 841.69;
const PT_TO_PX = 96 / 72;
const INK = "#333333";

const s = {
  page: {
    position: "relative",
    width: `${PAGE_W}pt`,
    minHeight: `${PAGE_H}pt`,
    boxSizing: "border-box",
    background: "#ffffff",
    color: INK,
    fontFamily: "'Open Sans', sans-serif",
    fontSize: "10.01pt",
    lineHeight: "13.25pt",
    paddingBottom: "60pt",
    WebkitPrintColorAdjust: "exact",
    printColorAdjust: "exact",
  },
  abs: (left, top, extra = {}) => ({ position: "absolute", left: `${left}pt`, top: `${top}pt`, whiteSpace: "nowrap", ...extra }),
  absR: (right, top, extra = {}) => ({ position: "absolute", right: `${PAGE_W - right}pt`, top: `${top}pt`, whiteSpace: "nowrap", textAlign: "right", ...extra }),
  line: (size, extra = {}) => ({ fontSize: `${size}pt`, lineHeight: `${(size * 1.3618).toFixed(2)}pt`, ...extra }),
};

const cell = {
  head: { background: "#3c3d3a", color: "#ffffff", fontSize: "9pt", lineHeight: "12.26pt", fontWeight: 400, height: "24pt", boxSizing: "border-box", padding: "7.13pt 0 0", verticalAlign: "top" },
  body: { color: "#000000", fontSize: "9pt", lineHeight: "12.26pt", padding: "7.98pt 0 6.27pt", verticalAlign: "top", borderBottom: "0.75pt solid #adadad" },
};

const totalRow = { fontSize: "9pt", lineHeight: "12.26pt", color: "#000000", padding: "7.73pt 0 6.91pt" };

export function InvoiceDocument({ invoice, totals }) {
  const addressLines = (invoice.billAddress || "").split("\n").map((l) => l.trimEnd()).filter((l) => l.trim());
  const state = STATES.find(([code]) => code === invoice.placeOfSupply);

  return (
    <div data-invoice-doc="" style={s.page}>
      {/* Letterhead: original image, original position and size */}
      <img
        src={LETTERHEAD_SRC}
        alt="ARP & Associates, Chartered Accountants"
        width={573}
        height={117}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: "573px",
          height: "117px",
          maxWidth: "none",
          display: "block",
          transformOrigin: "0 0",
          // 225pt x 45.94pt at (46.35pt, 57.15pt), the exact placement in the original PDF
          transform: `translate(${46.35 * PT_TO_PX}px, ${57.15 * PT_TO_PX}px) scale(${(225 * PT_TO_PX) / 573}, ${(45.94 * PT_TO_PX) / 117})`,
        }}
      />
      {FIRM_LINES.map((text, i) => (
        <div key={text} style={s.abs(46.3, [113.56, 126.76, 139.96, 153.26, 166.46][i], s.line(10.01))}>{text}</div>
      ))}

      <div style={s.absR(559.9, 57.28, { ...s.line(19.99), color: "#000000" })}>TAX INVOICE</div>
      <div data-bold="" style={s.absR(559.8, 84.1, { ...s.line(10.01), fontWeight: 700 })}># {invoice.invoiceNumber}</div>
      <div data-bold="" style={s.absR(559.8, 114.12, { ...s.line(7.99), fontWeight: 700 })}>Balance Due</div>
      <div data-bold="" style={s.absR(559.9, 126.1, { ...s.line(12), fontWeight: 700 })}>{money(totals.balance)}</div>

      {/* Body flows from the Bill To block so long addresses and many items push content down */}
      <div style={{ paddingTop: "204.24pt", paddingLeft: "45.6pt", paddingRight: `${PAGE_W - 560.63}pt` }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ paddingLeft: "0.7pt", minWidth: 0 }}>
            <div>Bill To </div>
            <div data-bold="" style={{ fontSize: "9pt", lineHeight: "12.6pt", fontWeight: 700, marginTop: "0.8pt" }}>{invoice.billName || "\u00a0"}</div>
            <div style={{ marginTop: "0.35pt" }}>
              {addressLines.map((l, i) => (
                <div key={i}>{l}</div>
              ))}
              {invoice.billGstin && <div>GSTIN {invoice.billGstin}</div>}
            </div>
          </div>
          <div style={{ display: "flex", width: `${559.9 - 387.3}pt`, justifyContent: "space-between", marginBottom: "4.28pt", marginRight: "0.72pt", flex: "0 0 auto" }}>
            <span>Invoice Date :</span>
            <span>{formatDate(invoice.invoiceDate)}</span>
          </div>
        </div>

        <div style={{ marginTop: "16.1pt" }}>
          Place Of Supply: {state ? `${state[1]} (${state[0]})` : ""}
        </div>

        <table style={{ width: "100%", marginTop: "14.12pt", borderCollapse: "collapse", tableLayout: "fixed" }}>
          <colgroup>
            <col style={{ width: "25.73pt" }} />
            <col />
            <col style={{ width: "77.21pt" }} />
            <col style={{ width: "77.22pt" }} />
          </colgroup>
          <thead>
            <tr>
              <th style={{ ...cell.head, textAlign: "center", paddingLeft: "3.86pt" }}>#</th>
              <th style={{ ...cell.head, textAlign: "left", paddingLeft: "14.97pt" }}>Item &amp; Description</th>
              <th style={{ ...cell.head, textAlign: "right", paddingRight: "7.51pt" }}>HSN/SAC</th>
              <th style={{ ...cell.head, textAlign: "right", paddingRight: "7.53pt" }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((it, i) => (
              <tr key={i}>
                <td style={{ ...cell.body, textAlign: "center", paddingLeft: "3.86pt" }}>{i + 1}</td>
                <td style={{ ...cell.body, paddingLeft: "14.97pt", paddingRight: "8pt" }}>
                  <div style={{ fontSize: "7.99pt", lineHeight: "10.88pt", color: INK, marginTop: "0.7pt", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                    {it.description}
                  </div>
                </td>
                <td style={{ ...cell.body, textAlign: "right", paddingRight: "7.51pt" }}>{it.hsn}</td>
                <td style={{ ...cell.body, textAlign: "right", paddingRight: "7.53pt" }}>{money(toNumber(it.amount))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table style={{ width: `${560.63 - 303.11}pt`, marginLeft: "auto", marginTop: "1.36pt", borderCollapse: "collapse", tableLayout: "fixed" }}>
          <colgroup>
            <col />
            <col style={{ width: `${560.63 - 459.38}pt` }} />
          </colgroup>
          <tbody>
            <tr>
              <td style={{ ...totalRow, textAlign: "right", paddingRight: "7.48pt" }}>Sub Total</td>
              <td style={{ ...totalRow, textAlign: "right", paddingRight: "7.53pt" }}>{money(totals.subTotal)}</td>
            </tr>
            {totals.taxes.map((t) => (
              <tr key={t.label}>
                <td style={{ ...totalRow, textAlign: "right", paddingRight: "7.48pt" }}>{t.label}</td>
                <td style={{ ...totalRow, textAlign: "right", paddingRight: "7.53pt" }}>{money(t.amount)}</td>
              </tr>
            ))}
            <tr>
              <td data-bold="" style={{ ...totalRow, textAlign: "right", paddingRight: "7.48pt", fontWeight: 700 }}>Total</td>
              <td data-bold="" style={{ ...totalRow, textAlign: "right", paddingRight: "7.53pt", fontWeight: 700 }}>{money(totals.total)}</td>
            </tr>
            {totals.previous > 0 && (
              <tr>
                <td style={{ ...totalRow, textAlign: "right", paddingRight: "7.48pt" }}>Previous Balance</td>
                <td style={{ ...totalRow, textAlign: "right", paddingRight: "7.53pt" }}>{money(totals.previous)}</td>
              </tr>
            )}
            {totals.paid > 0 && (
              <tr>
                <td style={{ ...totalRow, textAlign: "right", paddingRight: "7.48pt" }}>Payment Made</td>
                <td style={{ ...totalRow, textAlign: "right", paddingRight: "7.53pt", color: "#ff0000" }}>(-) {money(totals.paid)}</td>
              </tr>
            )}
            <tr>
              <td data-bold="" style={{ ...totalRow, padding: "9.3pt 7.48pt 8.44pt 0", textAlign: "right", fontWeight: 700, background: "#f5f4f3" }}>Balance Due</td>
              <td data-bold="" style={{ ...totalRow, padding: "9.3pt 7.53pt 8.44pt 0", textAlign: "right", fontWeight: 700, background: "#f5f4f3" }}>{money(totals.balance)}</td>
            </tr>
          </tbody>
        </table>

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "7.76pt" }}>
          <span style={{ ...s.line(10.01), whiteSpace: "nowrap" }}>Total In Words:</span>
          <span data-bold="" style={{ ...s.line(10.01), lineHeight: "13.65pt", width: `${560.63 - 431.9}pt`, marginLeft: "7.9pt", marginTop: "0.9pt", fontWeight: 700, fontStyle: "italic", flex: "0 0 auto" }}>
            {amountInWords(totals.total)}
          </span>
        </div>

        {/* Notes heading and bank details are 2px (1.5pt) larger than the original document */}
        <div style={{ ...s.line(11.51), marginTop: "36.15pt" }}>Notes</div>
        <div style={{ fontSize: "9.49pt", lineHeight: "12.5pt", marginTop: "5.23pt", whiteSpace: "pre-wrap" }}>{invoice.notes}</div>

        <div style={{ position: "relative", ...s.line(10.01), marginTop: "21.98pt" }}>
          Authorized Signature
          <span style={{ position: "absolute", left: `${147.75 - 45.6}pt`, top: "10.06pt", width: "150pt", height: "0.75pt", background: "#000000" }} />
        </div>
      </div>

      {/* Page number */}
      <div style={s.absR(562.8, 800.8, { fontSize: "6pt", lineHeight: "8.17pt", color: "#aaaaaa" })}>1</div>
    </div>
  );
}

/* ---------- page UI ---------- */

// The admin shell forces every element to weight 400 with !important; the invoice
// must keep the weights of the original document (regular text, bold where marked).
export const InvoiceWeights = createGlobalStyle`
  html.admin-route [data-invoice-doc],
  html.admin-route [data-invoice-doc] * {
    font-weight: 400 !important;
    letter-spacing: normal;
  }
  html.admin-route [data-invoice-doc] [data-bold] {
    font-weight: 700 !important;
  }
`;

const Page = styled.div`display:grid;gap:16px;`;
const HeaderRow = styled.div`display:flex;flex-wrap:wrap;gap:12px;align-items:end;justify-content:space-between;padding-bottom:1.25rem;border-bottom:1px solid #dfe5ec;h2{margin:0;color:#0d2244;font-size:clamp(1.35rem,2vw,1.6rem);line-height:1.15;letter-spacing:-0.025em}p{margin:.375rem 0 0;color:#5d6b80;font-size:.85rem}`;
const Actions = styled.div`display:flex;gap:10px;flex-wrap:wrap;`;
const Button = styled.button`height:38px;padding:0 16px;border-radius:4px;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer;border:1px solid ${({ $primary }) => ($primary ? "#0254a0" : "#c9d2dd")};background:${({ $primary }) => ($primary ? "#0254a0" : "#fff")};color:${({ $primary }) => ($primary ? "#fff" : "#0d2244")};&:disabled{opacity:.6;cursor:wait}`;
const Layout = styled.div`display:grid;grid-template-columns:${({ $view }) => ($view ? "minmax(0,1fr)" : "minmax(330px,420px) minmax(0,1fr)")};gap:20px;align-items:start;@media(max-width:1100px){grid-template-columns:1fr}`;
const TitleBlock = styled.div`min-width:0;display:grid;gap:10px;`;
const BackButton = styled.button`justify-self:start;display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 12px 0 10px;border:1px solid #c9d2dd;border-radius:6px;background:#fff;color:#0d2244;font:inherit;font-size:.78rem;font-weight:700;cursor:pointer;transition:background .15s,border-color .15s,color .15s;svg{width:16px;height:16px}&:hover,&:focus-visible{border-color:#0254a0;background:#eef4fb;color:#0254a0;outline:none}@media(pointer:coarse){height:40px}`;
const ModeTag = styled.span`display:inline-flex;align-items:center;margin-left:8px;padding:2px 8px;border-radius:999px;font-size:.68rem;vertical-align:middle;background:${({ $edit }) => ($edit ? "#f3ecff" : "#eef4fb")};color:${({ $edit }) => ($edit ? "#6d28d9" : "#0254a0")};`;
const FormPanel = styled.form`display:grid;gap:16px;padding:18px;border:1px solid #dfe5ec;border-radius:8px;background:#fff;`;
const Group = styled.fieldset`display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:0;padding:0;border:0;min-width:0;legend{grid-column:1/-1;margin-bottom:10px;padding:0;color:#0d2244;font-size:.78rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em}`;
const Field = styled.label`display:grid;gap:6px;min-width:0;color:#0d2244;font-size:.72rem;font-weight:700;grid-column:${({ $full }) => ($full ? "1/-1" : "auto")};input,select,textarea{width:100%;box-sizing:border-box;border:1px solid #c9d2dd;border-radius:4px;padding:0 10px;color:#2a3a55;background:#fff;font:inherit;font-size:.8rem;font-weight:400;outline:none}input,select{height:38px}textarea{min-height:84px;padding-top:9px;resize:vertical;line-height:1.45}input:focus,select:focus,textarea:focus{border-color:#0254a0;box-shadow:0 0 0 3px rgba(2,84,160,.15)}small{color:#5d6b80;font-weight:400}`;
const ItemCard = styled.div`grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px;border:1px solid #dfe5ec;border-radius:8px;background:#f6f8fb;.head{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;color:#0d2244;font-size:.74rem;font-weight:800}.remove{border:0;background:none;color:#b42318;font:inherit;font-size:.72rem;font-weight:700;cursor:pointer}`;
const LinkButton = styled.button`grid-column:1/-1;height:36px;border:1px dashed #9fb3cc;border-radius:4px;background:#fff;color:#0254a0;font:inherit;font-size:.78rem;font-weight:700;cursor:pointer`;
const PreviewPanel = styled.div`${({ $view }) => ($view ? "width:100%;max-width:960px;justify-self:center;box-sizing:border-box;" : "")}position:sticky;top:84px;min-width:0;padding:16px;border:1px solid #dfe5ec;border-radius:8px;background:#e9eef5;@media(max-width:1100px){position:static}`;
const PreviewViewport = styled.div`position:relative;width:100%;overflow:hidden;`;
const PreviewScaler = styled.div`position:absolute;left:0;top:0;transform-origin:top left;box-shadow:0 2px 10px rgba(13,34,68,.15);`;
const PreviewActions = styled.div`display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;padding:12px 14px;border:1px solid #dfe5ec;border-radius:8px;background:#fff;.file{min-width:0;color:#5d6b80;font-size:.72rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.file b{color:#0d2244}.buttons{display:flex;gap:8px;flex-wrap:wrap}`;
const SavedBadge = styled.span`display:inline-flex;align-items:center;gap:6px;margin-left:8px;padding:2px 8px;border-radius:999px;font-size:.68rem;background:${({ $dirty }) => ($dirty ? "#fff8e6" : "#edf6f0")};color:${({ $dirty }) => ($dirty ? "#9a5b16" : "#2f7a52")};`;
const Loading = styled.div`padding:60px 18px;text-align:center;color:#5d6b80;font-size:.85rem`;
const Summary = styled.div`display:flex;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:8px;background:#eef4fb;color:#0d2244;font-size:.8rem;strong{font-size:.95rem}`;

// Loads Open Sans once, the invoice typeface.
export const useInvoiceFont = () => {
  useEffect(() => {
    if (document.querySelector(`link[href="${FONT_HREF}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = FONT_HREF;
    document.head.appendChild(link);
  }, []);
};

export default function Invoices() {
  const { id = "new" } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // A saved invoice opens read-only (view); "Edit" or a new invoice shows the form (edit).
  const editing = id === "new" || searchParams.get("mode") === "edit";
  const [invoice, setInvoice] = useState(blankInvoice);
  const [loading, setLoading] = useState(id !== "new");
  const [clients, setClients] = useState([]);
  const [busy, setBusy] = useState(""); // "", "save", "download", "print", "share"
  const [sharing, setSharing] = useState(false);
  const [lastSaved, setLastSaved] = useState("");
  const justSavedId = useRef("");
  const savedIdRef = useRef("");
  const viewportRef = useRef(null);
  const docRef = useRef(null);
  const [scale, setScale] = useState(0.6);
  const [docHeight, setDocHeight] = useState(PAGE_H * PT_TO_PX);

  const totals = useMemo(() => computeTotals(invoice), [invoice]);

  useInvoiceFont();

  useEffect(() => {
    api.get("/clients?limit=all").then((res) => {
      if (res?.success !== false && Array.isArray(res?.clients)) {
        setClients([...res.clients].sort((a, b) => clientDisplayName(a).localeCompare(clientDisplayName(b))));
      }
    });
  }, []);

  // Fit the A4 page to the preview column width.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const doc = docRef.current;
    if (!viewport || !doc) return undefined;
    const measure = () => {
      setScale(Math.min(1.25, viewport.clientWidth / (PAGE_W * PT_TO_PX)));
      setDocHeight(doc.offsetHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(viewport);
    ro.observe(doc);
    return () => ro.disconnect();
  }, []);

  const set = (key) => (e) => setInvoice((prev) => ({ ...prev, [key]: e.target.value }));

  // The due date follows the invoice date until it is changed by hand.
  const changeInvoiceDate = (e) => {
    const value = e.target.value;
    setInvoice((prev) => ({
      ...prev,
      invoiceDate: value,
      dueDate: !prev.dueDate || prev.dueDate === defaultDueDate(prev.invoiceDate) ? defaultDueDate(value) : prev.dueDate,
    }));
  };

  const setItem = (index, key) => (e) =>
    setInvoice((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === index ? { ...it, [key]: e.target.value } : it)),
    }));

  const addItem = () => setInvoice((prev) => ({ ...prev, items: [...prev.items, { ...newItem(prev.invoiceDate), description: "" }] }));
  const removeItem = (index) => setInvoice((prev) => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));

  const pickClient = (e) => {
    const id = e.target.value;
    const client = clients.find((c) => clientId(c) === id);
    if (!client) {
      setInvoice((prev) => ({ ...prev, clientId: "" }));
      return;
    }
    const gstin = (client.gstin || "").toUpperCase();
    const stateFromGstin = /^\d{2}/.test(gstin) ? gstin.slice(0, 2) : "";
    const address = (client.address || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (address.length && !/india$/i.test(address[address.length - 1])) address.push("India");
    setInvoice((prev) => ({
      ...prev,
      clientId: id,
      billName: clientDisplayName(client),
      billAddress: address.join("\n"),
      billGstin: gstin,
      previousBalance: Number(client.paymentPendingAmount) > 0 ? String(client.paymentPendingAmount) : "",
      placeOfSupply: STATES.some(([code]) => code === stateFromGstin) ? stateFromGstin : prev.placeOfSupply,
    }));
  };

  const fileName = invoiceFileName(invoice.billName, invoice.invoiceNumber);
  const isDirty = !invoice.savedId || lastSaved !== JSON.stringify(toPayload(invoice));

  const startNew = async () => {
    justSavedId.current = "";
    const fresh = blankInvoice();
    setInvoice(fresh);
    setLastSaved("");
    setLoading(false);
    const number = await fetchNextNumber(fresh.invoiceDate);
    setInvoice((prev) => (prev.savedId ? prev : { ...prev, invoiceNumber: number }));
  };

  // /admin/invoices/new starts a blank invoice; /admin/invoices/<id> opens a saved one.
  useEffect(() => {
    if (id === "new") {
      startNew();
      return undefined;
    }
    if (justSavedId.current === id) return undefined; // just saved: already showing it
    let cancelled = false;
    setLoading(true);
    api.get(`/invoices/${id}`).then((res) => {
      if (cancelled) return;
      if (!res?.success || !res.invoice) {
        toast.error(res?.message || "Invoice not found.");
        navigate("/admin/invoices", { replace: true });
        return;
      }
      const next = fromSaved(res.invoice);
      setInvoice(next);
      setLastSaved(JSON.stringify(toPayload(next)));
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const resetInvoice = () => {
    if (id === "new") startNew();
    else navigate("/admin/invoices/new");
  };

  const validate = () => {
    if (!invoice.invoiceNumber.trim() || /\/$/.test(invoice.invoiceNumber.trim())) return "Enter a complete invoice number.";
    if (!invoice.billName.trim()) return "Enter the client (Bill To) name.";
    if (!invoice.items.length) return "Add at least one item.";
    if (invoice.items.some((it) => !it.description.trim())) return "Every item needs a description.";
    if (totals.subTotal <= 0) return "Enter the item amount.";
    return "";
  };

  // Saves (creates or updates) the invoice. Returns true when it is stored on the server.
  const saveInvoice = async ({ quiet = false, view = false } = {}) => {
    // Nothing changed since the last save (always so in view mode): no need to save again.
    if (invoice.savedId && !isDirty) {
      savedIdRef.current = invoice.savedId;
      if (view) navigate(`/admin/invoices/${invoice.savedId}`, { replace: true });
      return true;
    }
    const problem = validate();
    if (problem) {
      toast.error(problem);
      return false;
    }
    const payload = toPayload(invoice);
    const res = invoice.savedId
      ? await api.patch(`/invoices/${invoice.savedId}`, payload)
      : await api.post("/invoices", payload);
    if (!res?.success) {
      toast.error(res?.message || "Could not save the invoice.");
      return false;
    }
    const savedId = String(res.invoice?._id || invoice.savedId);
    savedIdRef.current = savedId;
    setInvoice((prev) => ({ ...prev, savedId }));
    setLastSaved(JSON.stringify({ ...payload, savedId }));
    justSavedId.current = savedId;
    // After "Save" show the finished invoice; saving on the way to a download / share / print keeps the form open.
    if (view) navigate(`/admin/invoices/${savedId}`, { replace: true });
    else if (id !== savedId) navigate(`/admin/invoices/${savedId}?mode=edit`, { replace: true });
    rememberSerial(invoice.invoiceNumber);
    if (!quiet) toast.success(`Saved ${invoice.invoiceNumber} for ${invoice.billName}`);
    return true;
  };

  const handleSave = async () => {
    setBusy("save");
    try {
      await saveInvoice({ view: true });
    } finally {
      setBusy("");
    }
  };

  // Download: saves the invoice, then downloads "<Client> - <Invoice no>.pdf".
  const handleDownload = async () => {
    const page = docRef.current?.firstElementChild;
    if (!page) return;
    requestNotificationPermission();
    setBusy("download");
    try {
      if (!(await saveInvoice({ quiet: true }))) return;
      await downloadInvoicePdf(page, fileName);
      toast.success(`${fileName}.pdf downloaded`);
      reportInvoiceActivity(savedIdRef.current, "downloaded", fileName);
    } catch (err) {
      if (!isShareCancel(err)) {
        console.error(err);
        toast.error("Could not create the PDF. Please try again.");
      }
    } finally {
      setBusy("");
    }
  };

  // Share: saves the invoice first so the file and the public link show what is on screen.
  const handleShare = async () => {
    setBusy("share");
    try {
      if (await saveInvoice({ quiet: true })) setSharing(true);
    } finally {
      setBusy("");
    }
  };

  // Print: saves the invoice, then prints exactly the invoice page(s) from a hidden frame.
  const handlePrint = async () => {
    const page = docRef.current?.firstElementChild;
    if (!page) return;
    setBusy("print");
    let iframe = null;
    try {
      if (!(await saveInvoice({ quiet: true }))) return;
      const onePage = page.offsetHeight <= Math.ceil(PAGE_H * PT_TO_PX) + 1;
      iframe = document.createElement("iframe");
      iframe.setAttribute("aria-hidden", "true");
      Object.assign(iframe.style, { position: "fixed", right: "0", bottom: "0", width: "0", height: "0", border: "0" });
      document.body.appendChild(iframe);
      const fitOnePage = onePage
        ? "html,body{width:210mm;height:297mm;overflow:hidden}[data-invoice-doc]{height:297mm;min-height:0!important;overflow:hidden}"
        : "tr{break-inside:avoid}";
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>${fileName.replace(/[<>&]/g, "")}</title>
        <base href="${window.location.origin}/">
        <link rel="stylesheet" href="${FONT_HREF}">
        <style>@page{size:A4;margin:0}html,body{margin:0;padding:0;background:#fff}
        *{-webkit-print-color-adjust:exact;print-color-adjust:exact}${fitOnePage}</style></head>
        <body>${page.outerHTML}</body></html>`;
      const frameWindow = iframe.contentWindow;
      const frameDoc = frameWindow.document;
      frameDoc.open();
      frameDoc.write(html);
      frameDoc.close();
      await new Promise((resolve) => {
        if (frameDoc.readyState === "complete") resolve();
        else frameWindow.addEventListener("load", resolve, { once: true });
      });
      if (frameDoc.fonts?.ready) await frameDoc.fonts.ready;
      const img = frameDoc.querySelector("img");
      if (img && !img.complete) await new Promise((r) => { img.onload = r; img.onerror = r; });
      // The parent title is what browsers offer as the file name for "Save as PDF".
      const previousTitle = document.title;
      document.title = fileName;
      frameWindow.focus();
      frameWindow.print();
      document.title = previousTitle;
    } catch (err) {
      console.error(err);
      toast.error("Could not open the print dialog. Please try again.");
    } finally {
      setBusy("");
      if (iframe) setTimeout(() => iframe.remove(), 1000);
    }
  };

  // Back: from the form of a saved invoice to its view; otherwise to the list.
  const goBack = () => {
    const unsaved = invoice.savedId
      ? isDirty
      : Boolean(invoice.billName.trim() || invoice.items.some((it) => Number(it.amount) > 0));
    if (editing && unsaved && !window.confirm("Leave without saving your changes?")) return;
    if (editing && invoice.savedId) navigate(`/admin/invoices/${invoice.savedId}`);
    else navigate("/admin/invoices");
  };
  const openEditor = () => navigate(`/admin/invoices/${invoice.savedId || id}?mode=edit`);
  const backLabel = editing && invoice.savedId ? "Back to invoice" : "Back to invoices";

  return (
    <Page>
      <InvoiceWeights />
      <HeaderRow>
        <TitleBlock>
          <BackButton type="button" onClick={goBack} aria-label={backLabel}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg>
            {backLabel}
          </BackButton>
          <div>
            <h2>
              {!invoice.savedId ? "Generate Invoice" : `${editing ? "Edit invoice" : "Invoice"} ${invoice.invoiceNumber}`}
              {invoice.savedId && !editing && <ModeTag>View only</ModeTag>}
              {invoice.savedId && editing && <SavedBadge $dirty={isDirty}>{isDirty ? "Unsaved changes" : "Saved"}</SavedBadge>}
            </h2>
            <p>
              {editing
                ? "Fill in the details on the left. The tax invoice updates live on the right."
                : [invoice.billName, invoice.invoiceDate && `Dated ${formatDate(invoice.invoiceDate)}`].filter(Boolean).join(" · ")}
            </p>
          </div>
        </TitleBlock>
        <Actions>
          {editing ? (
            <Button type="button" onClick={resetInvoice}>New invoice</Button>
          ) : (
            <Button type="button" $primary onClick={openEditor} disabled={loading}>Edit invoice</Button>
          )}
        </Actions>
      </HeaderRow>

      {loading ? <Loading>Loading invoice…</Loading> : null}
      <Layout $view={!editing} style={loading ? { display: "none" } : undefined}>
        {editing && (
        <FormPanel onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
          <Group>
            <legend>Invoice</legend>
            <Field>
              Invoice number
              <input value={invoice.invoiceNumber} onChange={set("invoiceNumber")} placeholder="INV/2627/127" />
            </Field>
            <Field>
              Invoice date
              <input type="date" value={invoice.invoiceDate} onChange={changeInvoiceDate} />
            </Field>
            <Field>
              Due date
              <input type="date" value={invoice.dueDate} min={invoice.invoiceDate} onChange={set("dueDate")} />
              <small>Shown in the WhatsApp and email message</small>
            </Field>
          </Group>

          <Group>
            <legend>Bill to</legend>
            <Field $full>
              Pick an existing client <small>(optional — fills the fields below)</small>
              <select value={invoice.clientId} onChange={pickClient}>
                <option value="">— Enter details manually —</option>
                {clients.map((c) => (
                  <option key={clientId(c)} value={clientId(c)}>{clientDisplayName(c)}</option>
                ))}
              </select>
            </Field>
            <Field $full>
              Company / client name
              <input value={invoice.billName} onChange={(e) => setInvoice((p) => ({ ...p, billName: e.target.value.toUpperCase() }))} placeholder="S INFRA DEVELOPERS" />
            </Field>
            <Field $full>
              Address <small>(one line per row, as it should print)</small>
              <textarea
                value={invoice.billAddress}
                onChange={set("billAddress")}
                rows={4}
                placeholder={"8-2-616/1, Road Number 11, Banjara Hills\nHyderabad\n500034 Telangana\nIndia"}
              />
            </Field>
            <Field>
              GSTIN
              <input value={invoice.billGstin} onChange={(e) => setInvoice((p) => ({ ...p, billGstin: e.target.value.toUpperCase() }))} placeholder="36AEOFS4628E1ZR" maxLength={15} />
            </Field>
            <Field>
              Place of supply
              <select value={invoice.placeOfSupply} onChange={set("placeOfSupply")}>
                {STATES.map(([code, name]) => (
                  <option key={code} value={code}>{name} ({code})</option>
                ))}
              </select>
            </Field>
          </Group>

          <Group>
            <legend>Items</legend>
            {invoice.items.map((it, i) => (
              <ItemCard key={i}>
                <div className="head">
                  <span>Item {i + 1}</span>
                  {invoice.items.length > 1 && (
                    <button type="button" className="remove" onClick={() => removeItem(i)}>Remove</button>
                  )}
                </div>
                <Field $full>
                  Description
                  <textarea rows={2} value={it.description} onChange={setItem(i, "description")} placeholder="Accounting,GST&TDS Consultancy Services-November 2026" />
                </Field>
                <Field>
                  HSN/SAC
                  <input value={it.hsn} onChange={setItem(i, "hsn")} />
                </Field>
                <Field>
                  Amount (₹)
                  <input type="number" min="0" step="0.01" inputMode="decimal" value={it.amount} onChange={setItem(i, "amount")} placeholder="55000" />
                </Field>
              </ItemCard>
            ))}
            <LinkButton type="button" onClick={addItem}>+ Add item</LinkButton>
          </Group>

          <Group>
            <legend>Tax &amp; payment</legend>
            <Field>
              GST rate
              <select value={invoice.gstRate} onChange={set("gstRate")}>
                {["18", "12", "5", "28", "0"].map((r) => (
                  <option key={r} value={r}>{r}%</option>
                ))}
              </select>
              <small>{invoice.placeOfSupply === FIRM_STATE_CODE ? "Telangana: split as CGST + SGST" : "Other state: charged as IGST"}</small>
            </Field>
            <Field>
              Previous balance due (₹)
              <input type="number" min="0" step="0.01" value={invoice.previousBalance} onChange={set("previousBalance")} placeholder="0" />
              <small>Unpaid amount from earlier invoices</small>
            </Field>
            <Field>
              Amount already paid (₹)
              <input type="number" min="0" step="0.01" value={invoice.amountPaid} onChange={set("amountPaid")} placeholder="0" />
            </Field>
            <div style={{ gridColumn: "1/-1" }}>
              <Summary>
                <span>Total <strong>₹ {money(totals.total)}</strong></span>
                <span>Balance due <strong>₹ {money(totals.balance)}</strong></span>
              </Summary>
            </div>
          </Group>

          <Group>
            <legend>Notes</legend>
            <Field $full>
              Bank details / notes
              <textarea rows={5} value={invoice.notes} onChange={set("notes")} style={{ fontFamily: "'Open Sans', sans-serif" }} />
            </Field>
          </Group>
        </FormPanel>
        )}

        <PreviewPanel $view={!editing}>
          <PreviewViewport ref={viewportRef} style={{ height: `${docHeight * scale}px` }}>
            <PreviewScaler style={{ transform: `scale(${scale})` }}>
              <div ref={docRef}>
                <InvoiceDocument invoice={invoice} totals={totals} />
              </div>
            </PreviewScaler>
          </PreviewViewport>
          <PreviewActions>
            <span className="file" title={`${fileName}.pdf`}>File: <b>{fileName}.pdf</b></span>
            <span className="buttons">
              {editing ? (
                <Button type="button" onClick={handleSave} disabled={!!busy}>
                  {busy === "save" ? "Saving…" : invoice.savedId && !isDirty ? "Saved" : "Save"}
                </Button>
              ) : (
                <Button type="button" onClick={openEditor} disabled={!!busy}>Edit</Button>
              )}
              <Button type="button" onClick={handleDownload} disabled={!!busy}>
                {busy === "download" ? "Preparing PDF…" : "Download PDF"}
              </Button>
              <Button type="button" onClick={handleShare} disabled={!!busy}>
                {busy === "share" ? "Saving…" : "Share"}
              </Button>
              <Button type="button" $primary onClick={handlePrint} disabled={!!busy}>
                {busy === "print" ? "Opening…" : "Print"}
              </Button>
            </span>
          </PreviewActions>
        </PreviewPanel>
      </Layout>

      {sharing && (
        <InvoiceShareDialog
          invoiceId={savedIdRef.current || invoice.savedId}
          invoiceNumber={invoice.invoiceNumber}
          billName={invoice.billName}
          fileName={fileName}
          buildPdf={() => createInvoicePdfBlob(docRef.current.firstElementChild)}
          onClose={() => setSharing(false)}
        />
      )}

    </Page>
  );
}
