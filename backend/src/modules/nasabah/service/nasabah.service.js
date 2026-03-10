const pool = require("../../../config/db");

class NasabahService {
  // Schema introspection keeps delete flow compatible with legacy databases.
  async tableExists(connection, tableName) {
    const [rows] = await connection.query("SHOW TABLES LIKE ?", [tableName]);
    return rows.length > 0;
  }

  async columnExists(connection, tableName, columnName) {
    const [rows] = await connection.query(`SHOW COLUMNS FROM \`${tableName}\``);
    return rows.some((row) => row.Field === columnName);
  }

  async safeDeleteByColumn(connection, tableName, columnName, value) {
    const exists = await this.tableExists(connection, tableName);
    if (!exists) return;

    const hasColumn = await this.columnExists(connection, tableName, columnName);
    if (!hasColumn) return;

    await connection.query(
      `DELETE FROM \`${tableName}\` WHERE \`${columnName}\` = ?`,
      [value]
    );
  }

  async getAllNasabah(page = 1, limit = 10, search = "") {
    const safePage = Number(page) > 0 ? Number(page) : 1;
    const safeLimit = Number(limit) > 0 ? Number(limit) : 10;
    const offset = (safePage - 1) * safeLimit;

    const connection = await pool.getConnection();
    try {
      let query = "SELECT * FROM nasabah";
      let countQuery = "SELECT COUNT(*) as total FROM nasabah";
      const params = [];

      if (search) {
        const searchTerm = `%${search}%`;
        query += " WHERE nama LIKE ? OR nomor LIKE ?";
        countQuery += " WHERE nama LIKE ? OR nomor LIKE ?";
        params.push(searchTerm, searchTerm);
      }

      query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
      params.push(safeLimit, offset);

      const [nasabah] = await connection.query(query, params);
      const [countResult] = await connection.query(
        countQuery,
        search ? [params[0], params[1]] : []
      );

      const total = countResult[0]?.total || 0;
      return {
        data: nasabah,
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      };
    } finally {
      connection.release();
    }
  }

  async getNasabahById(id) {
    const connection = await pool.getConnection();
    try {
      const [nasabah] = await connection.query(
        "SELECT * FROM nasabah WHERE id = ?",
        [id]
      );

      if (nasabah.length === 0) {
        throw new Error("Nasabah tidak ditemukan");
      }

      return nasabah[0];
    } finally {
      connection.release();
    }
  }

  async createNasabah(data) {
    const { nama, nomor, tagihan, status, catatan } = data;
    const connection = await pool.getConnection();

    try {
      const [existing] = await connection.query(
        "SELECT id FROM nasabah WHERE nomor = ?",
        [nomor]
      );

      if (existing.length > 0) {
        throw new Error("Nomor WhatsApp sudah terdaftar");
      }

      const [result] = await connection.query(
        "INSERT INTO nasabah (nama, nomor, tagihan, status, catatan) VALUES (?, ?, ?, ?, ?)",
        [nama, nomor, tagihan || 0, status || "aktif", catatan || ""]
      );

      return {
        id: result.insertId,
        nama,
        nomor,
        tagihan,
        status,
        catatan,
      };
    } finally {
      connection.release();
    }
  }

  async updateNasabah(id, data) {
    const { nama, nomor, tagihan, status, catatan } = data;
    const connection = await pool.getConnection();

    try {
      const [current] = await connection.query(
        "SELECT id, nomor FROM nasabah WHERE id = ? LIMIT 1",
        [id]
      );
      if (!current.length) {
        throw new Error("Nasabah tidak ditemukan");
      }

      if (nomor !== current[0].nomor) {
        const [existing] = await connection.query(
          "SELECT id FROM nasabah WHERE nomor = ? AND id <> ? LIMIT 1",
          [nomor, id]
        );
        if (existing.length) {
          throw new Error("Nomor WhatsApp sudah terdaftar");
        }
      }

      await connection.query(
        "UPDATE nasabah SET nama = ?, nomor = ?, tagihan = ?, status = ?, catatan = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [nama, nomor, tagihan, status, catatan, id]
      );

      return await this.getNasabahById(id);
    } finally {
      connection.release();
    }
  }

  async deleteNasabah(id) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [exists] = await connection.query(
        "SELECT id FROM nasabah WHERE id = ? LIMIT 1",
        [id]
      );
      if (exists.length === 0) {
        throw new Error("Nasabah tidak ditemukan");
      }

      await this.safeDeleteByColumn(connection, "janji_bayar", "nasabah_id", id);
      await this.safeDeleteByColumn(connection, "replies", "nasabah_id", id);
      await this.safeDeleteByColumn(connection, "pesan_log", "nasabah_id", id);

      const [result] = await connection.query("DELETE FROM nasabah WHERE id = ?", [id]);

      if (result.affectedRows === 0) {
        throw new Error("Nasabah tidak ditemukan");
      }

      await connection.commit();
      return { message: "Nasabah berhasil dihapus" };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async importFromExcel(nasabahArray) {
    const connection = await pool.getConnection();
    let imported = 0;
    let failed = 0;
    const errors = [];

    try {
      for (let idx = 0; idx < nasabahArray.length; idx += 1) {
        const item = nasabahArray[idx];
        const rowNumber = idx + 2;

        try {
          const { nama, nomor, tagihan, status, catatan } = item;

          if (!nama || !nomor) {
            failed += 1;
            errors.push({ row: rowNumber, message: "Nama dan nomor harus diisi" });
            continue;
          }

          const [existing] = await connection.query(
            "SELECT id FROM nasabah WHERE nomor = ?",
            [nomor]
          );

          if (existing.length > 0) {
            failed += 1;
            errors.push({ row: rowNumber, message: "Nomor sudah ada" });
            continue;
          }

          await connection.query(
            "INSERT INTO nasabah (nama, nomor, tagihan, status, catatan) VALUES (?, ?, ?, ?, ?)",
            [nama, nomor, tagihan || 0, status || "aktif", catatan || ""]
          );

          imported += 1;
        } catch (error) {
          failed += 1;
          errors.push({ row: rowNumber, message: error.message });
        }
      }

      return {
        imported,
        failed,
        errors,
        message: `${imported} nasabah berhasil diimpor, ${failed} gagal`,
      };
    } finally {
      connection.release();
    }
  }

  async getNasabahByNomor(nomor) {
    const connection = await pool.getConnection();
    try {
      const [nasabah] = await connection.query(
        "SELECT * FROM nasabah WHERE nomor = ?",
        [nomor]
      );

      if (nasabah.length === 0) {
        return null;
      }

      return nasabah[0];
    } finally {
      connection.release();
    }
  }
}

module.exports = new NasabahService();
