const Report = require('../models/Report');
const { successResponse, errorResponse } = require('../utils/responseHelper');

/**
 * @desc    Get report details by Interview ID
 * @route   GET /api/reports/interview/:interviewId
 * @access  Private
 */
const getReportByInterview = async (req, res) => {
  try {
    const { interviewId } = req.params;
    
    const report = await Report.findOne({ interviewId }).populate('interviewId');
    if (!report) {
      return errorResponse(res, 404, 'Report not found for this session.');
    }
    
    // Auth authorization check: ensure the report belongs to the authenticated user
    if (report.userId.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Unauthorized access to report.');
    }
    
    return successResponse(res, 200, 'Report details retrieved.', { report });
  } catch (error) {
    console.error('[getReportByInterview] Error:', error);
    return errorResponse(res, 500, 'Failed to fetch report.');
  }
};

/**
 * @desc    Get all reports for the logged in user
 * @route   GET /api/reports
 * @access  Private
 */
const getAllUserReports = async (req, res) => {
  try {
    const reports = await Report.find({ userId: req.user.id })
      .populate('interviewId')
      .sort({ createdAt: -1 });
    return successResponse(res, 200, 'User reports list retrieved.', { reports });
  } catch (error) {
    console.error('[getAllUserReports] Error:', error);
    return errorResponse(res, 500, 'Failed to fetch user reports.');
  }
};

/**
 * @desc    Get report details by Report ID
 * @route   GET /api/reports/:id
 * @access  Private
 */
const getReportById = async (req, res) => {
  try {
    const { id } = req.params;
    const report = await Report.findById(id).populate('interviewId');
    if (!report) {
      return errorResponse(res, 404, 'Report not found.');
    }
    
    // Auth authorization check: ensure the report belongs to the authenticated user
    if (report.userId.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Unauthorized access to report.');
    }
    
    return successResponse(res, 200, 'Report details retrieved.', { report });
  } catch (error) {
    console.error('[getReportById] Error:', error);
    return errorResponse(res, 500, 'Failed to fetch report.');
  }
};

module.exports = {
  getReportByInterview,
  getAllUserReports,
  getReportById
};
