const { pool } = require('../config/database');
const nodemailer = require('nodemailer');

const sendAssetEmail = async (toEmail, employeeName, action, assetDetails) => {
  if (!toEmail || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) return;
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: false,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      tls: { rejectUnauthorized: false }
    });

    const isAssign = action === 'assigned';
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: toEmail,
      subject: isAssign
        ? `✅ Asset Assigned to You — ${assetDetails.make} ${assetDetails.model}`
        : `📥 Asset Return Request — ${assetDetails.make} ${assetDetails.model}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #1a1a2e; padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">Asset<span style="color: #e94560;">Nest</span></h1>
            <p style="color: rgba(255,255,255,0.6); margin: 5px 0 0;">SBSI IT Asset Management</p>
          </div>
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #1a1a2e;">Dear ${employeeName},</h2>
            <p style="color: #495057; font-size: 15px;">
              ${isAssign
                ? 'A new IT asset has been <strong>assigned to you</strong>. Please acknowledge receipt and take care of the device.'
                : 'Please <strong>return the following IT asset</strong> to the IT department at your earliest convenience.'}
            </p>
            <div style="background: white; border: 1px solid #dee2e6; border-radius: 8px; padding: 20px; margin: 20px 0;">
              <h3 style="color: #1a1a2e; margin-top: 0;">Asset Details</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr><td style="padding: 8px; background: #f8f9fa; font-weight: bold; width: 40%;">Type</td><td style="padding: 8px; border-bottom: 1px solid #dee2e6;">${assetDetails.asset_type || 'N/A'}</td></tr>
                <tr><td style="padding: 8px; background: #f8f9fa; font-weight: bold;">Make</td><td style="padding: 8px; border-bottom: 1px solid #dee2e6;">${assetDetails.make || 'N/A'}</td></tr>
                <tr><td style="padding: 8px; background: #f8f9fa; font-weight: bold;">Model</td><td style="padding: 8px; border-bottom: 1px solid #dee2e6;">${assetDetails.model || 'N/A'}</td></tr>
                <tr><td style="padding: 8px; background: #f8f9fa; font-weight: bold;">Serial No</td><td style="padding: 8px; border-bottom: 1px solid #dee2e6;">${assetDetails.serial_number || 'N/A'}</td></tr>
                <tr><td style="padding: 8px; background: #f8f9fa; font-weight: bold;">Location</td><td style="padding: 8px;">${assetDetails.city || 'N/A'}</td></tr>
              </table>
            </div>
            <div style="background: ${isAssign ? '#d4edda' : '#fff3cd'}; border: 1px solid ${isAssign ? '#c3e6cb' : '#ffc107'}; padding: 15px; border-radius: 8px;">
              <p style="margin: 0; color: ${isAssign ? '#155724' : '#856404'}; font-weight: bold;">
                ${isAssign
                  ? '✅ Please confirm receipt of this device to your IT department.'
                  : '⚠️ Please return this device to your IT department as soon as possible.'}
              </p>
            </div>
          </div>
          <div style="padding: 15px; text-align: center; color: #6c757d; font-size: 12px;">
            This is an automated notification from AssetNest — SBSI IT Asset Management
          </div>
        </div>
      `
    });
  } catch (e) {
    console.log('Email send failed:', e.message);
  }
};

const getAllAssets = async (req, res) => {
  try {
    const { type, status, city, department, search, page = 1, limit = 50 } = req.query;
    let query = `
      SELECT a.*, e.name as assigned_to_name, e.emp_code, e.department as emp_department, e.email as emp_email
      FROM assets a
      LEFT JOIN employees e ON a.assigned_to = e.id
      WHERE a.is_deleted = FALSE
    `;
    const params = [];
    if (type) { query += ' AND a.asset_type = ?'; params.push(type); }
    if (status) { query += ' AND a.status = ?'; params.push(status); }
    if (city) { query += ' AND a.city = ?'; params.push(city); }
    if (department) { query += ' AND a.department = ?'; params.push(department); }
    if (search) {
      query += ' AND (a.serial_number LIKE ? OR a.make LIKE ? OR a.model LIKE ? OR e.name LIKE ? OR a.asset_tag LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s, s);
    }
    query += ' ORDER BY a.created_at DESC';
    const offset = (page - 1) * limit;
    query += ` LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`;

    const [rows] = await pool.execute(query, params);

    let countQuery = 'SELECT COUNT(*) as total FROM assets a LEFT JOIN employees e ON a.assigned_to = e.id WHERE a.is_deleted = FALSE';
    const countParams = [];
    if (type) { countQuery += ' AND a.asset_type = ?'; countParams.push(type); }
    if (status) { countQuery += ' AND a.status = ?'; countParams.push(status); }
    if (city) { countQuery += ' AND a.city = ?'; countParams.push(city); }
    if (department) { countQuery += ' AND a.department = ?'; countParams.push(department); }
    if (search) {
      countQuery += ' AND (a.serial_number LIKE ? OR a.make LIKE ? OR a.model LIKE ? OR e.name LIKE ? OR a.asset_tag LIKE ?)';
      const s = `%${search}%`;
      countParams.push(s, s, s, s, s);
    }
    const [[{ total }]] = await pool.execute(countQuery, countParams);

    res.json({ success: true, data: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAssetById = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT a.*, e.name as assigned_to_name, e.emp_code, e.email as emp_email, e.department as emp_department, e.city as emp_city
       FROM assets a LEFT JOIN employees e ON a.assigned_to = e.id
       WHERE a.id = ? AND a.is_deleted = FALSE`, [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Asset not found' });

    const [history] = await pool.execute(
      `SELECT ah.*, u.name as performed_by_name, e1.name as from_emp, e2.name as to_emp
       FROM asset_history ah
       LEFT JOIN users u ON ah.performed_by = u.id
       LEFT JOIN employees e1 ON ah.from_employee_id = e1.id
       LEFT JOIN employees e2 ON ah.to_employee_id = e2.id
       WHERE ah.asset_id = ? ORDER BY ah.performed_at DESC`, [req.params.id]
    );
    res.json({ success: true, data: rows[0], history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createAsset = async (req, res) => {
  try {
    const {
      asset_tag, serial_number, asset_type, make, model, processor, ram, storage,
      os, screen_size, color, classification, status, city, department,
      location_details, purchase_date, warranty_expiry, amc_expiry, vendor, price, notes
    } = req.body;

    const [result] = await pool.execute(
      `INSERT INTO assets (asset_tag, serial_number, asset_type, make, model, processor, ram, storage,
       os, screen_size, color, classification, status, city, department, location_details,
       purchase_date, warranty_expiry, amc_expiry, vendor, price, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [asset_tag, serial_number, asset_type, make, model, processor, ram, storage,
       os, screen_size, color, classification || 'Internal Use Only', status || 'Spare',
       city, department, location_details, purchase_date || null, warranty_expiry || null,
       amc_expiry || null, vendor, price || null, notes]
    );

    await pool.execute(
      'INSERT INTO asset_history (asset_id, action, to_status, notes, performed_by) VALUES (?, ?, ?, ?, ?)',
      [result.insertId, 'Created', status || 'Spare', 'Asset added to system', req.user.id]
    );

    res.status(201).json({ success: true, message: 'Asset created', id: result.insertId });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const fields = req.body;
    const allowedFields = ['serial_number','asset_tag','make','model','processor','ram','storage',
      'os','screen_size','color','classification','status','city','department','location_details',
      'purchase_date','warranty_expiry','amc_expiry','vendor','price','notes'];

    const updates = [];
    const values = [];
    for (const key of allowedFields) {
      if (fields[key] !== undefined) { updates.push(`${key} = ?`); values.push(fields[key]); }
    }
    if (!updates.length) return res.status(400).json({ success: false, message: 'No fields to update' });

    values.push(id);
    await pool.execute(`UPDATE assets SET ${updates.join(', ')} WHERE id = ?`, values);

    await pool.execute(
      'INSERT INTO asset_history (asset_id, action, notes, performed_by) VALUES (?, ?, ?, ?)',
      [id, 'Updated', 'Asset details updated', req.user.id]
    );

    res.json({ success: true, message: 'Asset updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const assignAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const { employee_id, assigned_date, notes } = req.body;

    const [asset] = await pool.execute('SELECT * FROM assets WHERE id = ?', [id]);
    if (!asset.length) return res.status(404).json({ success: false, message: 'Asset not found' });

    const [empRows] = await pool.execute('SELECT * FROM employees WHERE id = ?', [employee_id]);
    const employee = empRows[0];

    const prevEmployee = asset[0].assigned_to;
    await pool.execute(
      'UPDATE assets SET assigned_to = ?, assigned_date = ?, status = "In Use" WHERE id = ?',
      [employee_id, assigned_date || new Date(), id]
    );

    await pool.execute(
      'INSERT INTO asset_history (asset_id, action, from_employee_id, to_employee_id, from_status, to_status, notes, performed_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, 'Assigned', prevEmployee, employee_id, asset[0].status, 'In Use', notes || 'Asset assigned', req.user.id]
    );

    // Send email to employee
    if (employee?.email) {
      await sendAssetEmail(employee.email, employee.name, 'assigned', asset[0]);
    }

    res.json({ success: true, message: 'Asset assigned successfully', email_sent: !!employee?.email });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const returnAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const [asset] = await pool.execute('SELECT * FROM assets WHERE id = ?', [id]);
    if (!asset.length) return res.status(404).json({ success: false, message: 'Asset not found' });

    const prevEmployee = asset[0].assigned_to;
    let employeeName = '';
    let employeeEmail = '';

    if (prevEmployee) {
      const [empRows] = await pool.execute('SELECT * FROM employees WHERE id = ?', [prevEmployee]);
      if (empRows.length) {
        employeeName = empRows[0].name;
        employeeEmail = empRows[0].email;
      }
    }

    await pool.execute('UPDATE assets SET assigned_to = NULL, assigned_date = NULL, status = "Spare" WHERE id = ?', [id]);

    await pool.execute(
      'INSERT INTO asset_history (asset_id, action, from_employee_id, from_status, to_status, notes, performed_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, 'Returned', prevEmployee, 'In Use', 'Spare', notes || 'Asset returned', req.user.id]
    );

    // Send email to employee about return
    if (employeeEmail) {
      await sendAssetEmail(employeeEmail, employeeName, 'return', asset[0]);
    }

    res.json({ success: true, message: 'Asset returned successfully', email_sent: !!employeeEmail });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteAsset = async (req, res) => {
  try {
    await pool.execute('UPDATE assets SET is_deleted = TRUE WHERE id = ?', [req.params.id]);
    await pool.execute(
      'INSERT INTO asset_history (asset_id, action, notes, performed_by) VALUES (?, ?, ?, ?)',
      [req.params.id, 'Disposed', 'Asset marked as disposed', req.user.id]
    );
    res.json({ success: true, message: 'Asset disposed' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    const [[totals]] = await pool.execute(`
      SELECT
        COUNT(*) as total,
        SUM(status = 'In Use') as in_use,
        SUM(status = 'Spare') as spare,
        SUM(status = 'Faulty') as faulty,
        SUM(status = 'Disposed') as disposed,
        SUM(asset_type = 'Laptop') as laptops,
        SUM(asset_type = 'iPad') as ipads,
        SUM(asset_type = 'Server') as servers,
        SUM(serial_number IS NULL OR serial_number = '') as missing_serial
      FROM assets WHERE is_deleted = FALSE
    `);

    const [cityStats] = await pool.execute(`
      SELECT city, COUNT(*) as count FROM assets
      WHERE is_deleted = FALSE AND city IS NOT NULL
      GROUP BY city ORDER BY count DESC
    `);

    const [expiringWarranty] = await pool.execute(`
      SELECT id, asset_tag, make, model, asset_type, city, warranty_expiry, assigned_to,
        DATEDIFF(warranty_expiry, CURDATE()) as days_left
      FROM assets
      WHERE is_deleted = FALSE AND warranty_expiry IS NOT NULL
        AND warranty_expiry BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 90 DAY)
      ORDER BY warranty_expiry ASC LIMIT 10
    `);

    const [recentActivity] = await pool.execute(`
      SELECT ah.*, a.make, a.model, a.asset_type, u.name as by_user
      FROM asset_history ah
      JOIN assets a ON ah.asset_id = a.id
      LEFT JOIN users u ON ah.performed_by = u.id
      ORDER BY ah.performed_at DESC LIMIT 10
    `);

    res.json({ success: true, data: { totals, cityStats, expiringWarranty, recentActivity } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAllAssets, getAssetById, createAsset, updateAsset, assignAsset, returnAsset, deleteAsset, getDashboardStats };
