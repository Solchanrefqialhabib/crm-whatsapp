const db = require("../../../config/db");
const pesanService = require("../../pesan/service/pesan.service");

class JanjiBayarService {
  constructor() {
    this.followupTableReady = false;
  }

  async ensureFollowupTable() {
    if (this.followupTableReady) return;

    await db.query(`
      CREATE TABLE IF NOT EXISTS janji_followup_log (
        id INT PRIMARY KEY AUTO_INCREMENT,
        janji_bayar_id INT NOT NULL,
        followup_type ENUM('h_minus_1', 'h_zero', 'h_plus_1') NOT NULL,
        status ENUM('sent', 'failed') NOT NULL,
        attempts INT DEFAULT 1,
        error_message TEXT NULL,
        sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_followup (janji_bayar_id, followup_type),
        INDEX (status)
      )
    `);

    this.followupTableReady = true;
  }

  async getAll(page = 1, limit = 20, filters = {}) {
    const safePage = Number(page) > 0 ? Number(page) : 1;
    const safeLimit = Number(limit) > 0 ? Number(limit) : 20;
    const offset = (safePage - 1) * safeLimit;

    const where = [];
    const params = [];

    if (filters.status) {
      where.push("jb.status = ?");
      params.push(filters.status);
    }

    if (filters.nasabah_id) {
      where.push("jb.nasabah_id = ?");
      params.push(Number(filters.nasabah_id));
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await db.query(
      `SELECT jb.*, n.nama AS nasabah_nama, n.nomor AS nasabah_nomor
       FROM janji_bayar jb
       JOIN nasabah n ON n.id = jb.nasabah_id
       ${whereSql}
       ORDER BY jb.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, safeLimit, offset]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) AS total FROM janji_bayar jb ${whereSql}`,
      params
    );

    const total = Number(countRows[0]?.total || 0);
    return {
      data: rows,
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    };
  }

  async create(payload) {
    const { nasabah_id, tanggal_janji, status, catatan } = payload;

    const [nasabahRows] = await db.query(
      "SELECT id FROM nasabah WHERE id = ? LIMIT 1",
      [nasabah_id]
    );
    if (!nasabahRows.length) {
      throw new Error("Nasabah tidak ditemukan");
    }

    const [result] = await db.query(
      `INSERT INTO janji_bayar (nasabah_id, tanggal_janji, status, catatan)
       VALUES (?, ?, ?, ?)`,
      [nasabah_id, tanggal_janji || null, status || "pending", catatan || null]
    );

    return this.getById(result.insertId);
  }

  async getById(id) {
    const [rows] = await db.query(
      `SELECT jb.*, n.nama AS nasabah_nama, n.nomor AS nasabah_nomor
       FROM janji_bayar jb
       JOIN nasabah n ON n.id = jb.nasabah_id
       WHERE jb.id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) {
      throw new Error("Data janji bayar tidak ditemukan");
    }
    return rows[0];
  }

  async update(id, payload) {
    const current = await this.getById(id);

    const nasabahId = payload.nasabah_id || current.nasabah_id;
    if (nasabahId !== current.nasabah_id) {
      const [nasabahRows] = await db.query(
        "SELECT id FROM nasabah WHERE id = ? LIMIT 1",
        [nasabahId]
      );
      if (!nasabahRows.length) {
        throw new Error("Nasabah tidak ditemukan");
      }
    }

    await db.query(
      `UPDATE janji_bayar
       SET nasabah_id = ?, tanggal_janji = ?, status = ?, catatan = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        nasabahId,
        payload.tanggal_janji ?? current.tanggal_janji,
        payload.status || current.status,
        payload.catatan ?? current.catatan,
        id,
      ]
    );

    return this.getById(id);
  }

  async remove(id) {
    const [result] = await db.query("DELETE FROM janji_bayar WHERE id = ?", [id]);
    if (!result.affectedRows) {
      throw new Error("Data janji bayar tidak ditemukan");
    }
    return { message: "Janji bayar berhasil dihapus" };
  }

  async getFollowupLogs(page = 1, limit = 20, status = "") {
    await this.ensureFollowupTable();

    const safePage = Number(page) > 0 ? Number(page) : 1;
    const safeLimit = Number(limit) > 0 ? Number(limit) : 20;
    const offset = (safePage - 1) * safeLimit;

    const where = [];
    const params = [];

    if (status) {
      where.push("jfl.status = ?");
      params.push(status);
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await db.query(
      `SELECT
        jfl.*,
        jb.nasabah_id,
        jb.tanggal_janji,
        n.nama AS nasabah_nama,
        n.nomor AS nasabah_nomor
       FROM janji_followup_log jfl
       JOIN janji_bayar jb ON jb.id = jfl.janji_bayar_id
       JOIN nasabah n ON n.id = jb.nasabah_id
       ${whereSql}
       ORDER BY jfl.sent_at DESC, jfl.id DESC
       LIMIT ? OFFSET ?`,
      [...params, safeLimit, offset]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) AS total
       FROM janji_followup_log jfl
       ${whereSql}`,
      params
    );

    const total = Number(countRows[0]?.total || 0);
    return {
      data: rows,
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    };
  }

  buildFollowupMessage(type, item) {
    const amount = Number(item.tagihan || 0).toLocaleString("id-ID");
    const dueDate = item.tanggal_janji
      ? new Date(item.tanggal_janji).toLocaleDateString("id-ID")
      : "-";

    if (type === "h_minus_1") {
      return `Halo ${item.nama}, kami mengingatkan janji bayar Anda besok (${dueDate}) sebesar Rp${amount}. Mohon siapkan pembayaran tepat waktu.`;
    }

    if (type === "h_zero") {
      return `Halo ${item.nama}, hari ini (${dueDate}) adalah jadwal janji bayar Anda sebesar Rp${amount}. Mohon konfirmasi setelah melakukan pembayaran.`;
    }

    return `Halo ${item.nama}, kami follow up janji bayar Anda yang jatuh pada ${dueDate} sebesar Rp${amount}. Jika sudah bayar, mohon kirim bukti agar kami update status.`;
  }

  async retryFollowupLog(logId) {
    await this.ensureFollowupTable();

    const [rows] = await db.query(
      `SELECT
        jfl.id,
        jfl.janji_bayar_id,
        jfl.followup_type,
        jfl.attempts,
        jb.nasabah_id,
        jb.tanggal_janji,
        n.nama,
        n.nomor,
        n.tagihan
       FROM janji_followup_log jfl
       JOIN janji_bayar jb ON jb.id = jfl.janji_bayar_id
       JOIN nasabah n ON n.id = jb.nasabah_id
       WHERE jfl.id = ?
       LIMIT 1`,
      [logId]
    );

    if (!rows.length) {
      throw new Error("Log follow-up tidak ditemukan");
    }

    const log = rows[0];
    if (Number(log.attempts || 0) >= 3) {
      throw new Error("Batas retry follow-up sudah tercapai (maksimal 3x)");
    }

    const message = this.buildFollowupMessage(log.followup_type, log);

    try {
      await pesanService.sendManual(log.nasabah_id, null, message);
      await db.query(
        `UPDATE janji_followup_log
         SET status = 'sent',
             attempts = attempts + 1,
             error_message = NULL,
             sent_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [logId]
      );
      return { status: "sent" };
    } catch (error) {
      await db.query(
        `UPDATE janji_followup_log
         SET status = 'failed',
             attempts = attempts + 1,
             error_message = ?,
             sent_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [error.message, logId]
      );
      throw error;
    }
  }
}

module.exports = new JanjiBayarService();
