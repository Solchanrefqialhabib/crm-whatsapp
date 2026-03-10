const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const env = require("../config/env");

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function buildFilename() {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const time = now.toTimeString().slice(0, 8).replace(/:/g, "-");
  return `backup-${date}_${time}.json`;
}

async function runBackup() {
  const outputArg = process.argv[2];
  const backupDir = path.resolve(__dirname, "../../backups");
  ensureDir(backupDir);

  const outputPath = outputArg
    ? path.resolve(process.cwd(), outputArg)
    : path.join(backupDir, buildFilename());

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    multipleStatements: true,
  });

  try {
    const [tableRows] = await connection.query("SHOW TABLES");
    const tableNames = tableRows.map((row) => Object.values(row)[0]);

    const payload = {
      metadata: {
        createdAt: new Date().toISOString(),
        database: env.db.database,
        tableCount: tableNames.length,
      },
      tables: {},
    };

    for (const tableName of tableNames) {
      const [rows] = await connection.query(`SELECT * FROM \`${tableName}\``);
      payload.tables[tableName] = rows;
    }

    fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2), "utf8");
    console.log(`Backup selesai: ${outputPath}`);
  } finally {
    await connection.end();
  }
}

runBackup().catch((error) => {
  console.error("Backup gagal:", error.message);
  process.exit(1);
});

