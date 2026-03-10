CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  email VARCHAR(100) UNIQUE,
  role ENUM('admin', 'staff') DEFAULT 'staff',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS nasabah (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nama VARCHAR(100) NOT NULL,
  nomor VARCHAR(20) UNIQUE NOT NULL,
  tagihan DECIMAL(15, 2),
  status ENUM('aktif', 'non-aktif', 'suspend') DEFAULT 'aktif',
  catatan TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS devices (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nama_device VARCHAR(100) NOT NULL,
  status ENUM('active', 'inactive', 'error') DEFAULT 'inactive',
  phone_number VARCHAR(20),
  session_data LONGTEXT,
  last_used TIMESTAMP NULL,
  pesan_sent_today INT DEFAULT 0,
  daily_limit INT DEFAULT 100,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS templates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nama_template VARCHAR(100) NOT NULL,
  isi TEXT NOT NULL,
  placeholder JSON NULL,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS pesan_log (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nasabah_id INT NULL,
  nomor VARCHAR(20) NOT NULL,
  pesan TEXT NOT NULL,
  status ENUM('pending', 'sent', 'failed', 'read') DEFAULT 'pending',
  device_id INT NULL,
  error_message TEXT NULL,
  waktu_kirim TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (nasabah_id) REFERENCES nasabah(id) ON DELETE CASCADE,
  FOREIGN KEY (device_id) REFERENCES devices(id)
);

CREATE TABLE IF NOT EXISTS janji_bayar (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nasabah_id INT NOT NULL,
  tanggal_janji DATE NULL,
  status ENUM('pending', 'confirmed', 'done', 'failed') DEFAULT 'pending',
  catatan TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (nasabah_id) REFERENCES nasabah(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS blast_campaign (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nama_campaign VARCHAR(100) NOT NULL,
  template_id INT NOT NULL,
  total_nasabah INT DEFAULT 0,
  sent_count INT DEFAULT 0,
  failed_count INT DEFAULT 0,
  status ENUM('draft', 'running', 'completed', 'cancelled') DEFAULT 'draft',
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (template_id) REFERENCES templates(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
);
