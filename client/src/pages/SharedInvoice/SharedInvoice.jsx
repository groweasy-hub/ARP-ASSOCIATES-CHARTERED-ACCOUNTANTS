import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import styled, { createGlobalStyle } from "styled-components";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { InvoiceDocument, computeTotals, fromSaved, money, useInvoiceFont } from "../../admin/pages/Invoices";
import { downloadInvoicePdf, invoiceFileName } from "../../admin/utils/invoicePdf";
import { apiBase } from "../../apiBase";

/*
 * Public invoice page: /invoice/<token>. A client opens the link they were sent
 * and sees the invoice exactly as printed, with a PDF download, without signing in.
 */

const PAGE_W_PX = 595.42 * (96 / 72);

const InvoiceText = createGlobalStyle`
  [data-invoice-doc], [data-invoice-doc] * { letter-spacing: normal; font-weight: 400; }
  [data-invoice-doc] [data-bold] { font-weight: 700; }
`;

const Page = styled.div`
  min-height: 100vh;
  min-height: 100dvh;
  background: #e9eef5;
  color: #0d2244;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
`;

const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: 5;
  border-bottom: 1px solid #dfe5ec;
  background: #fff;
`;

const BarInner = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  max-width: 860px;
  margin: 0 auto;
  padding: 12px 16px;

  .who strong {
    display: block;
    font-size: 0.9rem;
  }
  .who span {
    display: block;
    margin-top: 2px;
    color: #5d6b80;
    font-size: 0.75rem;
  }
`;

const Download = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 16px;
  border: 1px solid #0254a0;
  border-radius: 4px;
  background: #0254a0;
  color: #fff;
  font: inherit;
  font-size: 0.8rem;
  cursor: pointer;
  &:hover:not(:disabled) {
    background: #024987;
  }
  &:disabled {
    opacity: 0.7;
    cursor: progress;
  }
  svg {
    width: 13px;
    height: 13px;
  }
  @media (max-width: 480px) {
    flex: 1;
    justify-content: center;
  }
`;

const Main = styled.main`
  max-width: 860px;
  margin: 0 auto;
  padding: 16px;
`;

const Summary = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1px;
  margin-bottom: 16px;
  overflow: hidden;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #dfe5ec;

  div {
    min-width: 0;
    padding: 0.875rem 1rem;
    background: #fff;
  }
  span {
    display: block;
    color: #5d6b80;
    font-size: 0.72rem;
  }
  strong {
    display: block;
    margin-top: 0.3rem;
    font-size: 1rem;
    overflow-wrap: anywhere;
  }
  @media (max-width: 520px) {
    grid-template-columns: 1fr 1fr;
    div:first-child {
      grid-column: 1 / -1;
    }
  }
`;

const Sheet = styled.div`
  position: relative;
  width: 100%;
  overflow: hidden;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(13, 34, 68, 0.12);
`;

const Scaler = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: top left;
`;

const Message = styled.div`
  max-width: 460px;
  margin: 12vh auto 0;
  padding: 2rem 1.5rem;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #fff;
  text-align: center;

  h1 {
    margin: 0 0 8px;
    font-size: 1.05rem;
  }
  p {
    margin: 0;
    color: #5d6b80;
    font-size: 0.85rem;
    line-height: 1.55;
  }
`;

const Note = styled.p`
  margin: 14px 0 0;
  color: #5d6b80;
  font-size: 0.72rem;
  text-align: center;
`;

export default function SharedInvoice() {
  const { token = "" } = useParams();
  const [state, setState] = useState({ status: "loading", invoice: null, message: "" });
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState("");
  const sheetRef = useRef(null);
  const docRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [docHeight, setDocHeight] = useState(0);

  useInvoiceFont();

  // Keep the link out of search engines.
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`${apiBase()}/public/invoices/${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .catch(() => ({ success: false, message: "Unable to reach the server. Please try again shortly." }))
      .then((res) => {
        if (cancelled) return;
        if (res?.success && res.invoice) setState({ status: "ready", invoice: res.invoice, message: "" });
        else setState({ status: "error", invoice: null, message: res?.message || "This invoice link is invalid or has been disabled." });
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const invoice = useMemo(() => (state.invoice ? fromSaved({ _id: "", ...state.invoice }) : null), [state.invoice]);
  const totals = useMemo(() => (invoice ? computeTotals(invoice) : null), [invoice]);
  const fileName = invoice ? invoiceFileName(invoice.billName, invoice.invoiceNumber) : "Invoice";

  useEffect(() => {
    const previous = document.title;
    if (invoice) document.title = `Invoice ${invoice.invoiceNumber} - ARP & Associates`;
    return () => {
      document.title = previous;
    };
  }, [invoice]);

  // Fit the A4 page to the screen width.
  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    const doc = docRef.current;
    if (!sheet || !doc) return undefined;
    const measure = () => {
      setScale(Math.min(1.2, sheet.clientWidth / PAGE_W_PX));
      setDocHeight(doc.offsetHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(sheet);
    ro.observe(doc);
    return () => ro.disconnect();
  }, [invoice]);

  useEffect(() => {
    if (!downloaded) return undefined;
    const timer = setTimeout(() => setDownloaded(""), 5000);
    return () => clearTimeout(timer);
  }, [downloaded]);

  const download = async () => {
    const page = docRef.current?.firstElementChild;
    if (!page) return;
    setDownloading(true);
    try {
      await downloadInvoicePdf(page, fileName);
      setDownloaded(`${fileName}.pdf downloaded`);
    } catch (err) {
      if (err?.name !== "AbortError") {
        console.error(err);
        setDownloaded("Could not create the PDF. Please try again.");
      }
    } finally {
      setDownloading(false);
    }
  };

  if (state.status === "loading") {
    return (
      <Page>
        <Message>
          <p>Loading invoice…</p>
        </Message>
      </Page>
    );
  }

  if (state.status === "error") {
    return (
      <Page>
        <Message>
          <h1>Invoice not available</h1>
          <p>{state.message} Please contact ARP &amp; Associates for a new link.</p>
          <p style={{ marginTop: 14 }}>
            <a href="tel:+919032576131" style={{ color: "#0254a0" }}>+91 90325 76131</a>
            {" · "}
            <a href="mailto:arpassociateshyd@gmail.com" style={{ color: "#0254a0" }}>arpassociateshyd@gmail.com</a>
            {" · "}
            <a href="/" style={{ color: "#0254a0" }}>Website</a>
          </p>
        </Message>
      </Page>
    );
  }

  return (
    <Page>
      <InvoiceText />
      <Bar>
        <BarInner>
          <div className="who">
            <strong>ARP &amp; Associates</strong>
            <span>Tax invoice {invoice.invoiceNumber}</span>
          </div>
          <Download type="button" onClick={download} disabled={downloading}>
            <FontAwesomeIcon icon={downloading ? faSpinner : faDownload} spin={downloading} />
            {downloading ? "Preparing PDF…" : "Download PDF"}
          </Download>
        </BarInner>
      </Bar>

      <Main>
        <Summary>
          <div>
            <span>Billed to</span>
            <strong>{invoice.billName}</strong>
          </div>
          <div>
            <span>Total</span>
            <strong>₹ {money(totals.total)}</strong>
          </div>
          <div>
            <span>Balance due</span>
            <strong>₹ {money(totals.balance)}</strong>
          </div>
        </Summary>

        <Sheet ref={sheetRef} style={{ height: docHeight ? `${docHeight * scale}px` : undefined }}>
          <Scaler style={{ transform: `scale(${scale})` }}>
            <div ref={docRef}>
              <InvoiceDocument invoice={invoice} totals={totals} />
            </div>
          </Scaler>
        </Sheet>

        <Note role="status" aria-live="polite">
          {downloaded || "Shared securely by ARP & Associates, Chartered Accountants."}
        </Note>
      </Main>
    </Page>
  );
}
