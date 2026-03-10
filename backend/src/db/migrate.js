const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const env = require("../config/env");

async function ensureDatabase() {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${env.db.database}\``);
  await connection.end();
}

async function runMigrations() {
  await ensureDatabase();

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    multipleStatements: true,
  });

  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS migration_history (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) UNIQUE NOT NULL,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const migrationsDir = path.join(__dirname, "../../database/migrations");
    const files = fs
      .readdirSync(migrationsDir)
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      const [existing] = await connection.query(
        "SELECT id FROM migration_history WHERE name = ? LIMIT 1",
        [file]
      );
      if (existing.length > 0) {
        console.log(`- skip ${file}`);
        continue;
      }

      const fullPath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(fullPath, "utf8");

      console.log(`+ run ${file}`);
      await connection.query(sql);
      await connection.query(
        "INSERT INTO migration_history (name) VALUES (?)",
        [file]
      );
    }

    console.log("migrations completed");
  } finally {
    await connection.end();
  }
}

runMigrations().catch((error) => {
  console.error("Migration failed:", error.message);
  process.exit(1);
});
