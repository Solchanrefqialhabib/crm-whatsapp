const db = require("../../../config/db");
const env = require("../../../config/env");
const messageQueue = require("../../../queue/message.queue");
const pesanRepository = require("../repository/pesan.repository");
const parseTemplate = require("../../../utils/templateParser");
const whatsappService = require("../../../services/whatsapp.service");
const sleep = require("../../../utils/sleep");
const dncService = require("../../dnc/service/dnc.service");

class PesanService {
  constructor() {
    this.blastCampaignColumns = null;
  }

  async tableExists(tableName) {
    const [rows] = await db.query(
      `SELECT COUNT(*) AS total
       FROM information_schema.TABLES
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
      [tableName]
    );
    return Number(rows?.[0]?.total || 0) > 0;
  }

  normalizeDeviceId(deviceId) {
    const asNumber = Number(deviceId);
    return Number.isInteger(asNumber) && asNumber > 0 ? asNumber : null;
  }

  randomDelay() {
    const min = env.whatsapp.blastMinDelayMs;
    const max = env.whatsapp.blastMaxDelayMs;
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  async getTodaySentCount() {
    const [[row]] = await db.query(
      `SELECT COUNT(*) AS total
       FROM pesan_log
       WHERE status = 'sent' AND DATE(created_at) = CURDATE()`
    );
    return Number(row?.total || 0);
  }

  async getBlastCampaignColumns() {
    if (this.blastCampaignColumns) return this.blastCampaignColumns;

    const [columns] = await db.query("SHOW COLUMNS FROM blast_campaign");
    const names = new Set(columns.map((item) => item.Field));
    this.blastCampaignColumns = names;
    return names;
  }

  async getPesanLog(page = 1, limit = 10, filters = {}) {
    const safePage = Number(page) > 0 ? Number(page) : 1;
    const safeLimit = Number(limit) > 0 ? Number(limit) : 10;
    const offset = (safePage - 1) * safeLimit;

    const where = [];
    const params = [];

    if (filters.status) {
      where.push("status = ?");
      params.push(filters.status);
    }

    const hasNasabahIdColumn = await pesanRepository.hasNasabahIdColumn();

    if (filters.nasabah_id && hasNasabahIdColumn) {
      where.push("nasabah_id = ?");
      params.push(Number(filters.nasabah_id));
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await db.query(
      `SELECT * FROM pesan_log ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, safeLimit, offset]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) as total FROM pesan_log ${whereSql}`,
      params
    );

    const total = countRows[0]?.total || 0;
    return {
      data: rows,
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  async getStats() {
    const [[pesanTotal]] = await db.query(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending
       FROM pesan_log`
    );

    const [[nasabahTotal]] = await db.query(
      `SELECT
        COUNT(*) as total_nasabah,
        SUM(CASE WHEN status = 'aktif' THEN 1 ELSE 0 END) as aktif,
        SUM(CASE WHEN status = 'non-aktif' THEN 1 ELSE 0 END) as non_aktif
       FROM nasabah`
    );

    const [[janjiBayar]] = await db.query(
      `SELECT COUNT(*) as total FROM janji_bayar WHERE status = 'pending'`
    );

    let dncTotal = 0;
    if (await this.tableExists("dnc_list")) {
      const [[dncRow]] = await db.query(`SELECT COUNT(*) AS total FROM dnc_list`);
      dncTotal = Number(dncRow?.total || 0);
    }

    let scheduledPending = 0;
    if (await this.tableExists("scheduled_campaigns")) {
      const [[scheduleRow]] = await db.query(
        `SELECT COUNT(*) AS total
         FROM scheduled_campaigns
         WHERE status = 'pending'`
      );
      scheduledPending = Number(scheduleRow?.total || 0);
    }

    const todaySent = await this.getTodaySentCount();

    return {
      pesan: {
        total: pesanTotal.total || 0,
        sent: pesanTotal.sent || 0,
        failed: pesanTotal.failed || 0,
        pending: pesanTotal.pending || 0,
        todaySent,
        todayLimit: env.whatsapp.blastDailyLimit,
      },
      nasabah: {
        total_nasabah: nasabahTotal.total_nasabah || 0,
        aktif: nasabahTotal.aktif || 0,
        non_aktif: nasabahTotal.non_aktif || 0,
      },
      janjiBayarPending: janjiBayar.total || 0,
      dncTotal,
      scheduledPending,
    };
  }

  async getNasabahById(id) {
    const [rows] = await db.query("SELECT * FROM nasabah WHERE id = ? LIMIT 1", [
      id,
    ]);
    return rows[0];
  }

  async getTemplateById(id) {
    const [rows] = await db.query("SELECT * FROM templates WHERE id = ? LIMIT 1", [id]);
    return rows[0];
  }

  async sendManual(nasabahId, templateId = null, customMessage = null) {
    const nasabah = await this.getNasabahById(nasabahId);
    if (!nasabah) throw new Error("Nasabah tidak ditemukan");

    const blocked = await dncService.isBlocked(nasabah.nomor);
    if (blocked) {
      throw new Error(
        `Nomor ${blocked.nomor} ada di DNC (${blocked.reason || "do-not-contact"})`
      );
    }

    let pesan = (customMessage || "").trim();

    if (templateId) {
      const template = await this.getTemplateById(templateId);
      if (!template) throw new Error("Template tidak ditemukan");
      pesan = parseTemplate(template.isi, nasabah);
    }

    if (!nasabah.nomor || !pesan) {
      throw new Error("Pesan tidak boleh kosong");
    }

    let deviceId = null;
    let status = "pending";
    let errorMessage = null;

    try {
      const response = await whatsappService.sendMessageAuto(nasabah.nomor, pesan);
      deviceId = this.normalizeDeviceId(response.deviceId);
      status = "sent";
    } catch (error) {
      status = "failed";
      errorMessage = error.message;
    }

    const logResult = await pesanRepository.createLog({
      nasabah_id: nasabah.id,
      device_id: deviceId,
      nomor: nasabah.nomor,
      pesan,
      status,
      error_message: errorMessage,
    });

    return {
      logId: logResult.insertId,
      nasabahId: nasabah.id,
      nomor: nasabah.nomor,
      pesan,
      status,
      deviceId,
      errorMessage,
    };
  }

  async sendDirectWithAntiBlock(logId, nomor, pesan, index) {
    try {
      const response = await whatsappService.sendMessageAuto(nomor, pesan);
      await pesanRepository.updateLogStatus(logId, {
        status: "sent",
        device_id: this.normalizeDeviceId(response.deviceId),
        error_message: null,
      });
      if ((index + 1) % env.whatsapp.blastBreakEvery === 0) {
        await sleep(env.whatsapp.blastBreakMs);
      }
      await sleep(this.randomDelay());
      return { status: "sent", deviceId: response.deviceId };
    } catch (error) {
      await pesanRepository.updateLogStatus(logId, {
        status: "failed",
        device_id: null,
        error_message: error.message,
      });
      if ((index + 1) % env.whatsapp.blastBreakEvery === 0) {
        await sleep(env.whatsapp.blastBreakMs);
      }
      await sleep(this.randomDelay());
      return { status: "failed", errorMessage: error.message };
    }
  }

  async createBlastCampaign(campaignData, templateId, nasabahIds = []) {
    const template = await this.getTemplateById(templateId);
    if (!template) throw new Error("Template tidak ditemukan");

    let nasabahList = [];
    if (Array.isArray(nasabahIds) && nasabahIds.length > 0) {
      const placeholders = nasabahIds.map(() => "?").join(",");
      const [rows] = await db.query(
        `SELECT * FROM nasabah WHERE id IN (${placeholders})`,
        nasabahIds
      );
      nasabahList = rows;
    } else {
      const [rows] = await db.query(
        "SELECT * FROM nasabah WHERE status = 'aktif' ORDER BY id DESC"
      );
      nasabahList = rows;
    }

    if (!nasabahList.length) throw new Error("Nasabah target tidak ditemukan");

    const filteredTargets = [];
    let dncSkippedCount = 0;

    for (const nasabah of nasabahList) {
      const blocked = await dncService.isBlocked(nasabah.nomor);
      if (blocked) {
        dncSkippedCount += 1;
        continue;
      }
      filteredTargets.push(nasabah);
    }

    nasabahList = filteredTargets;
    if (!nasabahList.length) {
      throw new Error("Semua nomor target ada di DNC, tidak ada pesan dikirim");
    }

    const sentToday = await this.getTodaySentCount();
    const remaining = Math.max(0, env.whatsapp.blastDailyLimit - sentToday);

    if (remaining <= 0) {
      throw new Error(
        `Batas blast harian tercapai (${env.whatsapp.blastDailyLimit}/hari). Coba lagi besok.`
      );
    }

    const targets = nasabahList.slice(0, remaining);
    const skippedCount = Math.max(0, nasabahList.length - targets.length);

    const columns = await this.getBlastCampaignColumns();
    const insertColumns = ["nama_campaign", "template_id"];
    const params = [campaignData.nama_campaign, template.id];

    if (columns.has("total_nasabah")) {
      insertColumns.push("total_nasabah");
      params.push(targets.length);
    } else if (columns.has("total_target")) {
      insertColumns.push("total_target");
      params.push(targets.length);
    }

    if (columns.has("status")) {
      insertColumns.push("status");
      params.push("running");
    }

    if (columns.has("created_by")) {
      insertColumns.push("created_by");
      params.push(campaignData.createdBy);
    } else if (columns.has("createdBy")) {
      insertColumns.push("createdBy");
      params.push(campaignData.createdBy);
    }

    const placeholders = insertColumns.map(() => "?").join(", ");
    const [campaignResult] = await db.query(
      `INSERT INTO blast_campaign (${insertColumns.join(", ")}) VALUES (${placeholders})`,
      params
    );

    let sentCount = 0;
    let failedCount = 0;
    let pendingCount = 0;

    for (let index = 0; index < targets.length; index += 1) {
      const nasabah = targets[index];
      const finalMessage = parseTemplate(template.isi, nasabah);

      const logResult = await pesanRepository.createLog({
        nasabah_id: nasabah.id,
        device_id: null,
        nomor: nasabah.nomor,
        pesan: finalMessage,
        status: "pending",
        error_message: null,
      });

      if (messageQueue.isMock) {
        const deliveryResult = await this.sendDirectWithAntiBlock(
          logResult.insertId,
          nasabah.nomor,
          finalMessage,
          index
        );
        if (deliveryResult.status === "sent") {
          sentCount += 1;
        } else {
          failedCount += 1;
        }
        continue;
      }

      try {
        await messageQueue.add("send-blast-message", {
          logId: logResult.insertId,
          nasabah_id: nasabah.id,
          nomor: nasabah.nomor,
          pesan: finalMessage,
        });
        pendingCount += 1;
      } catch (queueError) {
        const deliveryResult = await this.sendDirectWithAntiBlock(
          logResult.insertId,
          nasabah.nomor,
          finalMessage,
          index
        );
        if (deliveryResult.status === "sent") {
          sentCount += 1;
        } else {
          failedCount += 1;
        }
      }
    }

    return {
      campaignId: campaignResult.insertId,
      totalNasabah: targets.length,
      sentCount,
      failedCount,
      pendingCount,
      skippedCount,
      dncSkippedCount,
      template: template.nama_template,
      todayLimit: env.whatsapp.blastDailyLimit,
      sentToday,
      remainingAfterBlast: Math.max(0, remaining - targets.length),
    };
  }

  async retryLog(logId) {
    const log = await pesanRepository.getLogById(logId);
    if (!log) throw new Error("Log pengiriman tidak ditemukan");
    if (!log.nomor || !log.pesan) throw new Error("Data log tidak valid untuk retry");

    try {
      const response = await whatsappService.sendMessageAuto(log.nomor, log.pesan);
      await pesanRepository.updateLogStatus(logId, {
        status: "sent",
        device_id: this.normalizeDeviceId(response.deviceId),
        error_message: null,
      });

      return {
        status: "sent",
        deviceId: response.deviceId,
      };
    } catch (error) {
      await pesanRepository.updateLogStatus(logId, {
        status: "failed",
        device_id: null,
        error_message: error.message,
      });
      throw error;
    }
  }
}

module.exports = new PesanService();
