const express = require("express");
const rateLimit = require("express-rate-limit");
const { getSharedInvoice } = require("../controllers/invoicesController");

// Public, no sign-in: lets a client open an invoice from the link they were sent.
const router = express.Router();

const sharedInvoiceLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests. Please try again in a few minutes." },
});

router.get("/:token", sharedInvoiceLimiter, getSharedInvoice);

module.exports = router;
