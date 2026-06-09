const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const config = require('../../../config');
const ApiError = require('../../../utils/ApiError');

// Ensure upload directories exist
const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

['avatars', 'images', 'videos', 'documents', 'audio'].forEach((sub) => {
  ensureDir(path.join(config.upload.path, sub));
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const typeMap = {
      'image/': 'images',
      'video/': 'videos',
      'audio/': 'audio',
    };

    let folder = 'documents';
    for (const [prefix, dir] of Object.entries(typeMap)) {
      if (file.mimetype.startsWith(prefix)) {
        folder = dir;
        break;
      }
    }

    // Avatars go to separate folder
    if (req.route?.path?.includes('avatar')) folder = 'avatars';

    cb(null, path.join(config.upload.path, folder));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = [
    ...config.upload.allowedImages,
    ...config.upload.allowedVideos,
    ...config.upload.allowedDocs,
    'audio/mpeg',
    'audio/ogg',
    'audio/wav',
    'audio/webm',
  ];

  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(ApiError.badRequest(`File type ${file.mimetype} is not allowed`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.upload.maxFileSize },
});

/**
 * S3-ready stub — swap this with actual AWS SDK call in production.
 * Currently just returns the local path.
 */
const uploadToStorage = async (file) => {
  return {
    url: `${config.appUrl}/uploads/${path.relative(config.upload.path, file.path).replace(/\\/g, '/')}`,
    key: file.filename,
    size: file.size,
    mimeType: file.mimetype,
    originalName: file.originalname,
  };
};

module.exports = { upload, uploadToStorage };
