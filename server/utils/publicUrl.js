const os = require("os");

/*
 * Base address of the public website, used to build invoice links that clients open.
 *
 * 1. PUBLIC_SITE_URL in .env (set this in production, e.g. https://www.arpassociates.in).
 * 2. Otherwise the address the admin is using (the request's Origin).
 * 3. If that is localhost, it is swapped for this computer's network IP so the link
 *    also opens on phones and other computers on the same Wi-Fi during development.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const lanAddress = () => {
  const candidates = [];
  for (const [name, entries] of Object.entries(os.networkInterfaces())) {
    for (const entry of entries || []) {
      if (entry.family !== "IPv4" && entry.family !== 4) continue;
      if (entry.internal) continue;
      // Skip virtual adapters (WSL, Hyper-V, VirtualBox, VPNs) when a real one exists.
      const virtual = /vEthernet|WSL|Hyper-V|VirtualBox|VMware|docker|Loopback|tailscale|zerotier/i.test(name);
      candidates.push({ address: entry.address, virtual, privateLan: /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(entry.address) });
    }
  }
  candidates.sort((a, b) => a.virtual - b.virtual || b.privateLan - a.privateLan);
  return candidates[0]?.address || "";
};

const requestOrigin = (req) => {
  // Set by the development proxy (client/src/setupProxy.js).
  const forwarded = req.get("x-forwarded-origin");
  if (forwarded) return forwarded;
  const origin = req.get("origin");
  if (origin && origin !== "null") return origin;
  const referer = req.get("referer");
  if (referer) {
    try {
      return new URL(referer).origin;
    } catch {
      /* ignore */
    }
  }
  return process.env.CLIENT_URL || "";
};

const publicSiteUrl = (req) => {
  const configured = String(process.env.PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  const origin = requestOrigin(req).replace(/\/+$/, "");
  try {
    const url = new URL(origin);
    if (LOCAL_HOSTS.has(url.hostname)) {
      const ip = lanAddress();
      if (ip) url.hostname = ip;
    }
    return url.origin;
  } catch {
    return "https://www.arpassociates.in";
  }
};

const publicInvoiceUrl = (req, token) => `${publicSiteUrl(req)}/invoice/${token}`;

module.exports = { publicSiteUrl, publicInvoiceUrl };
