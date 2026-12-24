import { apiBase } from "../apiBase";
import { saveBlob } from "./utils/invoicePdf";

const BASE = apiBase();
const OFFLINE_MESSAGE = "Unable to reach the server. Please try again shortly.";

const getToken = () => localStorage.getItem("arp_admin_token");

const headers = (extra = {}) => ({
  "Content-Type": "application/json",
  ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
  ...extra,
});

// A signed-in request answered with 401 means the session has ended (expired or signed out
// elsewhere): AuthContext listens for this and sends the user to the login page.
const sessionEnded = (path, status) =>
  status === 401 && getToken() && !/^\/auth\/(login|logout|password|forgot-password|reset-password|profile)/.test(path);

/*
 * Every call resolves (never throws) to the JSON body. Failures carry
 * `success: false` plus `httpStatus`, or `networkError: true` when the server
 * could not be reached, so callers can tell "offline" from "refused".
 */
const request = async (method, path, body) => {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers: headers(),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    return { success: false, networkError: true, message: OFFLINE_MESSAGE };
  }
  let data;
  try {
    data = await response.json();
  } catch {
    data = { success: false, message: response.ok ? "Unexpected response from the server." : `Request failed (${response.status}).` };
  }
  if (data && typeof data === "object" && !Array.isArray(data)) {
    if (!response.ok) {
      data.success = false;
      data.httpStatus = response.status;
    }
  }
  if (sessionEnded(path, response.status)) {
    window.dispatchEvent(new CustomEvent("arp:session-ended"));
  }
  return data;
};

const api = {
  post: (path, body) => request("POST", path, body ?? {}),
  get: (path) => request("GET", path),
  patch: (path, body) => request("PATCH", path, body ?? {}),
  delete: (path) => request("DELETE", path),

  // Downloads a CSV export. Resolves to { success, message }.
  downloadCSV: async (path, fileName = `arp-leads-${new Date().toISOString().slice(0, 10)}.csv`) => {
    let response;
    try {
      response = await fetch(`${BASE}${path}`, { headers: headers() });
    } catch {
      return { success: false, networkError: true, message: OFFLINE_MESSAGE };
    }
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      if (sessionEnded(path, response.status)) window.dispatchEvent(new CustomEvent("arp:session-ended"));
      return { success: false, httpStatus: response.status, message: data.message || "Could not export the file." };
    }
    await saveBlob(await response.blob(), fileName);
    return { success: true };
  },
};

export default api;
