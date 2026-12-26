// Turns any error into a JSON answer. Known client mistakes get a 4xx status and a plain
// message; unexpected errors are logged and, in production, reported without internals.
const { isMailError, describeMailError } = require("../config/email");

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  // Email failures anywhere (OTP, password reset…) explain their real cause.
  if (isMailError(err)) {
    console.error("[email-failed]", req.method, req.originalUrl, err.code, err.responseCode || "", err.message);
    return res.status(502).json({ success: false, message: describeMailError(err), reason: err.code || "EMAIL_FAILED" });
  }

  let status = err.statusCode || err.status || 500;
  let message = err.message || "Internal Server Error";

  if (err.name === "CastError") {
    // e.g. /api/clients/not-an-id
    status = err.kind === "ObjectId" ? 404 : 400;
    message = err.kind === "ObjectId" ? "Record not found" : `Invalid value for ${err.path}`;
  } else if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors || {}).map((e) => e.message).join(", ") || "Invalid data";
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || err.keyPattern || {})[0];
    message = field ? `A record with this ${field} already exists` : "This record already exists";
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "The request body is not valid JSON";
  } else if (err.type === "entity.too.large") {
    status = 413;
    message = "The upload is too large";
  }

  if (status >= 500) {
    console.error(err.stack || err);
    if (process.env.NODE_ENV === "production") message = "Something went wrong. Please try again.";
  }

  res.status(status).json({ success: false, message });
};

module.exports = errorHandler;
