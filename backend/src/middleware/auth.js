const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) return res.status(401).json({ success: false, message: 'Not authorized' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await pool.execute(
      'SELECT id, name, email, role, department, employee_id FROM users WHERE id = ? AND is_active = TRUE',
      [decoded.id]
    );
    if (!rows.length) return res.status(401).json({ success: false, message: 'User not found' });

    req.user = rows[0];
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Token invalid' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  next();
};

const adminOrStaff = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'it_staff') {
    return res.status(403).json({ success: false, message: 'IT staff access required' });
  }
  next();
};

const employeeOnly = (req, res, next) => {
  if (req.user.role !== 'employee') {
    return res.status(403).json({ success: false, message: 'Employee access only' });
  }
  next();
};

module.exports = { protect, adminOnly, adminOrStaff, employeeOnly };
