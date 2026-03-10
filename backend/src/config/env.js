require("dotenv").config();

function toBoolean(value, defaultValue = false) {
  if (value === undefined) return defaultValue;
  return String(value).toLowerCase() === "true";
}

function toNumber(value, defaultValue) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : defaultValue;
}

module.exports = {
  port: toNumber(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  jwt: {
    secret: process.env.JWT_SECRET || "your-secret-key-change-in-production",
    expiresIn: process.env.JWT_EXPIRES_IN || "24h",
  },
  db: {
    host: process.env.DB_HOST || "localhost",
    port: toNumber(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "crm_whatsapp",
    connectionLimit: toNumber(process.env.DB_CONNECTION_LIMIT, 10),
  },
  redis: {
    enabled: toBoolean(process.env.REDIS_ENABLED, true),
    host: process.env.REDIS_HOST || "localhost",
    port: toNumber(process.env.REDIS_PORT, 6379),
  },
  whatsapp: {
    sessionPath: process.env.SESSION_PATH || "./sessions",
    headless: toBoolean(process.env.HEADLESS, true),
    blastDailyLimit: toNumber(process.env.BLAST_DAILY_LIMIT, 100),
    blastMinDelayMs: toNumber(process.env.BLAST_MIN_DELAY_MS, 20000),
    blastMaxDelayMs: toNumber(process.env.BLAST_MAX_DELAY_MS, 45000),
    blastBreakEvery: toNumber(process.env.BLAST_BREAK_EVERY, 10),
    blastBreakMs: toNumber(process.env.BLAST_BREAK_MS, 60000),
  },
  upload: {
    path: process.env.UPLOAD_PATH || "./uploads",
    maxSize: toNumber(process.env.MAX_UPLOAD_SIZE, 5 * 1024 * 1024),
  },
  security: {
    trustProxy: toBoolean(process.env.TRUST_PROXY, false),
    apiRateLimitWindowMs: toNumber(process.env.API_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    apiRateLimitMax: toNumber(process.env.API_RATE_LIMIT_MAX, 300),
    authRateLimitWindowMs: toNumber(process.env.AUTH_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    authRateLimitMax: toNumber(process.env.AUTH_RATE_LIMIT_MAX, 10),
  },
  defaultAdmin: {
    username: process.env.ADMIN_USER || "admin",
    password: process.env.ADMIN_PASSWORD || "password",
  },
  scheduler: {
    pollMs: toNumber(process.env.SCHEDULER_POLL_MS, 15000),
  },
  janjiFollowup: {
    enabled: toBoolean(process.env.JANJI_FOLLOWUP_ENABLED, true),
    pollMs: toNumber(process.env.JANJI_FOLLOWUP_POLL_MS, 60000),
  },
};
