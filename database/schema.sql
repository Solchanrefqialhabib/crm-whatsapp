-- Database CRM WhatsApp Collection System
CREATE DATABASE IF NOT EXISTS crm_whatsapp;
USE crm_whatsapp;

-- Users table
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  email VARCHAR(100) UNIQUE,
  role ENUM('admin', 'staff') DEFAULT 'staff',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Nasabah table
CREATE TABLE nasabah (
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
);

-- Templates table
CREATE TABLE templates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nama_template VARCHAR(100) NOT NULL,
  isi TEXT NOT NULL,
  placeholder JSON,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX(created_by)
);

-- Pesan Log table
CREATE TABLE pesan_log (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nasabah_id INT NOT NULL,
  nomor VARCHAR(20) NOT NULL,
  pesan TEXT NOT NULL,
  status ENUM('pending', 'sent', 'failed', 'read') DEFAULT 'pending',
  device_id INT,
  error_message TEXT,
  waktu_kirim TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (nasabah_id) REFERENCES nasabah(id) ON DELETE CASCADE,
  FOREIGN KEY (device_id) REFERENCES devices(id),
  INDEX(status),
  INDEX(nasabah_id),
  INDEX(created_at)
);

-- Replies table
CREATE TABLE replies (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nasabah_id INT,
  nomor VARCHAR(20) NOT NULL,
  pesan TEXT NOT NULL,
  kategori ENUM('janji_bayar', 'sudah_bayar', 'tidak_bisa_bayar', 'minta_keringanan', 'unknown') DEFAULT 'unknown',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (nasabah_id) REFERENCES nasabah(id) ON DELETE SET NULL,
  INDEX(nomor),
  INDEX(kategori),
  INDEX(created_at)
);

-- Janji Bayar table
CREATE TABLE janji_bayar (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nasabah_id INT NOT NULL,
  tanggal_janji DATE,
  status ENUM('pending', 'confirmed', 'done', 'failed') DEFAULT 'pending',
  catatan TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (nasabah_id) REFERENCES nasabah(id) ON DELETE CASCADE,
  INDEX(status),
  INDEX(nasabah_id),
  INDEX(tanggal_janji)
);

-- Devices table
CREATE TABLE devices (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nama_device VARCHAR(100) NOT NULL,
  status ENUM('active', 'inactive', 'error') DEFAULT 'inactive',
  phone_number VARCHAR(20),
  session_data LONGTEXT,
  last_used TIMESTAMP,
  pesan_sent_today INT DEFAULT 0,
  daily_limit INT DEFAULT 100,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX(status),
  INDEX(created_at)
);

-- Blast Campaign table
CREATE TABLE blast_campaign (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nama_campaign VARCHAR(100) NOT NULL,
  template_id INT NOT NULL,
  total_nasabah INT DEFAULT 0,
  sent_count INT DEFAULT 0,
  failed_count INT DEFAULT 0,
  status ENUM('draft', 'running', 'completed', 'cancelled') DEFAULT 'draft',
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (template_id) REFERENCES templates(id),
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX(status),
  INDEX(created_at)
);

-- Insert default users
INSERT INTO users (username, password, role) VALUES 
('admin', '$2b$10$YourHashedPasswordHere', 'admin'),
('staff1', '$2b$10$YourHashedPasswordHere', 'staff');

-- Create indexes for performance
CREATE INDEX idx_nasabah_nomor ON nasabah(nomor);
CREATE INDEX idx_pesan_log_status ON pesan_log(status);
CREATE INDEX idx_pesan_log_created ON pesan_log(created_at);
CREATE INDEX idx_replies_created ON replies(created_at);
CREATE INDEX idx_devices_status ON devices(status);
