const { pool } = require('../config/database');

// Generate a sequential ticket number like TKT-0001
const getNextTicketNo = async () => {
  const [[row]] = await pool.execute(
    `SELECT ticket_no FROM tokens ORDER BY id DESC LIMIT 1`
  );
  let next = 1;
  if (row && row.ticket_no) {
    const match = row.ticket_no.match(/TKT-(\d+)/);
    if (match) next = parseInt(match[1]) + 1;
  }
  return `TKT-${String(next).padStart(4, '0')}`;
};

// EMPLOYEE: Create a new concern ticket for one of their own assets
const createToken = async (req, res) => {
  try {
    const { asset_id, issue_type, description } = req.body;
    if (!asset_id || !description) {
      return res.status(400).json({ success: false, message: 'Asset and description are required' });
    }
    if (!req.user.employee_id) {
      return res.status(403).json({ success: false, message: 'Only employee accounts can raise concern tickets' });
    }

    // Verify the asset actually belongs to this employee
    const [assetRows] = await pool.execute(
      'SELECT * FROM assets WHERE id = ? AND assigned_to = ? AND is_deleted = FALSE',
      [asset_id, req.user.employee_id]
    );
    if (!assetRows.length) {
      return res.status(403).json({ success: false, message: 'This asset is not assigned to you' });
    }

    const imagePath = req.file ? `/uploads/concerns/${req.file.filename}` : null;   // ← add this

    const ticketNo = await getNextTicketNo();
    const [result] = await pool.execute(
      `INSERT INTO tokens (ticket_no, asset_id, raised_by, issue_type, description, image_path, status)
       VALUES (?, ?, ?, ?, ?, ?, 'Open')`,
      [ticketNo, asset_id, req.user.employee_id, issue_type || 'Other', description, imagePath]
    );

    res.status(201).json({ success: true, message: 'Concern ticket raised successfully', ticket_no: ticketNo, id: result.insertId });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// EMPLOYEE: View their own raised tickets
const getMyTokens = async (req, res) => {
  try {
    if (!req.user.employee_id) {
      return res.status(403).json({ success: false, message: 'Only employee accounts can view their tickets' });
    }
    const [rows] = await pool.execute(
      `SELECT t.*, a.make, a.model, a.asset_type, a.serial_number, a.asset_no
       FROM tokens t JOIN assets a ON t.asset_id = a.id
       WHERE t.raised_by = ?
       ORDER BY t.created_at DESC`,
      [req.user.employee_id]
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ADMIN: View all concern tickets, with filters
const getAllTokens = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = `
      SELECT t.*, a.make, a.model, a.asset_type, a.serial_number, a.asset_no, a.city,
        e.name as employee_name, e.emp_code, e.department, e.email as employee_email,
        u.name as resolved_by_name
      FROM tokens t
      JOIN assets a ON t.asset_id = a.id
      JOIN employees e ON t.raised_by = e.id
      LEFT JOIN users u ON t.resolved_by = u.id
      WHERE 1=1
    `;
    const params = [];
    if (status) { query += ' AND t.status = ?'; params.push(status); }
    if (search) {
      query += ' AND (t.ticket_no LIKE ? OR e.name LIKE ? OR a.serial_number LIKE ? OR a.asset_no LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }
    query += ' ORDER BY t.created_at DESC';

    const [rows] = await pool.execute(query, params);

    const [[counts]] = await pool.execute(`
      SELECT
        COUNT(*) as total,
        SUM(status='Open') as open_count,
        SUM(status='In Progress') as in_progress_count,
        SUM(status='Resolved') as resolved_count,
        SUM(status='Rejected') as rejected_count
      FROM tokens
    `);

    res.json({ success: true, data: rows, counts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ADMIN: Update ticket status (Open -> In Progress -> Resolved / Rejected)
const updateTokenStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, admin_remarks } = req.body;

    const updates = ['status = ?', 'admin_remarks = ?'];
    const values = [status, admin_remarks || null];

    if (status === 'Resolved' || status === 'Rejected') {
      updates.push('resolved_by = ?', 'resolved_at = NOW()');
      values.push(req.user.id);
    }

    values.push(id);
    await pool.execute(`UPDATE tokens SET ${updates.join(', ')} WHERE id = ?`, values);

    res.json({ success: true, message: 'Ticket updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// EMPLOYEE: Get only the assets assigned to the logged-in employee
const getMyAssets = async (req, res) => {
  try {
    if (!req.user.employee_id) {
      return res.status(403).json({ success: false, message: 'Only employee accounts can view their assets' });
    }
    const [rows] = await pool.execute(
      `SELECT * FROM assets WHERE assigned_to = ? AND is_deleted = FALSE ORDER BY created_at DESC`,
      [req.user.employee_id]
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { createToken, getMyTokens, getAllTokens, updateTokenStatus, getMyAssets };
