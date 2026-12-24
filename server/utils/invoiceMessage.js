/*
 * Wording of the invoice messages sent to clients (WhatsApp / share sheet and email).
 * Dates print as DD-MM-YYYY and amounts as "₹ 25,000/-".
 */

const DUE_DAYS = 7;

const formatDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
  return m ? `${m[3]}-${m[2]}-${m[1]}` : "";
};

const dueDateOf = (invoice) => {
  if (invoice.dueDate) return invoice.dueDate;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(invoice.invoiceDate || ""));
  const d = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : new Date();
  d.setUTCDate(d.getUTCDate() + DUE_DAYS);
  return d.toISOString().slice(0, 10);
};

const formatAmount = (n) => {
  const value = Math.round((Number(n) || 0) * 100) / 100;
  const whole = Number.isInteger(value);
  return `₹ ${value.toLocaleString("en-IN", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}/-`;
};

const invoiceFacts = (invoice) => {
  const total = Number(invoice.total) || 0;
  const balance = Number(invoice.balance) || 0;
  return {
    name: invoice.billName || "Sir/Madam",
    number: invoice.invoiceNumber,
    date: formatDate(invoice.invoiceDate),
    dueDate: formatDate(dueDateOf(invoice)),
    amount: formatAmount(total),
    // Only mentioned when older dues or part payments make it differ from the invoice amount.
    balanceDue: Math.abs(balance - total) >= 0.01 ? formatAmount(balance) : "",
  };
};

const whatsappMessage = (invoice, link) => {
  const f = invoiceFacts(invoice);
  return [
    `Hi ${f.name},`,
    "",
    "Greetings from ARP & Associates!",
    "",
    "This is to inform you that an invoice has been raised for you.",
    "",
    `Invoice No: ${f.number}`,
    `Invoice Date: ${f.date}`,
    `Amount: ${f.amount}`,
    ...(f.balanceDue ? [`Balance Due: ${f.balanceDue}`] : []),
    `Due Date: ${f.dueDate}`,
    "",
    "You can view / download your invoice here:",
    link,
    "",
    "Kindly process the payment at the earliest. Please let us know if you have any queries.",
    "",
    "Thank you for your business!",
    "",
    "Regards,",
    "Team ARP & Associates",
  ].join("\n");
};

const emailSubject = (invoice) => `Invoice ${invoice.invoiceNumber} from ARP & Associates`;

const emailText = (invoice, link) => {
  const f = invoiceFacts(invoice);
  return [
    `Dear ${f.name},`,
    "",
    "I hope you are well.",
    "",
    "Please find attached / linked below the invoice raised by ARP & Associates for your reference.",
    "",
    "Invoice Details:",
    `Invoice Number: ${f.number}`,
    `Invoice Date: ${f.date}`,
    `Total Amount: ${f.amount}`,
    ...(f.balanceDue ? [`Balance Due: ${f.balanceDue}`] : []),
    `Due Date: ${f.dueDate}`,
    "",
    `View Invoice: ${link}`,
    "",
    "We request you to kindly make the payment on or before the due date. For any clarification, please feel free to contact us.",
    "",
    "Thank you for choosing ARP & Associates.",
    "",
    "Warm Regards,",
    "ARP & Associates",
  ].join("\n");
};

module.exports = { invoiceFacts, whatsappMessage, emailSubject, emailText, dueDateOf };
