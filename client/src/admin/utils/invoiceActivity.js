import api from "../api";
import { showDeviceNotification } from "./invoicePdf";

const TITLES = {
  downloaded: "Invoice downloaded",
  shared_file: "Invoice shared",
  shared_link: "Invoice link shared",
};
const VERBS = {
  downloaded: "downloaded",
  shared_file: "shared as a PDF file",
  shared_link: "shared as a link",
};

/*
 * Records that an invoice was downloaded or shared: adds it to the admin's
 * Notifications list ("<file>.pdf downloaded."), shows it in the device's
 * notification tray when allowed, and refreshes the sidebar counts.
 */
export async function reportInvoiceActivity(invoiceId, action, fileName) {
  const file = `${fileName}.pdf`;
  const url = invoiceId ? `/admin/invoices/${invoiceId}` : "/admin/invoices";
  showDeviceNotification(TITLES[action], `${file} ${VERBS[action]}.`, url);
  if (invoiceId) {
    await api.post(`/invoices/${invoiceId}/activity`, { action, fileName: file });
  }
  window.dispatchEvent(new Event("arp:refresh-nav-counts"));
}

export const isShareCancel = (err) => err?.name === "AbortError";
