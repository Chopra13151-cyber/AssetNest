const xlsx = require('xlsx');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');

const importExcel = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

  const workbook = xlsx.read(req.file.buffer, { type: 'buffer', cellDates: true });
  const results = { total: 0, success: 0, failed: 0, errors: [] };

  const parseDate = (val) => {
    if (!val) return null;
    if (val instanceof Date) return val.toISOString().split('T')[0];
    if (typeof val === 'number') {
      try {
        const d = xlsx.SSF.parse_date_code(val);
        if (d) return `${d.y}-${String(d.m).padStart(2,'0')}-${String(d.d).padStart(2,'0')}`;
      } catch(e) {}
    }
    if (typeof val === 'string') {
      const v = val.trim();
      if (!v || v.toLowerCase().includes('out of warranty') || v === '-') return null;
      for (const [regex, fn] of [
        [/(\d{2})\/(\d{2})\/(\d{4})/, m => `${m[3]}-${m[2]}-${m[1]}`],
        [/(\d{2})-(\d{2})-(\d{4})/, m => `${m[3]}-${m[2]}-${m[1]}`],
        [/(\d{4})-(\d{2})-(\d{2})/, m => `${m[1]}-${m[2]}-${m[3]}`],
        [/(\d{2})\/(\d{2})\/(\d{2})/, m => `20${m[3]}-${m[2]}-${m[1]}`],
      ]) {
        const match = v.match(regex);
        if (match) return fn(match);
      }
    }
    return null;
  };

  const clean = (val) => {
    if (val === null || val === undefined) return null;
    const s = String(val).trim();
    return (s === '' || s === '-' || s === 'None' || s === 'N/A') ? null : s;
  };

  const cleanCity = (val) => {
    if (!val) return null;
    return String(val)
      .replace(/^HO\s*-\s*/i, '')
      .replace(/^BO\s*-\s*/i, '')
      .replace(/^HO$/i, 'Noida')
      .trim() || null;
  };

  const cleanEmail = (val) => {
    const e = clean(val);
    if (!e) return null;
    return /\S+@\S+\.\S+/.test(e) ? e.toLowerCase() : null;
  };

  const mapAssetType = (category) => {
    if (!category) return 'Other';
    const c = category.toUpperCase().trim();
    if (c === 'LAPTOP') return 'Laptop';
    if (c === 'IPAD') return 'iPad';
    if (c === 'DESKTOP') return 'Desktop';
    if (c === 'SERVER') return 'Server';
    if (c === 'FIREWALL') return 'Firewall';
    if (c === 'DONGLE') return 'Dongle';
    if (c === 'UPS DEVICE') return 'UPS';
    if (c === 'CCTV') return 'CCTV';
    return 'Other';
  };

  const assetNoPrefix = {
    'Laptop': 'SBS_Laptop', 'iPad': 'SBS_iPad', 'Desktop': 'SBS_Desktop',
    'Server': 'SBS_Server', 'Firewall': 'SBS_Firewall', 'Dongle': 'SBS_Dongle',
    'UPS': 'SBS_UPS', 'CCTV': 'SBS_CCTV', 'Other': 'SBS_Other',
  };

  // Get current max counter per type from existing data, so re-imports don't restart at 0001
  const counters = {};
  for (const type of Object.keys(assetNoPrefix)) {
    const [[row]] = await pool.execute(
      `SELECT asset_no FROM assets WHERE asset_type = ? AND asset_no IS NOT NULL ORDER BY id DESC LIMIT 1`,
      [type]
    );
    if (row && row.asset_no) {
      const match = row.asset_no.match(/_(\d+)$/);
      counters[type] = match ? parseInt(match[1]) : 0;
    } else {
      counters[type] = 0;
    }
  }

  const getNextAssetNo = (assetType) => {
    const prefix = assetNoPrefix[assetType] || 'SBS_Other';
    counters[assetType] = (counters[assetType] || 0) + 1;
    const num = String(counters[assetType]).padStart(4, '0');
    return `${prefix}_${num}`;
  };

  // DEFAULT_EMP_PASSWORD_HASH = bcrypt hash of "123456"
  const DEFAULT_EMP_PASSWORD_HASH = '$2b$10$dJ.QwdixNEXFSKfqy.QTrOQEknL9I3ciIqxv73agFjqRxPQuNVbwS';

  const empCache = {};
  const getOrCreateEmp = async (name, empCode, dept, city, email) => {
    if (!name || ['spare', 'store', '', 'null', '-', 'nil'].includes(name.toLowerCase())) return null;
    const key = (empCode || name).trim().toLowerCase();
    if (empCache[key]) return empCache[key];

    let existing = [];
    if (empCode) {
      [existing] = await pool.execute('SELECT id FROM employees WHERE emp_code = ?', [empCode]);
    }
    if (!existing.length) {
      [existing] = await pool.execute('SELECT id FROM employees WHERE LOWER(name) = ?', [name.trim().toLowerCase()]);
    }

    let employeeId;
    if (existing.length) {
      employeeId = existing[0].id;
      empCache[key] = employeeId;
      if (email) {
        await pool.execute('UPDATE employees SET email = ? WHERE id = ? AND (email IS NULL OR email = "")', [email, employeeId]);
      }
    } else {
      const [result] = await pool.execute(
        'INSERT INTO employees (name, emp_code, department, city, email, is_active) VALUES (?, ?, ?, ?, ?, TRUE)',
        [name.trim(), clean(empCode), clean(dept), cleanCity(city), email]
      );
      employeeId = result.insertId;
      empCache[key] = employeeId;
    }

    // Auto-create a login account for this employee if they have an email
    // and don't already have a user account.
    if (email) {
      const [userExists] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
      if (!userExists.length) {
        await pool.execute(
          'INSERT INTO users (name, email, password, role, employee_id, is_active) VALUES (?, ?, ?, "employee", ?, TRUE)',
          [name.trim(), email, DEFAULT_EMP_PASSWORD_HASH, employeeId]
        );
      } else {
        // link existing user account to this employee record if not linked
        await pool.execute('UPDATE users SET employee_id = ? WHERE email = ? AND employee_id IS NULL', [employeeId, email]);
      }
    }

    return employeeId;
  };

  try {
    const ws = workbook.Sheets['Assets'];
    if (!ws) throw new Error('Assets sheet not found');

    const rows = xlsx.utils.sheet_to_json(ws, { header: 1, defval: null });

    let headerRow = 4;
    for (let i = 0; i < Math.min(10, rows.length); i++) {
      if (rows[i] && rows[i][0] && String(rows[i][0]).toLowerCase().includes('s.r')) {
        headerRow = i;
        break;
      }
    }

    for (let i = headerRow + 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || !row[0] || typeof row[0] !== 'number') continue;

      results.total++;
      try {
        const serial = clean(row[1]);
        const userName = clean(row[2]);
        const dept = clean(row[3]);
        const location = clean(row[4]);
        const category = clean(row[5]);
        const make = clean(row[6]);
        const model = clean(row[7]);
        const empCode = clean(row[8]);
        const os = clean(row[9]);
        const usage = clean(row[10]);
        const warranty = parseDate(row[11]);
        const userEmail = cleanEmail(row[12]);
        const city = cleanCity(location);
        const assetType = mapAssetType(category);

        let status = 'Spare';
        if (usage) {
          const u = usage.toLowerCase();
          if (u.includes('in use') || u.includes('use')) status = 'In Use';
          else if (u.includes('spare')) status = 'Spare';
          else if (u.includes('faulty')) status = 'Faulty';
        }

        const empId = await getOrCreateEmp(
          status === 'In Use' ? userName : null,
          empCode, dept, city, userEmail
        );

        const assetNo = getNextAssetNo(assetType);

        await pool.execute(
          `INSERT INTO assets (asset_no, serial_number, asset_type, make, model, os, city, department, 
           status, warranty_expiry, assigned_to, classification, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Internal Use Only', ?)`,
          [assetNo, serial, assetType, make, model, os, city, dept, status, warranty, empId,
           category !== assetType ? category : null]
        );
        results.success++;
      } catch(e) {
        results.failed++;
        results.errors.push(`Row ${i + 1}: ${e.message}`);
      }
    }
  } catch(e) {
    results.errors.push('Assets sheet error: ' + e.message);
  }

  try {
    const emailSheet = workbook.Sheets['EmployeesEmails'];
    if (emailSheet) {
      const emailRows = xlsx.utils.sheet_to_json(emailSheet, { header: 1, defval: null });
      for (let i = 1; i < emailRows.length; i++) {
        const row = emailRows[i];
        if (!row[0] || !row[1]) continue;
        const fullName = String(row[0]).split(' - ')[0].trim();
        const email = String(row[1]).trim();
        await pool.execute(
          'UPDATE employees SET email = ? WHERE LOWER(name) = LOWER(?) AND (email IS NULL OR email = "")',
          [email, fullName]
        );
      }
    }
  } catch(e) {}

  await pool.execute(
    'INSERT INTO import_logs (filename, total_rows, success_rows, failed_rows, imported_by) VALUES (?, ?, ?, ?, ?)',
    [req.file.originalname, results.total, results.success, results.failed, req.user.id]
  );

  res.json({ success: true, message: 'Import complete', results });
};

const getAlerts = async (req, res) => {
  try {
    const [warranty30] = await pool.execute(`
      SELECT id, asset_no, asset_tag, make, model, asset_type, city, warranty_expiry,
        DATEDIFF(warranty_expiry, CURDATE()) as days_left
      FROM assets WHERE is_deleted=FALSE AND warranty_expiry IS NOT NULL
        AND warranty_expiry BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
      ORDER BY warranty_expiry ASC`);
    const [warranty90] = await pool.execute(`
      SELECT id, asset_no, asset_tag, make, model, asset_type, city, warranty_expiry,
        DATEDIFF(warranty_expiry, CURDATE()) as days_left
      FROM assets WHERE is_deleted=FALSE AND warranty_expiry IS NOT NULL
        AND warranty_expiry BETWEEN DATE_ADD(CURDATE(), INTERVAL 30 DAY) AND DATE_ADD(CURDATE(), INTERVAL 90 DAY)
      ORDER BY warranty_expiry ASC`);
    const [missingSerial] = await pool.execute(`
      SELECT id, asset_no, asset_tag, make, model, asset_type, city FROM assets
      WHERE is_deleted=FALSE AND (serial_number IS NULL OR serial_number='')`);
    const [overdueReturns] = await pool.execute(`
      SELECT a.id, a.asset_no, a.make, a.model, a.asset_type, e.name as employee_name, e.exit_date, a.city
      FROM assets a JOIN employees e ON a.assigned_to = e.id
      WHERE a.is_deleted=FALSE AND e.is_active=FALSE AND e.exit_date IS NOT NULL AND a.assigned_to IS NOT NULL`);
    const [faultyInUse] = await pool.execute(`
      SELECT id, asset_no, asset_tag, make, model, city FROM assets
      WHERE is_deleted=FALSE AND status='Faulty' AND assigned_to IS NOT NULL`);
    res.json({ success: true, data: { warranty30, warranty90, missingSerial, overdueReturns, faultyInUse } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const sendLeavingAlert = async (req, res) => {
  try {
    const { emp_name, emp_code, admin_email, leaving_date } = req.body;
    if (!emp_name || !admin_email || !leaving_date) {
      return res.status(400).json({ success: false, message: 'Name, admin email and leaving date required' });
    }

    const [assets] = await pool.execute(
      `SELECT a.* FROM assets a 
       JOIN employees e ON a.assigned_to = e.id 
       WHERE (LOWER(e.name) LIKE LOWER(?) OR e.emp_code = ?) AND a.is_deleted = FALSE`,
      [`%${emp_name}%`, emp_code || '']
    );

    const assetList = assets.length > 0
      ? assets.map(a => `- ${a.make} ${a.model} (${a.asset_type}) | Asset No: ${a.asset_no || 'N/A'} | Serial: ${a.serial_number || 'N/A'} | City: ${a.city || 'N/A'}`).join('\n')
      : 'No assets currently assigned';

    const leavingDateFormatted = new Date(leaving_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT),
      secure: false,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      tls: { rejectUnauthorized: false }
    });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: admin_email,
      subject: `⚠️ Asset Recovery Alert — ${emp_name} leaving on ${leavingDateFormatted}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1a1a2e; padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">Asset<span style="color: #e94560;">Nest</span></h1>
          </div>
          <div style="padding: 30px; background: #f8f9fa;">
            <div style="background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
              <h2 style="color: #856404; margin: 0 0 5px;">⚠️ Asset Recovery Required</h2>
            </div>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr><td style="padding: 8px; background: #f1f3f5; font-weight: bold; width: 40%;">Name</td><td style="padding: 8px; border-bottom: 1px solid #dee2e6;">${emp_name}</td></tr>
              <tr><td style="padding: 8px; background: #f1f3f5; font-weight: bold;">Leaving Date</td><td style="padding: 8px; border-bottom: 1px solid #dee2e6; color: #e94560; font-weight: bold;">${leavingDateFormatted}</td></tr>
              <tr><td style="padding: 8px; background: #f1f3f5; font-weight: bold;">Assets Assigned</td><td style="padding: 8px; color: ${assets.length > 0 ? '#dc3545' : '#28a745'}; font-weight: bold;">${assets.length} asset(s)</td></tr>
            </table>
            <div style="background: #fff; border: 1px solid #dee2e6; padding: 15px; border-radius: 8px; white-space: pre-line; font-family: monospace;">${assetList}</div>
          </div>
        </div>
      `
    });

    res.json({ success: true, message: `Alert sent to ${admin_email}`, assets_count: assets.length, assets });
  } catch (error) {
    console.error('Email error:', error);
    res.status(500).json({ success: false, message: 'Failed to send alert: ' + error.message });
  }
};

module.exports = { importExcel, getAlerts, sendLeavingAlert };
