/**
 * Resume API — client-side API calls for the Resume Intelligence System.
 */
import api from './api';

/**
 * Upload a resume file to the server for parsing.
 * Uses multipart/form-data with the field name "resume".
 *
 * @param {File} file - The PDF or DOCX file object
 * @param {Function} onUploadProgress - Optional axios progress callback
 * @returns {Promise<{ resume: Object }>}
 */
export const uploadResume = async (file, onUploadProgress) => {
  const formData = new FormData();
  formData.append('resume', file);

  const response = await api.post('/resumes/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000, // 60s for parsing pipeline
    onUploadProgress
  });

  return response.data.data;
};

/**
 * Get the user's currently active resume metadata.
 * Does NOT include the raw file data blob.
 *
 * @returns {Promise<{ resume: Object | null }>}
 */
export const getActiveResume = async () => {
  const response = await api.get('/resumes/active');
  return response.data.data;
};

/**
 * Get all resumes uploaded by the user (history).
 *
 * @returns {Promise<{ resumes: Array }>}
 */
export const getResumeHistory = async () => {
  const response = await api.get('/resumes/');
  return response.data.data;
};

/**
 * Soft-delete the user's active resume.
 * Preserves historical interview data integrity.
 *
 * @returns {Promise<{ deleted: boolean }>}
 */
export const deleteResume = async () => {
  const response = await api.delete('/resumes/');
  return response.data.data;
};
