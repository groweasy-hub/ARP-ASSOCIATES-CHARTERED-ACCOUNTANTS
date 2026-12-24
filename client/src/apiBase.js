/*
 * Address of the backend API.
 *
 * REACT_APP_API_URL points at "localhost:5000" during development. A page opened
 * from a phone, another computer or an HTTPS tunnel cannot reach that, so there the
 * API is called on the page's own address ("/api"), which the dev server forwards
 * to the backend (see setupProxy.js). Production builds use the configured URL.
 */
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]", "::1"];

const configured = () => {
  const root = (process.env.REACT_APP_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");
  return root.endsWith("/api") ? root : `${root}/api`;
};

export const apiBase = () => {
  const root = configured();
  if (typeof window === "undefined") return root;
  try {
    const url = new URL(root);
    if (LOCAL_HOSTS.includes(url.hostname) && !LOCAL_HOSTS.includes(window.location.hostname)) {
      return `${window.location.origin}/api`;
    }
  } catch {
    /* keep the configured value */
  }
  return root;
};

export default apiBase;
