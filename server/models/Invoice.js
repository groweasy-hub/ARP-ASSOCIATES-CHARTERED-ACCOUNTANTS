const mongoose = require("mongoose");

const invoiceItemSchema = new mongoose.Schema(
  {
    description: { type: String, trim: true, default: "" },
    hsn: { type: String, trim: true, default: "" },
    amount: { type: Number, default: 0 },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, trim: true, unique: true },
    invoiceDate: { type: String, trim: true, default: "" }, // YYYY-MM-DD, as printed
    dueDate: { type: String, trim: true, default: "" }, // YYYY-MM-DD, shown in the WhatsApp / email message
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client", default: null },
    billName: { type: String, required: true, trim: true },
    billAddress: { type: String, default: "" },
    billGstin: { type: String, trim: true, uppercase: true, default: "" },
    placeOfSupply: { type: String, trim: true, default: "36" },
    gstRate: { type: Number, default: 18 },
    items: { type: [invoiceItemSchema], default: [] },
    previousBalance: { type: Number, default: 0 },
    amountPaid: { type: Number, default: 0 },
    notes: { type: String, default: "" },
    subTotal: { type: Number, default: 0 },
    taxTotal: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    balance: { type: Number, default: 0 },
    // Public share link: anyone holding the token can view this invoice without signing in.
    shareToken: { type: String, default: undefined },
    sharedAt: { type: Date, default: null },
    shareViews: { type: Number, default: 0 },
    shareLastViewedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", default: null },
  },
  { timestamps: true }
);

invoiceSchema.index({ billName: 1 });
invoiceSchema.index({ createdAt: -1 });
invoiceSchema.index({ shareToken: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("Invoice", invoiceSchema);
