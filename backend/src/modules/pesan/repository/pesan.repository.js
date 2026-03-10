const db = require("../../../config/db");

class PesanRepository {
  constructor() {
    this.columns = null;
    this.hasDevicesTable = null;
    this.deviceIdCache = new Set();
  }

  async getColumns() {
    if (this.columns) return this.columns;

    try {
      const [rows] = await db.query("SHOW COLUMNS FROM pesan_log");
      this.columns = new Set(rows.map((column) => column.Field));
    } catch (error) {
      this.columns = new Set();
    }

    return this.columns;
  }

  async resolveErrorColumn() {
    const columns = await this.getColumns();
    if (columns.has("error_message")) return "error_message";
    if (columns.has("error")) return "error";
    return null;
  }

  async hasNasabahIdColumn() {
    const columns = await this.getColumns();
    return columns.has("nasabah_id");
  }

  normalizeDeviceId(value) {
    const asNumber = Number(value);
    if (Number.isInteger(asNumber) && asNumber > 0) return asNumber;
    return null;
  }

  async tableExists(tableName) {
    if (tableName !== "devices") return false;
    if (typeof this.hasDevicesTable === "boolean") return this.hasDevicesTable;

    try {
      const [rows] = await db.query(
        `SELECT COUNT(*) AS total
         FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
        [tableName]
      );
      this.hasDevicesTable = Number(rows?.[0]?.total || 0) > 0;
    } catch (error) {
      this.hasDevicesTable = false;
    }

    return this.hasDevicesTable;
  }

  async resolveSafeDeviceId(deviceId) {
    const normalized = this.normalizeDeviceId(deviceId);
    if (!normalized) return null;
    if (this.deviceIdCache.has(normalized)) return normalized;

    const hasDevicesTable = await this.tableExists("devices");
    if (!hasDevicesTable) return null;

    try {
      const [rows] = await db.query("SELECT id FROM devices WHERE id = ? LIMIT 1", [
        normalized,
      ]);
      if (!rows.length) return null;
      this.deviceIdCache.add(normalized);
      return normalized;
    } catch (error) {
      return null;
    }
  }

  async createLog(data) {
    const { nasabah_id, device_id, nomor, pesan, status, error_message } = data;
    const errorColumn = await this.resolveErrorColumn();
    const hasNasabahId = await this.hasNasabahIdColumn();
    const safeDeviceId = await this.resolveSafeDeviceId(device_id);

    const insertColumns = [];
    const params = [];

    if (hasNasabahId) {
      insertColumns.push("nasabah_id");
      params.push(nasabah_id || null);
    }

    insertColumns.push("device_id", "nomor", "pesan", "status");
    params.push(safeDeviceId, nomor, pesan, status || "pending");

    if (errorColumn) {
      insertColumns.push(errorColumn);
      params.push(error_message || null);
    }

    const placeholders = insertColumns.map(() => "?").join(", ");
    const [result] = await db.query(
      `INSERT INTO pesan_log (${insertColumns.join(", ")}) VALUES (${placeholders})`,
      params
    );

    return result;
  }

  async updateLogStatus(id, data) {
    const { status, device_id, error_message } = data;
    const errorColumn = await this.resolveErrorColumn();
    const safeDeviceId = await this.resolveSafeDeviceId(device_id);

    let query = "UPDATE pesan_log SET status = ?, device_id = ?";
    const params = [status, safeDeviceId];

    if (errorColumn) {
      query += `, ${errorColumn} = ?`;
      params.push(error_message || null);
    }

    query += " WHERE id = ?";
    params.push(id);

    const [result] = await db.query(query, params);
    return result;
  }

  async getAllLogs() {
    const [rows] = await db.query("SELECT * FROM pesan_log ORDER BY id DESC");
    return rows;
  }

  async getLogById(id) {
    const [rows] = await db.query(
      "SELECT * FROM pesan_log WHERE id = ? LIMIT 1",
      [id]
    );
    return rows[0] || null;
  }
}

module.exports = new PesanRepository();
