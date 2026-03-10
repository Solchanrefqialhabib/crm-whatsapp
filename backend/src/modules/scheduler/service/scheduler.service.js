const db = require("../../../config/db");
const pesanService = require("../../pesan/service/pesan.service");

class SchedulerService {
  constructor() {
    this.tableReady = false;
  }

  async ensureTable() {
    if (this.tableReady) return;

    await db.query(`
      CREATE TABLE IF NOT EXISTS scheduled_campaigns (
        id INT PRIMARY KEY AUTO_INCREMENT,
        nama_campaign VARCHAR(150) NOT NULL,
        template_id INT NOT NULL,
        nasabah_ids_json LONGTEXT NULL,
        scheduled_at DATETIME NOT NULL,
        status ENUM('pending', 'running', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
        created_by INT NULL,
        result_message TEXT NULL,
        processed_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX (status),
        INDEX (scheduled_at)
      )
    `);

    this.tableReady = true;
  }

  normalizeNasabahIds(ids) {
    if (!Array.isArray(ids)) return [];
    return ids
      .map((item) => Number(item))
      .filter((item, index, arr) => Number.isInteger(item) && item > 0 && arr.indexOf(item) === index);
  }

  async create(payload, userId) {
    await this.ensureTable();

    const templateId = Number(payload.template_id);
    if (!Number.isInteger(templateId) || templateId <= 0) {
      throw new Error("template_id tidak valid");
    }

    const scheduledAt = new Date(payload.scheduled_at);
    if (Number.isNaN(scheduledAt.getTime())) {
      throw new Error("scheduled_at tidak valid");
    }
    if (scheduledAt.getTime() < Date.now() - 60 * 1000) {
      throw new Error("Waktu schedule sudah lewat");
    }

    const nasabahIds = this.normalizeNasabahIds(payload.nasabah_ids);
    const namaCampaign = String(payload.nama_campaign || "").trim() || `Scheduled ${new Date().toLocaleString("id-ID")}`;

    const [result] = await db.query(
      `INSERT INTO scheduled_campaigns
       (nama_campaign, template_id, nasabah_ids_json, scheduled_at, created_by)
       VALUES (?, ?, ?, ?, ?)`,
      [
        namaCampaign,
        templateId,
        nasabahIds.length ? JSON.stringify(nasabahIds) : null,
        scheduledAt,
        userId || null,
      ]
    );

    return this.getById(result.insertId);
  }

  async getById(id) {
    await this.ensureTable();
    const [rows] = await db.query(
      "SELECT * FROM scheduled_campaigns WHERE id = ? LIMIT 1",
      [id]
    );
    if (!rows.length) throw new Error("Jadwal tidak ditemukan");
    return rows[0];
  }

  async getAll(status = "") {
    await this.ensureTable();

    if (!status) {
      const [rows] = await db.query(
        "SELECT * FROM scheduled_campaigns ORDER BY scheduled_at ASC, id DESC"
      );
      return rows;
    }

    const [rows] = await db.query(
      `SELECT * FROM scheduled_campaigns
       WHERE status = ?
       ORDER BY scheduled_at ASC, id DESC`,
      [status]
    );
    return rows;
  }

  async cancel(id) {
    await this.ensureTable();
    const [result] = await db.query(
      `UPDATE scheduled_campaigns
       SET status = 'cancelled', result_message = 'Dibatalkan user'
       WHERE id = ? AND status = 'pending'`,
      [id]
    );

    if (!result.affectedRows) {
      throw new Error("Jadwal tidak bisa dibatalkan");
    }

    return { message: "Jadwal berhasil dibatalkan" };
  }

  async fetchDueJobs(limit = 10) {
    await this.ensureTable();
    const [rows] = await db.query(
      `SELECT * FROM scheduled_campaigns
       WHERE status = 'pending' AND scheduled_at <= NOW()
       ORDER BY scheduled_at ASC
       LIMIT ?`,
      [limit]
    );
    return rows;
  }

  async lockJob(id) {
    await this.ensureTable();
    const [result] = await db.query(
      `UPDATE scheduled_campaigns
       SET status = 'running'
       WHERE id = ? AND status = 'pending'`,
      [id]
    );
    return result.affectedRows > 0;
  }

  async execute(job) {
    let resultMessage = "Scheduled blast selesai";

    try {
      const nasabahIds = job.nasabah_ids_json
        ? JSON.parse(job.nasabah_ids_json)
        : [];

      const blastResult = await pesanService.createBlastCampaign(
        {
          nama_campaign: job.nama_campaign,
          createdBy: job.created_by || null,
        },
        job.template_id,
        Array.isArray(nasabahIds) ? nasabahIds : []
      );

      resultMessage = `sent=${blastResult.sentCount}, failed=${blastResult.failedCount}, pending=${blastResult.pendingCount}, skipped=${blastResult.skippedCount}`;

      await db.query(
        `UPDATE scheduled_campaigns
         SET status = 'completed', processed_at = NOW(), result_message = ?
         WHERE id = ?`,
        [resultMessage, job.id]
      );
    } catch (error) {
      await db.query(
        `UPDATE scheduled_campaigns
         SET status = 'failed', processed_at = NOW(), result_message = ?
         WHERE id = ?`,
        [error.message, job.id]
      );
    }
  }
}

module.exports = new SchedulerService();

