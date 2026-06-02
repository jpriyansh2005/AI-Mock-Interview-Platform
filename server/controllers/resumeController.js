const multer = require('multer');
const Resume = require('../models/Resume');
const { processResume } = require('../services/resumeParser');
const { saveFile, deleteFile } = require('../services/storageService');
const { successResponse, errorResponse } = require('../utils/responseHelper');

// ── Multer: Memory storage (we handle file ourselves) ──
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and DOCX files are allowed.'), false);
    }
  }
});

// Export multer middleware for use in routes
const uploadMiddleware = upload.single('resume');

// ─────────────────────────────────────────────────────────────
// @desc    Upload and parse a new resume
// @route   POST /api/resumes/upload
// @access  Private
// ─────────────────────────────────────────────────────────────
const uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return errorResponse(res, 400, 'Resume file is required. Please upload a PDF or DOCX file.');
    }

    const { buffer, originalname, mimetype, size } = req.file;
    const fileExtension = originalname.split('.').pop().toLowerCase();

    // Validate extension matches mimetype
    const isValidPdf  = mimetype === 'application/pdf' && fileExtension === 'pdf';
    const isValidDocx = mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' && fileExtension === 'docx';
    if (!isValidPdf && !isValidDocx) {
      return errorResponse(res, 400, 'File type mismatch. Please upload a valid PDF or DOCX file.');
    }

    // 1. Create a pending resume document immediately (provides fast initial response)
    // Deactivate all previous resumes for this user
    await Resume.updateMany(
      { userId: req.user.id, isActive: true },
      { $set: { isActive: false } }
    );

    // 2. Save file to storage (base64 in dev, CDN URL in prod)
    const { fileUrl, fileData } = await saveFile(buffer, originalname, mimetype);

    // 3. Create resume document as 'processing'
    const resume = await Resume.create({
      userId: req.user.id,
      fileName: originalname,
      fileType: fileExtension,
      fileSize: size,
      fileUrl,
      fileData,
      isActive: true,
      parseStatus: 'processing'
    });

    // 4. Run the full parsing pipeline
    let parsedData = {};
    let intelligenceContext = {};
    let parseStatus = 'failed';
    let parseError = '';

    try {
      const result = await processResume(buffer, mimetype);
      parsedData = result.parsedData;
      intelligenceContext = result.intelligenceContext;
      parseStatus = 'completed';

      console.log(`[resumeController] Resume parsed successfully. Projects found: ${parsedData.projects?.length || 0}`);
    } catch (parseErr) {
      console.error('[resumeController] Parse pipeline failed:', parseErr.message);
      parseStatus = 'failed';
      parseError = parseErr.message;
    }

    // 5. Update document with parse results
    resume.parsedData = parsedData;
    resume.intelligenceContext = intelligenceContext;
    resume.parseStatus = parseStatus;
    resume.parseError = parseError;
    await resume.save();

    // Return the resume without fileData (large field)
    const safeResume = resume.toObject();
    delete safeResume.fileData;

    return successResponse(res, 201, 
      parseStatus === 'completed' 
        ? 'Resume uploaded and parsed successfully.' 
        : 'Resume uploaded but parsing encountered issues. Basic functionality still available.',
      { resume: safeResume }
    );
  } catch (error) {
    console.error('[uploadResume]', error);

    // Multer file filter errors
    if (error.message?.includes('Only PDF and DOCX')) {
      return errorResponse(res, 400, error.message);
    }
    if (error.code === 'LIMIT_FILE_SIZE') {
      return errorResponse(res, 400, 'File size exceeds the 10MB limit.');
    }

    return errorResponse(res, 500, 'Failed to process resume. Please try again.');
  }
};

// ─────────────────────────────────────────────────────────────
// @desc    Get the user's active resume metadata
// @route   GET /api/resumes/active
// @access  Private
// ─────────────────────────────────────────────────────────────
const getActiveResume = async (req, res) => {
  try {
    // Exclude fileData (large base64 blob) from response
    const resume = await Resume.findOne({ userId: req.user.id, isActive: true })
      .select('-fileData')
      .lean();

    return successResponse(res, 200, 'Active resume retrieved.', { resume });
  } catch (error) {
    console.error('[getActiveResume]', error);
    return errorResponse(res, 500, 'Failed to retrieve active resume.');
  }
};

// ─────────────────────────────────────────────────────────────
// @desc    Get all resumes for the user (history)
// @route   GET /api/resumes/
// @access  Private
// ─────────────────────────────────────────────────────────────
const getResumeHistory = async (req, res) => {
  try {
    const resumes = await Resume.find({ userId: req.user.id })
      .select('-fileData -originalText')
      .sort({ createdAt: -1 })
      .lean();

    return successResponse(res, 200, 'Resume history retrieved.', { resumes });
  } catch (error) {
    console.error('[getResumeHistory]', error);
    return errorResponse(res, 500, 'Failed to retrieve resume history.');
  }
};

// ─────────────────────────────────────────────────────────────
// @desc    Delete / deactivate the active resume
// @route   DELETE /api/resumes/
// @access  Private
// ─────────────────────────────────────────────────────────────
const deleteResume = async (req, res) => {
  try {
    const resume = await Resume.findOne({ userId: req.user.id, isActive: true });

    if (!resume) {
      return errorResponse(res, 404, 'No active resume found to delete.');
    }

    // Mark as inactive (soft delete — preserves historical interview data integrity)
    resume.isActive = false;
    await resume.save();

    // Optionally clean up external file storage
    if (resume.fileUrl && !resume.fileUrl.startsWith('local://')) {
      await deleteFile(resume.fileUrl).catch(err => {
        console.warn('[deleteResume] File cleanup failed:', err.message);
      });
    }

    return successResponse(res, 200, 'Resume removed successfully.', { deleted: true });
  } catch (error) {
    console.error('[deleteResume]', error);
    return errorResponse(res, 500, 'Failed to delete resume.');
  }
};

module.exports = {
  uploadResume,
  getActiveResume,
  getResumeHistory,
  deleteResume,
  uploadMiddleware
};
