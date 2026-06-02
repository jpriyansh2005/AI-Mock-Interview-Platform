const express = require('express');
const router = express.Router();
const { getReportByInterview, getAllUserReports, getReportById } = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');

/**
 * Report Routes
 * 
 * GET /api/reports/                     - Get all reports for logged-in user
 * GET /api/reports/interview/:interviewId - Get report details by Interview ID
 * GET /api/reports/:id                  - Get report details by Report ID
 */
router.get('/', protect, getAllUserReports);
router.get('/interview/:interviewId', protect, getReportByInterview);
router.get('/:id', protect, getReportById);

module.exports = router;
