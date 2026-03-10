const db = require("../../../config/db");
const redisConnection = require("../../../config/redis");
const env = require("../../../config/env");
const whatsappService = require("../../../services/whatsapp.service");

class MonitoringController {
  async getOverview(req, res) {
    try {
      const [
        [nasabahResult],
        [templateResult],
        [pesanResult],
        [auditCountResult],
      ] = await Promise.all([
        db.query("SELECT COUNT(*) as total FROM nasabah"),
        db.query("SELECT COUNT(*) as total FROM templates"),
        db.query(
          `SELECT
            COUNT(*) as total,
            SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent,
            SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending
           FROM pesan_log`
        ),
        db.query("SELECT COUNT(*) as total FROM audit_log"),
      ]);

      const devices = whatsappService.getAllStatuses();
      const readyDevices = devices.filter((item) => item?.ready).length;

      return res.json({
        success: true,
        data: {
          redisEnabled: env.redis.enabled,
          totals: {
            nasabah: nasabahResult[0]?.total || 0,
            template: templateResult[0]?.total || 0,
            pesan: {
              total: pesanResult[0]?.total || 0,
              sent: pesanResult[0]?.sent || 0,
              failed: pesanResult[0]?.failed || 0,
              pending: pesanResult[0]?.pending || 0,
            },
            auditLogs: auditCountResult[0]?.total || 0,
          },
          devices: {
            total: devices.length,
            ready: readyDevices,
            detail: devices,
          },
        },
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getAuditLogs(req, res) {
    try {
      const page = Number(req.query.page || 1);
      const limit = Number(req.query.limit || 20);
      const offset = (page - 1) * limit;

      const [rows] = await db.query(
        "SELECT * FROM audit_log ORDER BY created_at DESC LIMIT ? OFFSET ?",
        [limit, offset]
      );
      const [countRows] = await db.query(
        "SELECT COUNT(*) as total FROM audit_log"
      );

      return res.json({
        success: true,
        data: rows,
        pagination: {
          page,
          limit,
          total: countRows[0]?.total || 0,
          totalPages: Math.ceil((countRows[0]?.total || 0) / limit),
        },
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  async getHealth(req, res) {
    const result = {
      serverTime: new Date().toISOString(),
      api: "ok",
      database: "down",
      redis: env.redis.enabled ? "down" : "disabled",
      whatsapp: "down",
    };

    try {
      await db.query("SELECT 1");
      result.database = "ok";
    } catch {
      result.database = "down";
    }

    if (env.redis.enabled && redisConnection) {
      try {
        await redisConnection.ping();
        result.redis = "ok";
      } catch {
        result.redis = "down";
      }
    }

    try {
      result.whatsapp = whatsappService.getReadyDevices().length > 0 ? "ok" : "degraded";
    } catch {
      result.whatsapp = "down";
    }

    const overall =
      result.database === "ok" &&
      (result.redis === "ok" || result.redis === "disabled") &&
      (result.whatsapp === "ok" || result.whatsapp === "degraded")
        ? "healthy"
        : "degraded";

    return res.json({
      success: true,
      data: {
        overall,
        ...result,
      },
    });
  }
}

module.exports = new MonitoringController();
