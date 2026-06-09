const crypto = require('crypto');

/**
 * Generate a cryptographically random token (hex string).
 * @param {number} bytes - default 32
 */
const generateToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');

/**
 * Paginate a Sequelize query.
 * @returns {{ limit: number, offset: number, page: number }}
 */
const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

/**
 * Exclude specific keys from an object (e.g., strip password from user).
 */
const exclude = (obj, keys) => {
  const result = { ...obj };
  keys.forEach((k) => delete result[k]);
  return result;
};

/**
 * Sleep / delay helper.
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Safe JSON parse — returns null on failure.
 */
const safeJsonParse = (str) => {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
};

/**
 * Build a public URL for an uploaded file.
 */
const buildFileUrl = (appUrl, filePath) => {
  if (!filePath) return null;
  if (filePath.startsWith('http')) return filePath;
  return `${appUrl}/${filePath.replace(/\\/g, '/')}`;
};

module.exports = { generateToken, getPagination, exclude, sleep, safeJsonParse, buildFileUrl };
