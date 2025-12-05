const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('./cloudinary');
const config = require('./index');

// Configure Cloudinary storage for Multer
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: config.cloudinary.folder || 'inventory-products',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'svg', 'ico', 'heic', 'heif', 'avif', 'raw'],
    transformation: [{ width: 1000, height: 1000, crop: 'limit' }],
  },
});

// File filter to accept ALL image types
const fileFilter = (req, file, cb) => {
  // Accept any file that starts with 'image/'
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(
      new Error('Invalid file type. Only image files are allowed.'),
      false
    );
  }
};

// Create multer upload instance
const upload = multer({
  storage: storage,
  limits: {
    fileSize: config.upload.maxFileSize, // 2MB default
  },
  fileFilter: fileFilter,
});

module.exports = upload;
