const pool = require("../../../config/db");

class TemplateService {
  async ensureUniqueName(connection, namaTemplate, excludeId = null) {
    const name = String(namaTemplate || "").trim().toLowerCase();
    if (!name) {
      throw new Error("Nama template wajib diisi");
    }

    const params = [name];
    let query =
      "SELECT id FROM templates WHERE LOWER(nama_template) = ? LIMIT 1";

    if (excludeId) {
      query =
        "SELECT id FROM templates WHERE LOWER(nama_template) = ? AND id <> ? LIMIT 1";
      params.push(Number(excludeId));
    }

    const [rows] = await connection.query(query, params);
    if (rows.length) {
      throw new Error("Nama template sudah digunakan, pilih nama lain");
    }
  }

  async getAllTemplates() {
    const connection = await pool.getConnection();
    try {
      const [templates] = await connection.query(
        "SELECT * FROM templates ORDER BY created_at DESC"
      );
      return templates;
    } finally {
      connection.release();
    }
  }

  async getTemplateById(id) {
    const connection = await pool.getConnection();
    try {
      const [templates] = await connection.query(
        "SELECT * FROM templates WHERE id = ?",
        [id]
      );

      if (templates.length === 0) {
        throw new Error("Template tidak ditemukan");
      }

      return templates[0];
    } finally {
      connection.release();
    }
  }

  async createTemplate(data, userId) {
    const { nama_template, isi } = data;
    const connection = await pool.getConnection();

    try {
      await this.ensureUniqueName(connection, nama_template);

      const [result] = await connection.query(
        "INSERT INTO templates (nama_template, isi, created_by) VALUES (?, ?, ?)",
        [nama_template, isi, userId]
      );

      return {
        id: result.insertId,
        nama_template,
        isi,
        created_by: userId,
      };
    } finally {
      connection.release();
    }
  }

  async updateTemplate(id, data) {
    const { nama_template, isi } = data;
    const connection = await pool.getConnection();

    try {
      await this.ensureUniqueName(connection, nama_template, id);

      await connection.query(
        "UPDATE templates SET nama_template = ?, isi = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [nama_template, isi, id]
      );

      return await this.getTemplateById(id);
    } finally {
      connection.release();
    }
  }

  async deleteTemplate(id) {
    const connection = await pool.getConnection();
    try {
      const [result] = await connection.query(
        "DELETE FROM templates WHERE id = ?",
        [id]
      );

      if (result.affectedRows === 0) {
        throw new Error("Template tidak ditemukan");
      }

      return { message: "Template berhasil dihapus" };
    } finally {
      connection.release();
    }
  }

  // Legacy wrappers kept to avoid breaking older imports.
  async getAll() {
    return this.getAllTemplates();
  }

  async getById(id) {
    return this.getTemplateById(id);
  }

  async create(payload, userId = 1) {
    if (!payload.nama_template || !payload.isi) {
      throw new Error("Nama template dan isi wajib diisi");
    }
    return this.createTemplate(payload, userId);
  }

  async update(id, payload) {
    if (!payload.nama_template || !payload.isi) {
      throw new Error("Nama template dan isi wajib diisi");
    }
    return this.updateTemplate(id, payload);
  }

  async delete(id) {
    return this.deleteTemplate(id);
  }
}

module.exports = new TemplateService();
