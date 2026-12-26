import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import styled, { css, keyframes } from "styled-components";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faDownload, faShareNodes, faSpinner } from "@fortawesome/free-solid-svg-icons";
import api from "../api";
import { toast } from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import InvoiceShareDialog from "../components/InvoiceShareDialog";
import { InvoiceDocument, InvoiceWeights, computeTotals, formatDate, fromSaved, money, useInvoiceFont } from "./Invoices";
import { createInvoicePdfBlob, downloadInvoicePdf, invoiceFileName, requestNotificationPermission } from "../utils/invoicePdf";
import { isShareCancel, reportInvoiceActivity } from "../utils/invoiceActivity";

/* Landing page of the Invoices menu: every saved / generated invoice, with a way to start a new one. */

const Page = styled.div`display:grid;gap:16px;`;
const HeaderRow = styled.div`display:flex;flex-wrap:wrap;gap:12px;align-items:end;justify-content:space-between;padding-bottom:1.25rem;border-bottom:1px solid #dfe5ec;h2{margin:0;color:#0d2244;font-size:clamp(1.35rem,2vw,1.6rem);line-height:1.15;letter-spacing:-0.025em}p{margin:.375rem 0 0;color:#5d6b80;font-size:.85rem}`;
const Controls = styled.div`display:flex;gap:10px;flex-wrap:wrap;align-items:center;@media(max-width:760px){width:100%}`;
const Search = styled.input`height:38px;width:300px;max-width:100%;box-sizing:border-box;border:1px solid #c9d2dd;border-radius:4px;padding:0 12px;background:#fff;color:#0d2244;font:inherit;font-size:.8rem;outline:none;&:focus{border-color:#0254a0;box-shadow:0 0 0 3px rgba(2,84,160,.15)}@media(max-width:760px){flex:1;width:auto}`;
const PrimaryButton = styled.button`height:38px;padding:0 16px;border:0;border-radius:4px;background:#0254a0;color:#fff;font:inherit;font-size:.8rem;cursor:pointer;white-space:nowrap;&:hover{background:#024987}`;
const Stats = styled.div`display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;overflow:hidden;border:1px solid #dfe5ec;border-radius:8px;background:#dfe5ec;@media(max-width:700px){grid-template-columns:1fr}div{padding:1rem 1.25rem;background:#fff}span{display:block;color:#5d6b80;font-size:.78rem}strong{display:block;margin-top:.35rem;color:#0d2244;font-size:1.25rem;letter-spacing:-0.02em}`;
const Table = styled.div`overflow:hidden;border:1px solid #dfe5ec;border-radius:8px;background:#fff;`;
const Row = styled.div`display:grid;grid-template-columns:150px minmax(0,1.6fr) 110px 130px 130px 226px;gap:12px;align-items:center;padding:12px 16px;border-bottom:1px solid #eef2f6;font-size:.8rem;color:#3b4a63;&:last-child{border-bottom:0}&.head{background:#f6f8fb;color:#5d6b80;font-size:.72rem;text-transform:uppercase;letter-spacing:.04em}&.item{cursor:pointer}&.item:hover{background:#f9fbfd}.num{color:#0254a0}.client b{display:block;color:#0d2244}.client small{color:#5d6b80}.r{text-align:right;white-space:nowrap}.due{color:#9a5b16}.paid{color:#2f7a52}.acts{display:flex;justify-content:flex-end;gap:6px}@media(max-width:900px){grid-template-columns:minmax(0,1fr) auto;&.head{display:none}.date,.total{display:none}.acts{grid-column:1/-1;justify-content:flex-start}}`;
const SmallButton = styled.button`height:30px;padding:0 10px;border-radius:4px;font:inherit;font-size:.74rem;cursor:pointer;transition:background .15s,color .15s,border-color .15s;border:1px solid ${({ $danger }) => ($danger ? "#f1c4bf" : "#c9d2dd")};background:#fff;color:${({ $danger }) => ($danger ? "#b42318" : "#0d2244")};&:hover:not(:disabled){border-color:${({ $danger }) => ($danger ? "#b42318" : "#0254a0")};background:${({ $danger }) => ($danger ? "#b42318" : "#0254a0")};color:#fff}&:disabled{opacity:.6;cursor:wait}`;
const arrowBob = keyframes`0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}`;
const donePop = keyframes`0%{transform:scale(.6)}55%{transform:scale(1.18)}100%{transform:scale(1)}`;
const ringOut = keyframes`0%{box-shadow:0 0 0 0 rgba(47,122,82,.45)}100%{box-shadow:0 0 0 10px rgba(47,122,82,0)}`;
const bubbleIn = keyframes`0%{opacity:0;transform:translate(-50%,4px)}15%{opacity:1;transform:translate(-50%,0)}85%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-4px)}`;
const IconButton = styled(SmallButton)`
  position:relative;width:30px;padding:0;display:inline-grid;place-items:center;color:#0254a0;
  svg{width:13px;height:13px}
  &:hover:not(:disabled) svg{animation:${arrowBob} .8s ease-in-out infinite}
  ${({ $done }) =>
    $done &&
    css`
      &&,&&:hover:not(:disabled){border-color:#2f7a52;background:#2f7a52;color:#fff}
      && svg{animation:${donePop} .4s ease-out both}
      animation:${ringOut} .7s ease-out;
    `}
  .bubble{position:absolute;left:50%;bottom:calc(100% + 6px);padding:3px 8px;border-radius:4px;background:#2f7a52;color:#fff;font-size:.66rem;white-space:nowrap;pointer-events:none;animation:${bubbleIn} 2s ease forwards}
  .bubble::after{content:"";position:absolute;left:50%;top:100%;margin-left:-4px;border:4px solid transparent;border-top-color:#2f7a52}
`;
const OffscreenPage = styled.div`position:fixed;left:-10000px;top:0;pointer-events:none;`;
const Empty = styled.div`padding:48px 18px;text-align:center;color:#5d6b80;h3{margin:0 0 6px;color:#0d2244;font-size:.95rem}p{margin:0 0 16px;font-size:.8rem}`;

export default function InvoicesList() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [downloading, setDownloading] = useState(null); // saved invoice being turned into a PDF
  const [downloadedId, setDownloadedId] = useState(""); // shows the "Downloaded" animation briefly
  const [sharing, setSharing] = useState(null); // saved invoice open in the share dialog
  const pdfRef = useRef(null);

  useInvoiceFont();

  // Once the hidden invoice page for `downloading` has rendered, turn it into a PDF.
  useEffect(() => {
    if (!downloading) return;
    const page = pdfRef.current?.firstElementChild;
    if (!page) return;
    const fileName = invoiceFileName(downloading.billName, downloading.invoiceNumber);
    downloadInvoicePdf(page, fileName)
      .then(() => {
        toast.success(`${fileName}.pdf downloaded`);
        setDownloadedId(downloading._id);
        reportInvoiceActivity(downloading._id, "downloaded", fileName);
      })
      .catch((err) => {
        if (isShareCancel(err)) return;
        console.error(err);
        toast.error("Could not create the PDF. Please try again.");
      })
      .finally(() => setDownloading(null));
  }, [downloading]);

  useEffect(() => {
    if (!downloadedId) return undefined;
    const timer = setTimeout(() => setDownloadedId(""), 2000);
    return () => clearTimeout(timer);
  }, [downloadedId]);

  // The hidden page used to build PDFs, for a download or for the share dialog.
  const pdfSource = downloading || sharing;
  const pdfInvoice = useMemo(() => (pdfSource ? fromSaved(pdfSource) : null), [pdfSource]);

  const load = async (term) => {
    setLoading(true);
    const res = await api.get(`/invoices?limit=200${term ? `&search=${encodeURIComponent(term)}` : ""}`);
    setLoading(false);
    if (res?.success) setInvoices(res.invoices || []);
    else toast.error(res?.message || "Could not load invoices.");
  };

  // Debounced search.
  useEffect(() => {
    const timer = setTimeout(() => load(search.trim()), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [search]);

  const stats = useMemo(
    () => ({
      count: invoices.length,
      billed: invoices.reduce((s, inv) => s + (Number(inv.total) || 0), 0),
      due: invoices.reduce((s, inv) => s + Math.max(0, Number(inv.balance) || 0), 0),
    }),
    [invoices]
  );

  const confirmDelete = async () => {
    const doc = toDelete;
    setToDelete(null);
    if (!doc) return;
    const res = await api.delete(`/invoices/${doc._id}`);
    if (!res?.success) {
      toast.error(res?.message || "Could not delete the invoice.");
      return;
    }
    toast.success(`Deleted ${doc.invoiceNumber}`);
    setInvoices((prev) => prev.filter((inv) => inv._id !== doc._id));
  };

  // Clicking an invoice shows it read-only; "Edit" opens the form.
  const open = (doc) => navigate(`/admin/invoices/${doc._id}`);
  const edit = (doc) => navigate(`/admin/invoices/${doc._id}?mode=edit`);

  return (
    <Page>
      <HeaderRow>
        <div>
          <h2>Invoices</h2>
          <p>All saved and generated tax invoices. Click an invoice to view it, or use Edit to change it.</p>
        </div>
        <Controls>
          <Search
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client, invoice no. or GSTIN"
          />
          <PrimaryButton type="button" onClick={() => navigate("/admin/invoices/new")}>+ Generate invoice</PrimaryButton>
        </Controls>
      </HeaderRow>

      <Stats>
        <div><span>{search ? "Matching invoices" : "Invoices"}</span><strong>{stats.count}</strong></div>
        <div><span>Total billed</span><strong>₹ {money(stats.billed)}</strong></div>
        <div><span>Balance due</span><strong>₹ {money(stats.due)}</strong></div>
      </Stats>

      <Table>
        {loading && <Empty><p>Loading invoices…</p></Empty>}
        {!loading && !invoices.length && (
          <Empty>
            <h3>{search ? "No invoices match your search" : "No invoices yet"}</h3>
            <p>{search ? "Try a different client name or invoice number." : "Generate your first tax invoice."}</p>
            <PrimaryButton type="button" onClick={() => navigate("/admin/invoices/new")}>+ Generate invoice</PrimaryButton>
          </Empty>
        )}
        {!loading && invoices.length > 0 && (
          <>
            <Row className="head">
              <span>Invoice no.</span>
              <span>Client</span>
              <span>Date</span>
              <span className="r">Total</span>
              <span className="r">Balance due</span>
              <span />
            </Row>
            {invoices.map((inv) => (
              <Row
                className="item"
                key={inv._id}
                role="link"
                tabIndex={0}
                aria-label={`View ${inv.invoiceNumber} for ${inv.billName}`}
                onClick={() => open(inv)}
                onKeyDown={(e) => {
                  if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    open(inv);
                  }
                }}
              >
                <span className="num">{inv.invoiceNumber}</span>
                <span className="client">
                  <b>{inv.billName}</b>
                  {inv.billGstin && <small>GSTIN {inv.billGstin}</small>}
                </span>
                <span className="date">{formatDate(inv.invoiceDate)}</span>
                <span className="r total">₹ {money(inv.total)}</span>
                <span className={`r ${Number(inv.balance) > 0 ? "due" : "paid"}`}>₹ {money(inv.balance)}</span>
                <span className="acts" onClick={(e) => e.stopPropagation()}>
                  <SmallButton type="button" aria-label={`Edit ${inv.invoiceNumber}`} onClick={() => edit(inv)}>Edit</SmallButton>
                  <SmallButton type="button" $danger onClick={() => setToDelete(inv)}>Delete</SmallButton>
                  <IconButton
                    type="button"
                    title="Share"
                    aria-label={`Share ${inv.invoiceNumber}`}
                    disabled={!!downloading || !!sharing}
                    onClick={() => setSharing(inv)}
                  >
                    <FontAwesomeIcon icon={faShareNodes} />
                  </IconButton>
                  <IconButton
                    type="button"
                    $done={downloadedId === inv._id}
                    title="Download PDF"
                    aria-label={`Download ${inv.invoiceNumber} as PDF`}
                    disabled={!!downloading || !!sharing}
                    onClick={() => {
                      requestNotificationPermission();
                      setDownloading(inv);
                    }}
                  >
                    {downloading?._id === inv._id ? (
                      <FontAwesomeIcon icon={faSpinner} spin />
                    ) : downloadedId === inv._id ? (
                      <FontAwesomeIcon icon={faCheck} key="done" />
                    ) : (
                      <FontAwesomeIcon icon={faDownload} />
                    )}
                    {downloadedId === inv._id && <span className="bubble" key={`b-${inv._id}`}>Downloaded</span>}
                  </IconButton>
                </span>
              </Row>
            ))}
          </>
        )}
      </Table>

      <InvoiceWeights />
      {pdfInvoice && (
        <OffscreenPage aria-hidden="true">
          <div ref={pdfRef}>
            <InvoiceDocument invoice={pdfInvoice} totals={computeTotals(pdfInvoice)} />
          </div>
        </OffscreenPage>
      )}

      {sharing && (
        <InvoiceShareDialog
          invoiceId={sharing._id}
          invoiceNumber={sharing.invoiceNumber}
          billName={sharing.billName}
          fileName={invoiceFileName(sharing.billName, sharing.invoiceNumber)}
          buildPdf={() => createInvoicePdfBlob(pdfRef.current.firstElementChild)}
          onClose={() => setSharing(null)}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete invoice?"
          message={`${toDelete.invoiceNumber} for ${toDelete.billName} will be permanently removed.`}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </Page>
  );
}
