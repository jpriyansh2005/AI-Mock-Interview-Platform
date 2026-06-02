/**
 * Dashboard API — client-side API calls for the Dashboard Intelligence System.
 */
import api from './api';

/**
 * Fetch the user's dashboard overview data.
 *
 * @returns {Promise<Object>} Aggregated dashboard overview metrics
 */
export const getDashboardOverview = async () => {
  const response = await api.get('/dashboard/overview');
  return response.data.data;
};
