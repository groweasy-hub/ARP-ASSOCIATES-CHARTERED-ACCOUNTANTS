const express = require("express");
const router = express.Router();
const {
  createInvoice,
  deleteInvoice,
  emailInvoice,
  getInvoice,
  listInvoices,
  nextInvoiceNumber,
  recordActivity,
  shareInvoice,
  unshareInvoice,
  updateInvoice,
} = require("../controllers/invoicesController");
const { protect, hasPermission } = require("../middlewares/auth");

router.use(protect);
router.get("/", hasPermission("clients.view"), listInvoices);
router.get("/next-number", hasPermission("clients.view"), nextInvoiceNumber);
router.post("/", hasPermission("clients.edit"), createInvoice);
router.get("/:id", hasPermission("clients.view"), getInvoice);
router.patch("/:id", hasPermission("clients.edit"), updateInvoice);
router.delete("/:id", hasPermission("clients.delete"), deleteInvoice);
router.post("/:id/share", hasPermission("clients.edit"), shareInvoice);
router.delete("/:id/share", hasPermission("clients.edit"), unshareInvoice);
router.post("/:id/email", hasPermission("clients.edit"), emailInvoice);
router.post("/:id/activity", hasPermission("clients.view"), recordActivity);

module.exports = router;
