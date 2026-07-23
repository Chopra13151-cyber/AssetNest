
USE assetnest;

-- Step 1: Add 'employee' role to users table
ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'it_staff', 'employee') DEFAULT 'employee';

-- Step 2: Link users table to employees table, so an employee login
ALTER TABLE users ADD COLUMN employee_id INT NULL AFTER department;
ALTER TABLE users ADD CONSTRAINT fk_users_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;

-- Step 3: Create the Concern Tickets table
CREATE TABLE IF NOT EXISTS tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ticket_no VARCHAR(30) UNIQUE,
  asset_id INT NOT NULL,
  raised_by INT NOT NULL,
  issue_type ENUM('Damaged','Not Working','Lost','Battery Issue','Screen Issue','Other') DEFAULT 'Other',
  description TEXT,
  status ENUM('Open','In Progress','Resolved','Rejected') DEFAULT 'Open',
  admin_remarks TEXT,
  resolved_by INT NULL,
  resolved_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
  FOREIGN KEY (raised_by) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Step 4: Auto-generate a login account for every existing employee
-- who has an email and doesn't already have a user account.
-- Default password for ALL employees: 123456
-- (bcrypt hash of "123456" below)
INSERT IGNORE INTO users (name, email, password, role, employee_id, is_active)
SELECT e.name, e.email, '$2b$10$dJ.QwdixNEXFSKfqy.QTrOQEknL9I3ciIqxv73agFjqRxPQuNVbwS', 'employee', e.id, TRUE
FROM employees e
WHERE e.email IS NOT NULL
  AND e.email != ''
  AND NOT EXISTS (SELECT 1 FROM users u WHERE u.email = e.email);

ALTER TABLE tokens ADD COLUMN image_path VARCHAR(255) NULL AFTER description;
SELECT id, ticket_no, image_path FROM tokens ORDER BY id DESC LIMIT 1;

-- Done! Every employee with an email can now log in with:
-- Email: their email from the Excel sheet
-- Password: 123456

SHOW TABLES;

SELECT id, email, role FROM users;
