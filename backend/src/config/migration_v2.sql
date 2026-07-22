
USE assetnest;

-- Step 1: Add asset_no column right after id (will sit next to serial_number in UI)
ALTER TABLE assets ADD COLUMN asset_no VARCHAR(50) UNIQUE AFTER asset_tag;

-- Step 2: Clear old data to reimport fresh with asset numbers + emails
SET FOREIGN_KEY_CHECKS=0;
TRUNCATE TABLE asset_history;
TRUNCATE TABLE assets;
TRUNCATE TABLE employees;
SET FOREIGN_KEY_CHECKS=1;
