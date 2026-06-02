const express = require('express');
const router = express.Router();
const multer = require('multer');
const {
  createInterview,
  getActiveInterview,
  submitAnswer,
  updateStatus,
  getInterviewHistory,
  getInterviewById
} = require('../controllers/interviewController');
const { protect } = require('../middleware/authMiddleware');

// Configure memory storage for fast in-memory buffer processing
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

/**
 * Interview Routes
 *
 * POST /api/interviews/          — Initialize new session (creates queue)
 * GET  /api/interviews/active    — Fetch active/unfinished session
 * GET  /api/interviews/history   — Fetch completed interview sessions (paginated/filtered)
 * GET  /api/interviews/:id       — Fetch details for a specific interview session
 * POST /api/interviews/:id/answer — Record verbal response metrics & return next question
 * POST /api/interviews/:id/status — Toggle pause / completed status
 */

router.post('/', protect, createInterview);
router.get('/active', protect, getActiveInterview);
router.get('/history', protect, getInterviewHistory);
router.get('/:id', protect, getInterviewById);
router.post('/:id/answer', protect, upload.single('audio'), submitAnswer);
router.post('/:id/status', protect, updateStatus);

module.exports = router;
