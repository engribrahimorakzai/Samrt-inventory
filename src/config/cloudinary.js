const cloudinary = require('cloudinary').v2;
const config = require('./index');
const logger = require('./logger');

// Configure Cloudinary
cloudinary.config({
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret,
});

// Test connection
const testCloudinaryConnection = async () => {
  try {
    await cloudinary.api.ping();
    logger.info('Cloudinary connection successful');
  } catch (error) {
    logger.error('Cloudinary connection failed:', error.message);
  }
};

testCloudinaryConnection();
module.exports = cloudinary;
