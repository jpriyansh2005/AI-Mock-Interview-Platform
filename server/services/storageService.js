/**
 * Storage Service — Abstraction layer for file storage.
 *
 * Currently stores files as base64 in MongoDB (development mode).
 * To migrate to cloud storage (S3, Cloudinary), implement the same
 * interface in a new adapter and swap it here.
 *
 * Interface:
 *   saveFile(buffer, fileName, mimeType) → { fileUrl, fileData }
 *   deleteFile(fileUrl)                  → void
 */

/**
 * Save a file buffer.
 *
 * In development mode: encodes the buffer as a base64 string.
 * In production: would upload to S3 / Cloudinary and return a CDN URL.
 *
 * @param {Buffer} buffer     - Raw file buffer
 * @param {string} fileName   - Original file name (for logging)
 * @param {string} mimeType   - MIME type of the file
 * @returns {{ fileUrl: string, fileData: string }}
 */
const saveFile = async (buffer, fileName, mimeType) => {
  const base64Data = buffer.toString('base64');
  const dataUri = `data:${mimeType};base64,${base64Data}`;

  return {
    // In development we store as a data URI reference. In production, this
    // would be a CDN URL returned by S3/Cloudinary.
    fileUrl: `local://resume/${Date.now()}-${fileName.replace(/\s+/g, '_')}`,
    fileData: dataUri
  };
};

/**
 * Delete a stored file.
 *
 * In development: no-op (data is stored inside the document itself).
 * In production: would call the cloud storage delete API.
 *
 * @param {string} fileUrl - The URL/reference returned by saveFile
 */
const deleteFile = async (fileUrl) => {
  if (!fileUrl || fileUrl.startsWith('local://')) {
    // Development mode: nothing to delete externally
    return;
  }

  // TODO: implement cloud storage deletion (e.g., S3 deleteObject)
  console.warn(`[storageService] deleteFile called for external URL — not yet implemented: ${fileUrl}`);
};

module.exports = { saveFile, deleteFile };
