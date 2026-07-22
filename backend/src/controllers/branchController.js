const { pool } = require('../config/database');

// Anyone logged in can view the branch list (needed for dropdowns)
const getAllBranches = async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM branches ORDER BY city_name ASC');
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin only: add a new branch/city
const createBranch = async (req, res) => {
  try {
    const { city_name } = req.body;
    if (!city_name || !city_name.trim()) {
      return res.status(400).json({ success: false, message: 'Branch/city name is required' });
    }
    const name = city_name.trim();

    const [existing] = await pool.execute('SELECT id FROM branches WHERE city_name = ?', [name]);
    if (existing.length) {
      return res.status(400).json({ success: false, message: 'This branch already exists' });
    }

    const [result] = await pool.execute('INSERT INTO branches (city_name) VALUES (?)', [name]);
    res.status(201).json({ success: true, message: 'Branch added successfully', id: result.insertId, city_name: name });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAllBranches, createBranch };