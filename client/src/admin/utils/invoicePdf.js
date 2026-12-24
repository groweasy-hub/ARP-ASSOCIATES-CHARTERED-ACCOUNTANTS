/*
 * Turns the on-screen invoice (an A4 page laid out in points) into a PDF file.
 * The page is copied to an off-screen, unscaled host so the PDF does not depend
 * on the zoom level of the preview, rendered to a canvas, and sliced into A4 pages.
 *
 * Saving works on desktop and mobile browsers: the PDF is built as a Blob and
 * handed to the browser through an <a download> link, with fallbacks for
 * browsers (old iOS, in-app webviews) that ignore the download attribute.
 */

import { toast } from "../components/Toast";

// Phones (iOS Safari in particular) refuse canvases above ~16.7M pixels and draw
// them blank, so the render scale is capped by area as well as by a 3x maximum.
const MAX_CANVAS_PIXELS = 12_000_000;
const MAX_SCALE = 3;

const waitForImages = (root) =>
  Promise.all(
    [...root.querySelectorAll("img")].map((img) =>
      img.complete && img.naturalWidth
        ? Promise.resolve()
        : new Promise((resolve) => {
            img.addEventListener("load", resolve, { once: true });
            img.addEventListener("error", resolve, { once: true });
          })
    )
  );

export const invoiceFileName = (billName, invoiceNumber) =>
  `${(billName || "Invoice").trim()} - ${(invoiceNumber || "").trim()}`
    .replace(/[\\/]+/g, "-")
    .replace(/[:*?"<>|~]+/g, "")
    .replace(/\s+/g, " ")
    .replace(/[ .-]+$/, "")
    .trim();

export const loadPdfLibs = async () => {
  const [{ jsPDF }, html2canvasModule] = await Promise.all([import("jspdf"), import("html2canvas")]);
  return { jsPDF, html2canvas: html2canvasModule.default || html2canvasModule };
};

export async function buildInvoicePdf(pageNode, { html2canvas, jsPDF, scale }) {
  const host = document.createElement("div");
  Object.assign(host.style, { position: "fixed", left: "-10000px", top: "0", zIndex: "-1", background: "#ffffff" });
  const clone = pageNode.cloneNode(true);
  host.appendChild(clone);
  document.body.appendChild(host);
  try {
    if (document.fonts) {
      await Promise.all([
        document.fonts.load("400 10pt 'Open Sans'"),
        document.fonts.load("700 10pt 'Open Sans'"),
      ]).catch(() => {});
      await document.fonts.ready;
    }
    await waitForImages(clone);
    const area = Math.max(1, clone.offsetWidth * clone.offsetHeight);
    const renderScale = scale || Math.max(1, Math.min(MAX_SCALE, Math.sqrt(MAX_CANVAS_PIXELS / area)));
    const canvas = await html2canvas(clone, {
      scale: renderScale,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: Math.max(document.documentElement.clientWidth, clone.offsetWidth + 20),
    });

    const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait", compress: true });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const pxPerPt = canvas.width / pageW;
    const pageHpx = Math.floor(pageH * pxPerPt);
    // A few pixels of tolerance so rounding never produces an empty trailing page.
    const pages = Math.max(1, Math.ceil((canvas.height - 6) / pageHpx));

    for (let i = 0; i < pages; i += 1) {
      const sliceH = Math.min(pageHpx, canvas.height - i * pageHpx);
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = sliceH;
      const ctx = slice.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(canvas, 0, i * pageHpx, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
      if (i > 0) pdf.addPage("a4", "portrait");
      // JPEG keeps the file small enough to send over WhatsApp / email and is far faster to encode on phones.
      pdf.addImage(slice.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, pageW, sliceH / pxPerPt, undefined, "FAST");
      slice.width = 0;
      slice.height = 0;
    }
    canvas.width = 0;
    canvas.height = 0;
    return pdf;
  } finally {
    host.remove();
  }
}

// Builds the PDF for an invoice page node and returns it as a Blob.
export async function createInvoicePdfBlob(pageNode) {
  const pdf = await buildInvoicePdf(pageNode, await loadPdfLibs());
  return pdf.output("blob");
}

export const pdfFile = (blob, fileName) => {
  const name = `${fileName}.pdf`;
  try {
    return new File([blob], name, { type: "application/pdf", lastModified: Date.now() });
  } catch {
    // Very old browsers without the File constructor.
    return Object.assign(blob, { name, lastModifiedDate: new Date() });
  }
};

const isIOS = () =>
  /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

// Chrome blocks downloads from pages served over plain http:// (anything but localhost)
// as "insecure". It cannot be turned off from the page; https:// is the fix.
const warnIfInsecure = () => {
  if (window.isSecureContext) return;
  toast.info(
    "This page is open on an http:// address, so Chrome may block the download as insecure. Click \"Keep\" in the downloads list, or use the https:// website."
  );
};

// Hands a Blob to the browser as a download named `fileName`, on any device.
export async function saveBlob(blob, fileName) {
  warnIfInsecure();
  if (typeof window.navigator.msSaveOrOpenBlob === "function") {
    window.navigator.msSaveOrOpenBlob(blob, fileName);
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const supportsDownload = "download" in a;
  // Installed iPhone/iPad home-screen apps cannot save <a download> files; show the PDF instead,
  // where the share sheet offers "Save to Files".
  const iosStandalone = isIOS() && (window.navigator.standalone || window.matchMedia?.("(display-mode: standalone)").matches);
  if (iosStandalone && navigator.canShare) {
    const file = pdfFile(blob, fileName.replace(/\.pdf$/i, ""));
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: fileName });
        URL.revokeObjectURL(url);
        return;
      } catch (err) {
        if (err?.name === "AbortError") {
          URL.revokeObjectURL(url);
          throw err;
        }
      }
    }
  }
  if (supportsDownload && !iosStandalone) {
    a.href = url;
    a.download = fileName;
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
  } else {
    const opened = window.open(url, "_blank");
    if (!opened) window.location.href = url;
  }
  // Revoking straight away cancels the download in Safari and Firefox.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// Builds the PDF for an invoice page node and downloads it as "<fileName>.pdf".
export async function downloadInvoicePdf(pageNode, fileName) {
  const blob = await createInvoicePdfBlob(pageNode);
  await saveBlob(blob, `${fileName}.pdf`);
  return blob;
}

/* ---------- device notifications ---------- */

// Call from a click handler: asks once for notification permission so the
// "downloaded" alert can appear in the phone / desktop notification tray.
export const requestNotificationPermission = () => {
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "default" && window.isSecureContext) {
      const result = Notification.requestPermission();
      if (result?.catch) result.catch(() => {});
    }
  } catch {
    /* unsupported: the in-app notification and toast still appear */
  }
};

// Shows a system notification, e.g. "S INFRA DEVELOPERS - INV/2627/126.pdf downloaded".
export async function showDeviceNotification(title, body, url) {
  try {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return false;
    const options = {
      body,
      icon: "/logo192.png",
      badge: "/logo192.png",
      tag: `arp-invoice-${Date.now()}`,
      data: { url: url || window.location.pathname },
    };
    const registration = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (registration?.showNotification) {
      await registration.showNotification(title, options);
      return true;
    }
    // Desktop browsers without a service worker; Android Chrome throws here, which is caught below.
    const note = new Notification(title, options);
    note.onclick = () => {
      window.focus();
      note.close();
    };
    return true;
  } catch {
    return false;
  }
}
