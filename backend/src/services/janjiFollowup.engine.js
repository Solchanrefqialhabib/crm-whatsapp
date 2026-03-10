const db = require("../config/db");
const env = require("../config/env");
const pesanService = require("../modules/pesan/service/pesan.service");

class JanjiFollowupEngine {
  constructor() {
    this.timer = null;
    this.busy = false;
    this.tableReady = false;
  }

  async ensureTable() {
    if (this.tableReady) return;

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

    this.tableReady = true;
  }

  buildMessage(type, item) {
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

  resolveTypeFromDiff(diffDay) {
    if (diffDay === 1) return "h_minus_1";
    if (diffDay === 0) return "h_zero";
    if (diffDay === -1) return "h_plus_1";
    return null;
  }

  async shouldSend(janjiBayarId, followupType) {
    const [rows] = await db.query(
      `SELECT * FROM janji_followup_log
       WHERE janji_bayar_id = ? AND followup_type = ?
       LIMIT 1`,
      [janjiBayarId, followupType]
    );

    if (!rows.length) return { allowed: true, attempts: 0 };
    if (rows[0].status === "sent") return { allowed: false, attempts: rows[0].attempts };
    if (Number(rows[0].attempts || 0) >= 3) return { allowed: false, attempts: rows[0].attempts };
    return { allowed: true, attempts: Number(rows[0].attempts || 0) };
  }

  async upsertFollowupLog(janjiBayarId, type, status, errorMessage = null) {
    await db.query(
      `INSERT INTO janji_followup_log (janji_bayar_id, followup_type, status, attempts, error_message)
       VALUES (?, ?, ?, 1, ?)
       ON DUPLICATE KEY UPDATE
         status = VALUES(status),
         attempts = attempts + 1,
         error_message = VALUES(error_message),
         sent_at = CURRENT_TIMESTAMP`,
      [janjiBayarId, type, status, errorMessage]
    );
  }

  async runOnce() {
    if (!env.janjiFollowup.enabled) return;
    if (this.busy) return;
    this.busy = true;

    try {
      await this.ensureTable();

      const [rows] = await db.query(
        `SELECT
          jb.id AS janji_bayar_id,
          jb.nasabah_id,
          jb.tanggal_janji,
          jb.status AS janji_status,
          n.nama,
          n.nomor,
          n.tagihan,
          DATEDIFF(jb.tanggal_janji, CURDATE()) AS diff_day
         FROM janji_bayar jb
         JOIN nasabah n ON n.id = jb.nasabah_id
         WHERE jb.status IN ('pending', 'confirmed')
           AND jb.tanggal_janji IS NOT NULL`
      );

      for (const item of rows) {
        const followupType = this.resolveTypeFromDiff(Number(item.diff_day));
        if (!followupType) continue;

        const rule = await this.shouldSend(item.janji_bayar_id, followupType);
        if (!rule.allowed) continue;

        const message = this.buildMessage(followupType, item);

        try {
          await pesanService.sendManual(item.nasabah_id, null, message);
          await this.upsertFollowupLog(item.janji_bayar_id, followupType, "sent");
        } catch (error) {
          await this.upsertFollowupLog(
            item.janji_bayar_id,
            followupType,
            "failed",
            error.message
          );
        }
      }
    } catch (error) {
      console.error("Janji follow-up engine error:", error.message);
    } finally {
      this.busy = false;
    }
  }

  start() {
    if (this.timer) return;
    this.runOnce();
    this.timer = setInterval(() => {
      this.runOnce();
    }, env.janjiFollowup.pollMs);
    console.log(`Janji follow-up engine started (${env.janjiFollowup.pollMs} ms)`);
  }

  stop() {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
  }
}

module.exports = new JanjiFollowupEngine();

