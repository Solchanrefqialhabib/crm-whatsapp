const mysql = require("mysql2/promise");
const env = require("./env");

const createDatabaseIfNotExists = async () => {
  try {
    const connection = await mysql.createConnection({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
    });

    await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${env.db.database}\``);
    await connection.end();
    console.log(`Database '${env.db.database}' ready`);
  } catch (error) {
    console.error("Error creating database:", error.message);
  }
};

const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  queueLimit: 0,
});

(async () => {
  await createDatabaseIfNotExists();

  try {
    const connection = await pool.getConnection();
    console.log("Database connected successfully");
    connection.release();
  } catch (err) {
    console.error("Database connection failed:", err.message);
  }
})();

module.exports = pool;
