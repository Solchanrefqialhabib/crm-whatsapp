const db = require("../../../config/db");

class DncService {
  constructor() {
    this.tableReady = false;
  }

  normalizeNumber(number) {
    const digits = String(number || "").replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("0")) return `62${digits.slice(1)}`;
    return digits;
  }

  async ensureTable() {
    if (this.tableReady) return;

    await db.query(`
      CREATE TABLE IF NOT EXISTS dnc_list (
        id INT PRIMARY KEY AUTO_INCREMENT,
        nomor VARCHAR(20) NOT NULL UNIQUE,
        reason VARCHAR(255) NULL,
        created_by INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX (nomor)
      )
    `);

    this.tableReady = true;
  }

  async getAll(search = "") {
    await this.ensureTable();

    const keyword = String(search || "").trim();
    if (!keyword) {
      const [rows] = await db.query(
        "SELECT * FROM dnc_list ORDER BY created_at DESC, id DESC"
      );
      return rows;
    }

    const [rows] = await db.query(
      `SELECT * FROM dnc_list
       WHERE nomor LIKE ? OR reason LIKE ?
       ORDER BY created_at DESC, id DESC`,
      [`%${keyword}%`, `%${keyword}%`]
    );
    return rows;
  }

  async add({ nomor, reason = "", createdBy = null }) {
    await this.ensureTable();
    const normalized = this.normalizeNumber(nomor);
    if (!normalized) throw new Error("Nomor DNC tidak valid");

    await db.query(
      `INSERT INTO dnc_list (nomor, reason, created_by)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         reason = VALUES(reason),
         created_by = VALUES(created_by)`,
      [normalized, reason || null, createdBy]
    );

    const [rows] = await db.query(
      "SELECT * FROM dnc_list WHERE nomor = ? LIMIT 1",
      [normalized]
    );
    return rows[0];
  }

  async remove(id) {
    await this.ensureTable();
    const [result] = await db.query("DELETE FROM dnc_list WHERE id = ?", [id]);
    if (!result.affectedRows) {
      throw new Error("Data DNC tidak ditemukan");
    }
    return { message: "Nomor berhasil dihapus dari DNC" };
  }

  async isBlocked(number) {
    await this.ensureTable();
    const normalized = this.normalizeNumber(number);
    if (!normalized) return false;

    const [rows] = await db.query(
      "SELECT id, nomor, reason FROM dnc_list WHERE nomor = ? LIMIT 1",
      [normalized]
    );
    return rows[0] || null;
  }
}

module.exports = new DncService();

