const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  uploadResume,
  getActiveResume,
  getResumeHistory,
  deleteResume,
  uploadMiddleware
} = require('../controllers/resumeController');

const router = express.Router();

/**
 * Resume Routes
 *
 * POST   /api/resumes/upload  — Upload and parse a new resume (multipart/form-data, field: "resume")
 * GET    /api/resumes/active  — Get the current user's active resume metadata
 * GET    /api/resumes/        — Get all resumes for the user (history)
 * DELETE /api/resumes/        — Soft-delete the active resume
 */

router.post('/upload', protect, uploadMiddleware, uploadResume);
router.get('/active',  protect, getActiveResume);
router.get('/',        protect, getResumeHistory);
router.delete('/',     protect, deleteResume);

module.exports = router;
