const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");
const env = require("./src/config/env");

async function initializeDatabase() {
  let connection;

  try {
    // Connect without database first
    connection = await mysql.createConnection({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
    });

    // Create database if not exists
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${env.db.database}\``);
    console.log(`✓ Database '${env.db.database}' created/verified`);

    // Switch to the database
    await connection.query(`USE \`${env.db.database}\``);

    // Execute individual table creation statements
    const tables = [
      `CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(100) UNIQUE,
        role ENUM('admin', 'staff') DEFAULT 'staff',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE IF NOT EXISTS devices (
        id INT PRIMARY KEY AUTO_INCREMENT,
        nama_device VARCHAR(100) NOT NULL,
        session_data JSON,
        status ENUM('connected', 'disconnected', 'error') DEFAULT 'disconnected',
        last_connected TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE IF NOT EXISTS nasabah (
        id INT PRIMARY KEY AUTO_INCREMENT,
        nama VARCHAR(100) NOT NULL,
        nomor VARCHAR(20) UNIQUE NOT NULL,
        tagihan DECIMAL(15, 2),
        status ENUM('aktif', 'non-aktif', 'suspend') DEFAULT 'aktif',
        catatan TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX(nomor),
        INDEX(status)
      )`,

      `CREATE TABLE IF NOT EXISTS templates (
        id INT PRIMARY KEY AUTO_INCREMENT,
        nama_template VARCHAR(100) NOT NULL,
        isi TEXT NOT NULL,
        placeholder JSON,
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id),
        INDEX(created_by)
      )`,

      `CREATE TABLE IF NOT EXISTS pesan_log (
        id INT PRIMARY KEY AUTO_INCREMENT,
        nasabah_id INT NOT NULL,
        nomor VARCHAR(20) NOT NULL,
        pesan TEXT NOT NULL,
        status ENUM('pending', 'sent', 'failed', 'read') DEFAULT 'pending',
        device_id INT,
        sent_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (nasabah_id) REFERENCES nasabah(id),
        FOREIGN KEY (device_id) REFERENCES devices(id),
        INDEX(nasabah_id),
        INDEX(status),
        INDEX(sent_at)
      )`,

      `CREATE TABLE IF NOT EXISTS replies (
        id INT PRIMARY KEY AUTO_INCREMENT,
        pesan_log_id INT NOT NULL,
        reply_text TEXT NOT NULL,
        received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (pesan_log_id) REFERENCES pesan_log(id),
        INDEX(pesan_log_id)
      )`,

      `CREATE TABLE IF NOT EXISTS janji_bayar (
        id INT PRIMARY KEY AUTO_INCREMENT,
        nasabah_id INT NOT NULL,
        jumlah DECIMAL(15, 2) NOT NULL,
        tanggal_janji DATE NOT NULL,
        status ENUM('pending', 'lunas', 'gagal') DEFAULT 'pending',
        catatan TEXT,
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (nasabah_id) REFERENCES nasabah(id),
        FOREIGN KEY (created_by) REFERENCES users(id),
        INDEX(nasabah_id),
        INDEX(tanggal_janji),
        INDEX(status)
      )`,

      `CREATE TABLE IF NOT EXISTS blast_campaign (
        id INT PRIMARY KEY AUTO_INCREMENT,
        nama_campaign VARCHAR(100) NOT NULL,
        template_id INT NOT NULL,
        nasabah_filter JSON,
        status ENUM('draft', 'running', 'completed', 'paused') DEFAULT 'draft',
        total_sent INT DEFAULT 0,
        total_failed INT DEFAULT 0,
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (template_id) REFERENCES templates(id),
        FOREIGN KEY (created_by) REFERENCES users(id),
        INDEX(template_id),
        INDEX(status)
      )`,

      `INSERT IGNORE INTO users (username, password, email, role) VALUES ('admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@crm.com', 'admin')`
    ];

    for (const tableSQL of tables) {
      try {
        await connection.query(tableSQL);
        console.log(`✓ Created/verified table`);
      } catch (error) {
        console.error(`✗ Error creating table:`, error.message);
        throw error;
      }
    }

    console.log("✓ Database schema initialized successfully");

    // Verify tables were created
    const [tableList] = await connection.query("SHOW TABLES");
    console.log(`✓ Created ${tableList.length} tables:`, tableList.map(t => Object.values(t)[0]).join(", "));

  } catch (error) {
    console.error("✗ Database initialization failed:", error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

initializeDatabase();