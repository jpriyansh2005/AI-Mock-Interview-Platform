const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { getDashboardOverview } = require('../controllers/dashboardController');

const router = express.Router();

/**
 * Dashboard Routes
 * GET /api/dashboard/overview — Retrieves aggregated statistics, strength/weakness listings, and next steps.
 */
router.get('/overview', protect, getDashboardOverview);

module.exports = router;
