const dashboardService = require('../services/dashboardService');
const { successResponse, errorResponse } = require('../utils/responseHelper');

/**
 * @desc    Get dashboard metrics, scores, strengths, weaknesses, and recommendations
 * @route   GET /api/dashboard/overview
 * @access  Private
 */
const getDashboardOverview = async (req, res) => {
  try {
    const userId = req.user.id;
    if (!userId) {
      return errorResponse(res, 401, 'Unauthorized access: missing user context.');
    }

    const data = await dashboardService.getDashboardData(userId);
    return successResponse(res, 200, 'Dashboard overview data retrieved successfully.', data);
  } catch (error) {
    console.error('[getDashboardOverview] Error:', error);
    return errorResponse(res, 500, error.message || 'Failed to aggregate dashboard overview details.');
  }
};

module.exports = {
  getDashboardOverview
};
