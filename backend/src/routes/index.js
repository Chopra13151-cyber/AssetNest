const path = require('path');
const express = require('express');
const multer = require('multer');
const { protect, adminOnly, employeeOnly } = require('../middleware/auth');
const { login, getMe, createUser, getAllUsers, toggleUser } = require('../controllers/authController');
const { getAllAssets, getAssetById, createAsset, updateAsset, assignAsset, returnAsset, deleteAsset, getDashboardStats } = require('../controllers/assetController');
const { getAllEmployees, getEmployeeById, createEmployee, updateEmployee } = require('../controllers/employeeController');
const { importExcel, getAlerts, sendLeavingAlert } = require('../controllers/importController');
const { askAI } = require('../controllers/aiController');
const { getAssetHistory } = require('../controllers/historyController');
const { createToken, getMyTokens, getAllTokens, updateTokenStatus, getMyAssets } = require('../controllers/tokenController');
const { getAllBranches, createBranch } = require('../controllers/branchController');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// ← NEW: separate multer instance for concern-ticket images (saved to disk, not memory)
const uploadImage = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads/concerns')),
    filename: (req, file, cb) => cb(null, `concern_${Date.now()}${path.extname(file.originalname)}`)
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB cap
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Only image files are allowed'));
    cb(null, true);
  }
});

// Auth
router.post('/auth/login', login);
router.get('/auth/me', protect, getMe);
router.post('/auth/users', protect, adminOnly, createUser);
router.get('/auth/users', protect, adminOnly, getAllUsers);
router.patch('/auth/users/:id/toggle', protect, adminOnly, toggleUser);

// Dashboard
router.get('/dashboard/stats', protect, getDashboardStats);

// Assets
router.get('/assets', protect, getAllAssets);
router.get('/assets/:id', protect, getAssetById);
router.post('/assets', protect, createAsset);
router.put('/assets/:id', protect, updateAsset);
router.post('/assets/:id/assign', protect, assignAsset);
router.post('/assets/:id/return', protect, returnAsset);
router.delete('/assets/:id', protect, adminOnly, deleteAsset);

// Asset History
router.get('/history', protect, getAssetHistory);

// Employees
router.get('/employees', protect, getAllEmployees);
router.get('/employees/:id', protect, getEmployeeById);
router.post('/employees', protect, createEmployee);
router.put('/employees/:id', protect, updateEmployee);

// Alerts
router.get('/alerts', protect, getAlerts);
router.post('/alerts/leaving', protect, sendLeavingAlert);

// Import
router.post('/import/excel', protect, adminOnly, upload.single('file'), importExcel);

// AI
router.post('/ai/ask', protect, askAI);

// ===== Employee self-service =====
router.get('/my-assets', protect, employeeOnly, getMyAssets);
router.post('/tokens', protect, employeeOnly, uploadImage.single('image'), createToken);   // ← updated line
router.get('/my-tokens', protect, employeeOnly, getMyTokens);

// ===== Admin: Concern Ticket management =====
router.get('/tokens', protect, getAllTokens);
router.patch('/tokens/:id', protect, updateTokenStatus);

// Branches
router.get('/branches', protect, getAllBranches);
router.post('/branches', protect, adminOnly, createBranch);

module.exports = router;