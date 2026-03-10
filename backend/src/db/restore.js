const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const env = require("../config/env");

function validateBackupPayload(payload) {
  if (!payload || typeof payload !== "object") return false;
  if (!payload.tables || typeof payload.tables !== "object") return false;
  return true;
}

async function runRestore() {
  const inputArg = process.argv[2];
  if (!inputArg) {
    throw new Error("Path file backup wajib diisi. Contoh: npm run db:restore -- ./backups/backup-file.json");
  }

  const inputPath = path.resolve(process.cwd(), inputArg);
  if (!fs.existsSync(inputPath)) {
    throw new Error(`File backup tidak ditemukan: ${inputPath}`);
  }

  const raw = fs.readFileSync(inputPath, "utf8");
  const payload = JSON.parse(raw);
  if (!validateBackupPayload(payload)) {
    throw new Error("Format file backup tidak valid");
  }

  const tableNames = Object.keys(payload.tables);
  if (!tableNames.length) {
    throw new Error("Tidak ada data tabel dalam backup");
  }

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    multipleStatements: true,
  });

  try {
    await connection.beginTransaction();
    await connection.query("SET FOREIGN_KEY_CHECKS=0");

    for (const tableName of tableNames) {
      const rows = Array.isArray(payload.tables[tableName])
        ? payload.tables[tableName]
        : [];
      await connection.query(`TRUNCATE TABLE \`${tableName}\``);

      if (!rows.length) continue;

      const columns = Object.keys(rows[0]);
      const placeholders = columns.map(() => "?").join(", ");
      const sql = `INSERT INTO \`${tableName}\` (${columns
        .map((col) => `\`${col}\``)
        .join(", ")}) VALUES (${placeholders})`;

      for (const row of rows) {
        const values = columns.map((col) => row[col]);
        await connection.query(sql, values);
      }
    }

    await connection.query("SET FOREIGN_KEY_CHECKS=1");
    await connection.commit();
    console.log(`Restore selesai dari file: ${inputPath}`);
  } catch (error) {
    await connection.query("SET FOREIGN_KEY_CHECKS=1");
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
}

runRestore().catch((error) => {
  console.error("Restore gagal:", error.message);
  process.exit(1);
});

