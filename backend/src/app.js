const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const authRoutes = require("./modules/auth/routes/auth.routes");
const nasabahRoutes = require("./modules/nasabah/routes/nasabah.routes");
const templateRoutes = require("./modules/template/routes/template.routes");
const deviceRoutes = require("./modules/device/routes/device.routes");
const pesanRoutes = require("./modules/pesan/routes/pesan.routes");
const monitoringRoutes = require("./modules/monitoring/routes/monitoring.routes");
const janjiBayarRoutes = require("./modules/janji-bayar/routes/janji-bayar.routes");
const dncRoutes = require("./modules/dnc/routes/dnc.routes");
const schedulerRoutes = require("./modules/scheduler/routes/scheduler.routes");
const env = require("./config/env");
const auditLogger = require("./middleware/auditLogger");

const app = express();
app.set("trust proxy", env.security.trustProxy);

app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Basic security headers without extra dependency.
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

app.use(auditLogger);

const apiLimiter = rateLimit({
  windowMs: env.security.apiRateLimitWindowMs,
  max: env.security.apiRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Terlalu banyak request. Coba lagi beberapa saat.",
  },
});

app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  next();
});

app.get("/", (req, res) => {
  res.json({
    message: "Backend CRM WhatsApp running",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  });
});

app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/nasabah", nasabahRoutes);
app.use("/api/templates", templateRoutes);
app.use("/api/devices", deviceRoutes);
app.use("/api/pesan", pesanRoutes);
app.use("/api/monitoring", monitoringRoutes);
app.use("/api/janji-bayar", janjiBayarRoutes);
app.use("/api/dnc", dncRoutes);
app.use("/api/scheduler", schedulerRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.url} tidak ditemukan`,
  });
});

app.use((err, req, res, next) => {
  console.error("ERROR:", err);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Terjadi kesalahan pada server",
    ...(env.nodeEnv === "development" ? { stack: err.stack } : {}),
  });
});

module.exports = app;
