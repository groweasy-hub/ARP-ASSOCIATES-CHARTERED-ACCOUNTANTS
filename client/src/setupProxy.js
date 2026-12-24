/*
 * Development only (used automatically by `npm start`): forwards /api to the local
 * backend, so the site also works when opened from another device or through an
 * HTTPS tunnel, where "localhost:5000" would point at the wrong machine.
 */
const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function setupProxy(app) {
  const target = (process.env.REACT_APP_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");
  app.use(
    "/api",
    createProxyMiddleware({
      target,
      changeOrigin: false,
      xfwd: true,
      // Same-site requests through the proxy: hand the page address to the API separately
      // (used to build share links) so the admin CORS allow-list does not reject it.
      onProxyReq(proxyReq, req) {
        const origin = req.headers.origin;
        if (origin) {
          proxyReq.setHeader("x-forwarded-origin", origin);
          proxyReq.removeHeader("origin");
        }
      },
    })
  );
};
