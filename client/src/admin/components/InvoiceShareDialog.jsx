import { useEffect, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { faCopy, faEnvelope, faFilePdf, faLink, faPaperPlane, faSpinner, faXmark } from "@fortawesome/free-solid-svg-icons";
import api from "../api";
import { toast } from "./Toast";
import { pdfFile, saveBlob } from "../utils/invoicePdf";
import { isShareCancel, reportInvoiceActivity } from "../utils/invoiceActivity";

/*
 * Share an invoice two ways:
 *  - as a file: the PDF goes to the device share sheet (WhatsApp, Mail, Drive…);
 *  - as a link: a public page where the client sees the invoice without signing in.
 * Both carry the invoice message (wording comes from the server), and Email sends
 * the PDF attached plus the link through the server mailer.
 * The PDF and the link are prepared as soon as the dialog opens, so the share
 * sheet opens straight from the click (browsers only allow it inside a click).
 */

const fadeIn = keyframes`from{opacity:0}to{opacity:1}`;
const rise = keyframes`from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}`;

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 8000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(8, 23, 48, 0.5);
  animation: ${fadeIn} 0.2s ease;

  @media (max-width: 560px) {
    align-items: flex-end;
    padding: 0;
  }
`;

const Box = styled.div`
  width: 100%;
  max-width: 480px;
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 18px 42px rgba(13, 34, 68, 0.16);
  animation: ${rise} 0.25s cubic-bezier(0.22, 1, 0.36, 1);

  @media (max-width: 560px) {
    max-width: none;
    border-radius: 8px 8px 0 0;
    padding-bottom: env(safe-area-inset-bottom);
  }
`;

const Head = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #dfe5ec;

  h3 {
    margin: 0;
    color: #0d2244;
    font-size: 0.95rem;
  }
  p {
    margin: 0.25rem 0 0;
    color: #5d6b80;
    font-size: 0.75rem;
    overflow-wrap: anywhere;
  }
`;

const Close = styled.button`
  display: grid;
  flex: 0 0 auto;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 1px solid #dfe5ec;
  border-radius: 4px;
  background: #fff;
  color: #5d6b80;
  cursor: pointer;
  &:hover {
    border-color: #c9d2dd;
    color: #0d2244;
  }
`;

const Body = styled.div`
  display: grid;
  gap: 1rem;
  padding: 1.25rem;
`;

const Options = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1px;
  overflow: hidden;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #dfe5ec;

  @media (max-width: 380px) {
    grid-template-columns: 1fr;
  }
`;

const Option = styled.button`
  display: grid;
  gap: 0.5rem;
  justify-items: start;
  padding: 1rem;
  border: 0;
  background: #fff;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 150ms ease;

  &:hover:not(:disabled) {
    background: #f2f5f9;
  }
  &:disabled {
    cursor: progress;
  }
  &:focus-visible {
    outline: 2px solid #0254a0;
    outline-offset: -2px;
  }

  .icon {
    display: grid;
    width: 2.25rem;
    height: 2.25rem;
    place-items: center;
    border-radius: 4px;
    background: ${({ $tone }) => ($tone === "file" ? "#b4231814" : "#0254a014")};
    color: ${({ $tone }) => ($tone === "file" ? "#b42318" : "#0254a0")};
  }
  strong {
    color: #0d2244;
    font-size: 0.85rem;
  }
  small {
    color: #5d6b80;
    font-size: 0.72rem;
    line-height: 1.45;
  }
`;

const Label = styled.div`
  color: #5d6b80;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
`;

const LinkRow = styled.div`
  display: flex;
  gap: 8px;

  input {
    flex: 1;
    min-width: 0;
    height: 36px;
    box-sizing: border-box;
    padding: 0 10px;
    border: 1px solid #c9d2dd;
    border-radius: 4px;
    background: #f6f8fb;
    color: #0d2244;
    font: inherit;
    font-size: 0.75rem;
    outline: none;
  }
  input:focus {
    border-color: #0254a0;
    box-shadow: 0 0 0 3px rgba(2, 84, 160, 0.18);
  }
`;

const Button = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border: 1px solid ${({ $primary }) => ($primary ? "#0254a0" : "#c9d2dd")};
  border-radius: 4px;
  background: ${({ $primary }) => ($primary ? "#0254a0" : "#fff")};
  color: ${({ $primary }) => ($primary ? "#fff" : "#0d2244")};
  font: inherit;
  font-size: 0.75rem;
  white-space: nowrap;
  cursor: pointer;
  &:hover:not(:disabled) {
    border-color: #0254a0;
    background: ${({ $primary }) => ($primary ? "#024987" : "#eef4fb")};
  }
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  svg {
    width: 13px;
    height: 13px;
  }
`;

const Quick = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const Foot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 0.75rem;
  border-top: 1px solid #eef2f6;
  color: #5d6b80;
  font-size: 0.72rem;

  button {
    padding: 0;
    border: 0;
    background: none;
    color: #b42318;
    font: inherit;
    cursor: pointer;
  }
  button:hover {
    text-decoration: underline;
  }
`;

const EmailPanel = styled.form`
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid #dfe5ec;
  border-radius: 8px;
  background: #f6f8fb;

  label {
    display: grid;
    gap: 5px;
    color: #0d2244;
    font-size: 0.72rem;
  }
  input {
    height: 36px;
    box-sizing: border-box;
    padding: 0 10px;
    border: 1px solid #c9d2dd;
    border-radius: 4px;
    background: #fff;
    color: #0d2244;
    font: inherit;
    font-size: 0.78rem;
    outline: none;
  }
  input:focus {
    border-color: #0254a0;
    box-shadow: 0 0 0 3px rgba(2, 84, 160, 0.18);
  }
  small {
    color: #5d6b80;
    font-size: 0.7rem;
    line-height: 1.45;
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
`;

const MessagePreview = styled.details`
  border: 1px solid #dfe5ec;
  border-radius: 4px;
  background: #fff;

  summary {
    padding: 8px 10px;
    color: #0254a0;
    font-size: 0.72rem;
    cursor: pointer;
  }
  pre {
    max-height: 220px;
    margin: 0;
    padding: 0 10px 10px;
    overflow: auto;
    color: #3b4a63;
    font: inherit;
    font-size: 0.72rem;
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-word;
  }
`;

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / http: copy through a temporary text field.
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    Object.assign(field.style, { position: "fixed", top: "0", left: "-9999px", opacity: "0" });
    document.body.appendChild(field);
    field.select();
    field.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    field.remove();
    return ok;
  }
};

const blobToBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

// wa.me needs the number with country code and digits only; Indian 10-digit numbers get 91.
const whatsappNumber = (phone) => {
  let digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  return digits.length >= 11 && digits.length <= 15 ? digits : "";
};

const viewedLabel = (share) => {
  if (!share?.views) return "Not opened by the client yet";
  const when = share.lastViewedAt ? new Date(share.lastViewedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "";
  return `Opened ${share.views} time${share.views === 1 ? "" : "s"}${when ? ` · last ${when}` : ""}`;
};

/**
 * @param invoiceId     saved invoice id
 * @param invoiceNumber e.g. INV/2627/126
 * @param billName      client name
 * @param fileName      file name without ".pdf"
 * @param buildPdf      async () => Blob of the invoice PDF
 * @param onClose       closes the dialog
 */
export default function InvoiceShareDialog({ invoiceId, invoiceNumber, billName, fileName, buildPdf, onClose }) {
  const [share, setShare] = useState(null);
  const [linkError, setLinkError] = useState("");
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [busy, setBusy] = useState("");
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [emailCc, setEmailCc] = useState("");
  const inputRef = useRef(null);
  const buildRef = useRef(buildPdf);

  const link = share?.url || "";
  const whatsappText = share?.messages?.whatsapp || "";

  useEffect(() => {
    let cancelled = false;
    api.post(`/invoices/${invoiceId}/share`, {}).then((res) => {
      if (cancelled) return;
      if (res?.success) {
        setShare(res.share);
        setEmailTo(res.share.contact?.email || "");
      } else setLinkError(res?.message || "Could not create the link.");
    });
    buildRef
      .current()
      .then((blob) => !cancelled && setFile(pdfFile(blob, fileName)))
      .catch((err) => {
        console.error(err);
        if (!cancelled) setFileError("Could not prepare the PDF.");
      });
    return () => {
      cancelled = true;
    };
  }, [invoiceId, fileName]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // File + message: in WhatsApp the message becomes the caption of the PDF.
  const shareFile = async () => {
    if (!file || !whatsappText) return;
    setBusy("file");
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: file.name, text: whatsappText });
        toast.success(`Shared ${file.name}`);
        reportInvoiceActivity(invoiceId, "shared_file", fileName);
      } else {
        // Browsers without file sharing (e.g. Firefox, older desktops): download it and copy the message.
        await saveBlob(file, file.name);
        const copied = await copyText(whatsappText);
        toast.info(
          `This browser can't share files directly, so ${file.name} was downloaded${copied ? " and the message was copied" : ""}. Attach it to your message.`
        );
        reportInvoiceActivity(invoiceId, "downloaded", fileName);
      }
    } catch (err) {
      if (!isShareCancel(err)) {
        console.error(err);
        toast.error("Could not share the file. Please try again.");
      }
    } finally {
      setBusy("");
    }
  };

  const copyLink = async () => {
    if (!link) return;
    if (await copyText(link)) toast.success("Link copied.");
    else {
      inputRef.current?.select();
      toast.error("Could not copy automatically. Select the link and copy it.");
    }
  };

  // Message with the link in it, through the device share sheet (or copied where there is none).
  const shareLink = async () => {
    if (!link) return;
    const data = { title: `Invoice ${invoiceNumber}`, text: whatsappText };
    setBusy("link");
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
        await navigator.share(data);
        toast.success("Invoice link shared");
      } else {
        if (!(await copyText(whatsappText))) {
          toast.error("Could not copy automatically. Select the link and copy it.");
          return;
        }
        toast.success("Message with the invoice link copied. Paste it into WhatsApp, SMS or email.");
      }
      reportInvoiceActivity(invoiceId, "shared_link", fileName);
    } catch (err) {
      if (!isShareCancel(err)) {
        console.error(err);
        toast.error("Could not share the link. Please try again.");
      }
    } finally {
      setBusy("");
    }
  };

  // Opens WhatsApp (app on phones, WhatsApp Web / Desktop on computers) with the message ready.
  const openWhatsApp = () => {
    const number = whatsappNumber(share?.contact?.phone);
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(whatsappText)}`, "_blank", "noopener,noreferrer");
    reportInvoiceActivity(invoiceId, "shared_link", fileName);
  };

  const sendEmail = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error("The PDF is still being prepared. Please wait a moment.");
      return;
    }
    if (!emailTo.trim()) {
      toast.error("Enter the client's email address.");
      return;
    }
    setBusy("email");
    try {
      const res = await api.post(`/invoices/${invoiceId}/email`, {
        to: emailTo,
        cc: emailCc,
        fileName: file.name,
        pdfBase64: await blobToBase64(file),
      });
      if (!res?.success) {
        toast.error(res?.message || "Could not send the email.");
        return;
      }
      toast.success(res.message || "Invoice emailed");
      setEmailOpen(false);
      window.dispatchEvent(new Event("arp:refresh-nav-counts"));
    } catch (err) {
      console.error(err);
      toast.error("Could not send the email. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const disableLink = async () => {
    setBusy("revoke");
    const res = await api.delete(`/invoices/${invoiceId}/share`);
    setBusy("");
    if (!res?.success) {
      toast.error(res?.message || "Could not disable the link.");
      return;
    }
    toast.success("Link disabled. The old link no longer opens the invoice.");
    onClose();
  };

  const ready = !!link && !!whatsappText;

  return (
    <Overlay onClick={onClose}>
      <Box role="dialog" aria-modal="true" aria-labelledby="share-invoice-title" onClick={(e) => e.stopPropagation()}>
        <Head>
          <div>
            <h3 id="share-invoice-title">Share invoice {invoiceNumber}</h3>
            <p>
              {billName ? `${billName} · ` : ""}
              {fileName}.pdf
            </p>
          </div>
          <Close type="button" aria-label="Close" onClick={onClose}>
            <FontAwesomeIcon icon={faXmark} />
          </Close>
        </Head>

        <Body>
          <Options>
            <Option type="button" $tone="file" onClick={shareFile} disabled={!file || !ready || !!busy}>
              <span className="icon">
                <FontAwesomeIcon icon={!file && !fileError ? faSpinner : faFilePdf} spin={!file && !fileError} />
              </span>
              <strong>Share as file</strong>
              <small>{fileError || (file ? "PDF with the invoice message, to WhatsApp, email or any app." : "Preparing the PDF…")}</small>
            </Option>
            <Option type="button" $tone="link" onClick={shareLink} disabled={!ready || !!busy}>
              <span className="icon">
                <FontAwesomeIcon icon={!link && !linkError ? faSpinner : faLink} spin={!link && !linkError} />
              </span>
              <strong>Share as link</strong>
              <small>{linkError || (link ? "Invoice message with the link. Opens on any device, no login." : "Creating the link…")}</small>
            </Option>
          </Options>

          {ready && (
            <>
              <div style={{ display: "grid", gap: 8 }}>
                <Label>Invoice link</Label>
                <LinkRow>
                  <input ref={inputRef} readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Invoice link" />
                  <Button type="button" $primary onClick={copyLink}>
                    <FontAwesomeIcon icon={faCopy} /> Copy
                  </Button>
                </LinkRow>
              </div>

              <MessagePreview>
                <summary>Message that will be sent</summary>
                <pre>{whatsappText}</pre>
              </MessagePreview>

              <Quick>
                <Button type="button" onClick={openWhatsApp} title={share.contact?.phone ? `Opens the chat with ${share.contact.phone}` : "Choose the chat in WhatsApp"}>
                  <FontAwesomeIcon icon={faWhatsapp} /> WhatsApp
                </Button>
                <Button type="button" onClick={() => setEmailOpen((v) => !v)} aria-expanded={emailOpen}>
                  <FontAwesomeIcon icon={faEnvelope} /> Email
                </Button>
                <Button type="button" onClick={() => window.open(link, "_blank", "noopener,noreferrer")}>
                  Preview
                </Button>
              </Quick>

              {emailOpen && (
                <EmailPanel onSubmit={sendEmail}>
                  <label>
                    To
                    <input
                      type="text"
                      inputMode="email"
                      autoComplete="email"
                      value={emailTo}
                      onChange={(e) => setEmailTo(e.target.value)}
                      placeholder="client@example.com"
                      autoFocus
                    />
                  </label>
                  <label>
                    CC <small>(optional, separate several with commas)</small>
                    <input type="text" inputMode="email" value={emailCc} onChange={(e) => setEmailCc(e.target.value)} />
                  </label>
                  <small>
                    Subject: {share.messages.emailSubject}. The PDF is attached and the invoice link is in the email.
                    {share.emailConfigured === false && " Email is not set up on the server yet."}
                  </small>
                  <MessagePreview>
                    <summary>Email text</summary>
                    <pre>{share.messages.emailText}</pre>
                  </MessagePreview>
                  <div className="actions">
                    <Button type="button" onClick={() => setEmailOpen(false)} disabled={busy === "email"}>
                      Cancel
                    </Button>
                    <Button type="submit" $primary disabled={!file || !!busy}>
                      <FontAwesomeIcon icon={busy === "email" ? faSpinner : faPaperPlane} spin={busy === "email"} />
                      {busy === "email" ? "Sending…" : "Send email"}
                    </Button>
                  </div>
                </EmailPanel>
              )}

              <Foot>
                <span>{viewedLabel(share)}</span>
                <button type="button" onClick={disableLink} disabled={!!busy}>
                  {busy === "revoke" ? "Disabling…" : "Disable link"}
                </button>
              </Foot>
            </>
          )}
        </Body>
      </Box>
    </Overlay>
  );
}
