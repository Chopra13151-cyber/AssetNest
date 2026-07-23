-- ============================================
-- AssetNest - Complete Database Schema
-- Sharp Business Systems India (SBSI)
-- ============================================

CREATE DATABASE IF NOT EXISTS assetnest;

USE assetnest;

-- Users table (IT staff / admins)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'it_staff') DEFAULT 'it_staff',
  department VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Employees table (people assets are assigned to)
CREATE TABLE IF NOT EXISTS employees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  emp_code VARCHAR(50) UNIQUE,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100),
  department ENUM('IT','SAS','Logistics','Marketing','HR','Finance','Operations','Management','Other') DEFAULT 'Other',
  city VARCHAR(100),
  designation VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  join_date DATE,
  exit_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Assets table (all devices - laptops, iPads, servers, etc.)
CREATE TABLE IF NOT EXISTS assets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  asset_tag VARCHAR(100) UNIQUE,
  serial_number VARCHAR(150),
  asset_type ENUM('Laptop','Desktop','iPad','Server','Firewall','WAP','Switch','UPS','Pen Drive','Dongle','CCTV','Printer','Other') NOT NULL,
  make VARCHAR(100),
  model VARCHAR(100),
  processor VARCHAR(100),
  ram VARCHAR(50),
  storage VARCHAR(50),
  os VARCHAR(100),
  screen_size VARCHAR(50),
  color VARCHAR(50),
  classification ENUM('Top Secret','Confidential','Internal Use Only','Public') DEFAULT 'Internal Use Only',
  status ENUM('In Use','Spare','Faulty','Disposed','Lost') DEFAULT 'Spare',
  city VARCHAR(100),
  department VARCHAR(100),
  location_details VARCHAR(200),
  purchase_date DATE,
  warranty_expiry DATE,
  amc_expiry DATE,
  vendor VARCHAR(100),
  price DECIMAL(10,2),
  assigned_to INT,
  assigned_date DATE,
  notes TEXT,
  is_deleted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (assigned_to) REFERENCES employees(id) ON DELETE SET NULL
);

-- Asset history / audit log
CREATE TABLE IF NOT EXISTS asset_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  asset_id INT NOT NULL,
  action ENUM('Created','Assigned','Returned','Status Changed','Updated','Disposed','Lost') NOT NULL,
  from_employee_id INT,
  to_employee_id INT,
  from_status VARCHAR(50),
  to_status VARCHAR(50),
  notes TEXT,
  performed_by INT,
  performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
  FOREIGN KEY (from_employee_id) REFERENCES employees(id) ON DELETE SET NULL,
  FOREIGN KEY (to_employee_id) REFERENCES employees(id) ON DELETE SET NULL,
  FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Alerts table
CREATE TABLE IF NOT EXISTS alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alert_type ENUM('Warranty Expiry','AMC Expiry','Overdue Return','Missing Serial','Faulty Device','Low Spare Count') NOT NULL,
  asset_id INT,
  message TEXT NOT NULL,
  severity ENUM('low','medium','high','critical') DEFAULT 'medium',
  is_resolved BOOLEAN DEFAULT FALSE,
  resolved_by INT,
  resolved_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
  FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Import logs (track Excel imports)
CREATE TABLE IF NOT EXISTS import_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  filename VARCHAR(255),
  total_rows INT,
  success_rows INT,
  failed_rows INT,
  imported_by INT,
  imported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (imported_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- Default admin user (password: Admin@123)
-- ============================================
USE assetnest;
INSERT INTO users (name, email, password, role, department)
VALUES (
  'IT Admin',
  'admin@sbsi.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uHwIe86m2',
  'admin',
  'IT'
)
ON DUPLICATE KEY UPDATE
password = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uHwIe86m2';

SELECT id, name, email, password, role FROM users;


DELETE FROM users WHERE email = 'admin@sbsi.com';
INSERT INTO users (name, email, password, role, department) VALUES (
  'IT Admin',
  'admin@sbsi.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uHwIe86m2',
  'admin',
  'IT'
);
SELECT id, email, LENGTH(password) as pwd_length FROM users;


SELECT LENGTH(password) FROM users WHERE email = 'admin@sbsi.com';

USE assetnest;
INSERT INTO users (name, email, password, role, department) 
VALUES (
  'IT Admin',
  'admin@sbsi.com',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LkdEWOMTetzm',
  'admin',
  'IT'
);
SELECT id, email, LENGTH(password) as pwd_length FROM users;


INSERT INTO users (name, email, password, role, department) VALUES ('IT Admin', 'admin@sbsi.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LkdEWOMTetzm', 'admin', 'IT');
SELECT * FROM users;


DELETE FROM users;
INSERT INTO users (name, email, password, role, department) VALUES (
  'IT Admin',
  'admin@sbsi.com',
  '$2b$10$fmuggrrFfEW6LRYUPEUXceap24s8.mN0KNLESOND9AUCEqisTTcia',
  'admin',
  'IT'
);
SELECT id, email, LENGTH(password) as pwd_length FROM users;


USE assetnest;
UPDATE users SET password = '$2b$10$fmuggrrFfEW6LRYUPEUXceap24s8.mN0KNLESOND9AUCEqisTTcia' WHERE email = 'admin@sbsi.com';
SELECT id, email, LENGTH(password) FROM users;

USE assetnest;
SET FOREIGN_KEY_CHECKS=0;
TRUNCATE TABLE asset_history;
TRUNCATE TABLE assets;
TRUNCATE TABLE employees;
SET FOREIGN_KEY_CHECKS=1;


USE assetnest;
ALTER TABLE assets MODIFY COLUMN department VARCHAR(100);
ALTER TABLE employees MODIFY COLUMN department VARCHAR(100);

SET FOREIGN_KEY_CHECKS=0;
TRUNCATE TABLE asset_history;
TRUNCATE TABLE assets;
TRUNCATE TABLE employees;
SET FOREIGN_KEY_CHECKS=1;

CREATE TABLE IF NOT EXISTS branches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  city_name VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed it with every city currently scattered across your 4 frontend files
INSERT IGNORE INTO branches (city_name) VALUES
('Noida'),('Delhi'),('Mumbai'),('Chennai'),('Bengaluru'),('Hyderabad'),
('Kolkata'),('Pune'),('Ahmedabad'),('Jaipur'),('Lucknow'),('Chandigarh'),
('Surat'),('Gurgaon'),('Bhopal'),('Kochi'),('Patna'),('HO');

SELECT id, email, role FROM users;