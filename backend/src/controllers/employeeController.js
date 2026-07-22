const { pool } = require('../config/database');

const getAllEmployees = async (req, res) => {
  try {
    const { department, city, search, is_active } = req.query;
    let query = `SELECT e.*, COUNT(a.id) as asset_count 
                 FROM employees e 
                 LEFT JOIN assets a ON e.id = a.assigned_to AND a.is_deleted = FALSE 
                 WHERE 1=1`;
    const params = [];
    if (department) { query += ' AND e.department = ?'; params.push(department); }
    if (city) { query += ' AND e.city = ?'; params.push(city); }
    if (is_active !== undefined && is_active !== '') { 
      query += ' AND e.is_active = ?'; 
      params.push(is_active === 'true' ? 1 : 0); 
    }
    if (search) {
      query += ' AND (e.name LIKE ? OR e.emp_code LIKE ? OR e.email LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    query += ' GROUP BY e.id ORDER BY e.name ASC';
    const [rows] = await pool.execute(query, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getEmployeeById = async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM employees WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Employee not found' });
    const [assets] = await pool.execute(
      'SELECT * FROM assets WHERE assigned_to = ? AND is_deleted = FALSE', [req.params.id]
    );
    res.json({ success: true, data: rows[0], assets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createEmployee = async (req, res) => {
  try {
    const { emp_code, name, email, department, city, designation, join_date } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO employees (emp_code, name, email, department, city, designation, join_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [emp_code, name, email, department, city, designation, join_date || null]
    );
    res.status(201).json({ success: true, message: 'Employee created', id: result.insertId });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateEmployee = async (req, res) => {
  try {
    const { name, email, department, city, designation, is_active, exit_date } = req.body;
    await pool.execute(
      'UPDATE employees SET name=?, email=?, department=?, city=?, designation=?, is_active=?, exit_date=? WHERE id=?',
      [name, email, department, city, designation, is_active, exit_date || null, req.params.id]
    );
    res.json({ success: true, message: 'Employee updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAllEmployees, getEmployeeById, createEmployee, updateEmployee };