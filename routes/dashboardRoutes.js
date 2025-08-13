const express = require('express');
const router = express.Router();
const { getAdminDashboardStats } = require('../controllers/dashboardController');

router.get('/admin-stats', getAdminDashboardStats);

module.exports = router;
