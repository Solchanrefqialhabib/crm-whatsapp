const db = require("../config/db");

function sanitizeBody(body) {
  if (!body || typeof body !== "object") return null;

  const sensitiveKeys = new Set(["password", "oldPassword", "newPassword"]);
  const result = {};

  for (const [key, value] of Object.entries(body)) {
    if (sensitiveKeys.has(key)) {
      result[key] = "***";
      continue;
    }
    result[key] = value;
  }

  return result;
}

function createActionLabel(req) {
  return `${req.method} ${req.baseUrl || ""}${req.path || req.url}`;
}

function auditLogger(req, res, next) {
  const startedAt = Date.now();

  res.on("finish", () => {
    if (!["POST", "PUT", "DELETE"].includes(req.method)) return;
    if (!req.originalUrl.startsWith("/api")) return;

    const statusCode = res.statusCode;
    if (statusCode >= 500) return;

    const payload = {
      user_id: req.user?.id || null,
      username: req.user?.username || null,
      role: req.user?.role || null,
      action: createActionLabel(req),
      method: req.method,
      endpoint: req.originalUrl,
      request_body: sanitizeBody(req.body || {}),
      status_code: statusCode,
      ip_address: req.ip || req.socket?.remoteAddress || null,
      user_agent: req.headers["user-agent"] || null,
      response_ms: Date.now() - startedAt,
    };

    db.query(
      `INSERT INTO audit_log
      (user_id, username, role, action, method, endpoint, request_body, status_code, ip_address, user_agent, response_ms)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.user_id,
        payload.username,
        payload.role,
        payload.action,
        payload.method,
        payload.endpoint,
        JSON.stringify(payload.request_body),
        payload.status_code,
        payload.ip_address,
        payload.user_agent,
        payload.response_ms,
      ]
    ).catch((error) => {
      console.warn("Audit log insert failed:", error.message);
    });
  });

  next();
}

module.exports = auditLogger;
