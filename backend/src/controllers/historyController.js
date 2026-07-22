const { pool } = require('../config/database');

const getAssetHistory = async (req, res) => {
  try {
    const { search, asset_type, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        a.id, a.asset_no, a.serial_number, a.asset_type, a.make, a.model, a.city,
        a.status, a.created_at as import_date,
        e.name as current_employee,
        COUNT(ah.id) as history_count
      FROM assets a
      LEFT JOIN employees e ON a.assigned_to = e.id
      LEFT JOIN asset_history ah ON a.id = ah.asset_id
      WHERE a.is_deleted = FALSE
    `;
    const params = [];

    if (search) {
      query += ' AND (a.serial_number LIKE ? OR a.make LIKE ? OR a.model LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (asset_type) {
      query += ' AND a.asset_type = ?';
      params.push(asset_type);
    }

    query += ' GROUP BY a.id ORDER BY a.created_at DESC';
    query += ` LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`;

    const [rows] = await pool.execute(query, params);

    // Count total
    let countQuery = 'SELECT COUNT(*) as total FROM assets a WHERE a.is_deleted = FALSE';
    const countParams = [];
    if (search) {
      countQuery += ' AND (a.serial_number LIKE ? OR a.make LIKE ? OR a.model LIKE ?)';
      const s = `%${search}%`;
      countParams.push(s, s, s);
    }
    if (asset_type) { countQuery += ' AND a.asset_type = ?'; countParams.push(asset_type); }
    const [[{ total }]] = await pool.execute(countQuery, countParams);

    res.json({ success: true, data: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAssetHistoryById = async (req, res) => {
  try {
    const { id } = req.params;

    const [assetRows] = await pool.execute(
      `SELECT a.*, e.name as current_employee, e.emp_code, e.department
       FROM assets a LEFT JOIN employees e ON a.assigned_to = e.id
       WHERE a.id = ? AND a.is_deleted = FALSE`, [id]
    );
    if (!assetRows.length) return res.status(404).json({ success: false, message: 'Asset not found' });

    const [history] = await pool.execute(
      `SELECT ah.*, 
        e1.name as from_emp_name, e1.emp_code as from_emp_code,
        e2.name as to_emp_name, e2.emp_code as to_emp_code,
        u.name as performed_by_name
       FROM asset_history ah
       LEFT JOIN employees e1 ON ah.from_employee_id = e1.id
       LEFT JOIN employees e2 ON ah.to_employee_id = e2.id
       LEFT JOIN users u ON ah.performed_by = u.id
       WHERE ah.asset_id = ?
       ORDER BY ah.performed_at ASC`, [id]
    );

    res.json({ success: true, asset: assetRows[0], history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAssetHistory, getAssetHistoryById };
