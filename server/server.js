require("dotenv").config();

// Force Google DNS to resolve MongoDB Atlas SRV records
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const migrateClientStatuses = require("./utils/migrateClientStatuses");
const errorHandler = require("./middlewares/errorHandler");
const { startTaskScheduler } = require("./controllers/tasksController");

const app = express();

connectDB().then(migrateClientStatuses).then(startTaskScheduler);

const allowedOrigins = [
  process.env.CLIENT_URL,
  ...(process.env.CLIENT_URLS || "").split(","),
  "http://localhost:3000",
  "https://www.arpassociates.in",
  "https://arpassociates.in",
]
  .map((o) => o && o.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

// Public pages (shared invoice links) are opened by clients from any device or address.
const publicCors = cors({ origin: true, methods: ["GET", "OPTIONS"], optionsSuccessStatus: 204 });
const adminCors = cors(corsOptions);
app.use((req, res, next) => (req.path.startsWith("/api/public/") ? publicCors : adminCors)(req, res, next));
app.options("*", (req, res, next) => (req.path.startsWith("/api/public/") ? publicCors : adminCors)(req, res, next));
// Emailing an invoice uploads its PDF, so that one route accepts a larger body.
app.use("/api/invoices/:id/email", express.json({ limit: "20mb" }));
app.use(express.json({ limit: "5mb" }));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/leads", require("./routes/leads"));
app.use("/leads", require("./routes/leads"));
app.use("/api/clients", require("./routes/clients"));
app.use("/api/users", require("./routes/users"));
app.use("/api/tasks", require("./routes/tasks"));
app.use("/api/billing", require("./routes/billing"));
app.use("/api/invoices", require("./routes/invoices"));
app.use("/api/public/invoices", require("./routes/publicInvoices"));
app.use("/api/public/team", require("./routes/publicTeam"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/push", require("./routes/push"));

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ARP Associates API is running",
  });
});

// Unknown API addresses answer in JSON like every other API error.
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "API route not found" });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
