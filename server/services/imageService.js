const supabase = require('../config/supabase');
const multer = require('multer');
const path = require('path');

class ImageService {
  constructor() {
    // Configure multer for memory storage
    this.upload = multer({
      storage: multer.memoryStorage(),
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
      },
      fileFilter: (req, file, cb) => {
        // Check file type
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (mimetype && extname) {
          return cb(null, true);
        } else {
          cb(new Error('Only image files are allowed!'));
        }
      }
    });
  }

  // Upload image to Supabase Storage
  async uploadImage(file, folder = 'images') {
    try {
      if (!file) {
        throw new Error('No file provided');
      }

      // Generate unique filename
      const fileExt = path.extname(file.originalname);
      const fileName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${fileExt}`;
      const filePath = `${folder}/${fileName}`;

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from('travel-images')
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: false
        });

      if (error) throw error;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('travel-images')
        .getPublicUrl(filePath);

      return {
        path: filePath,
        url: urlData.publicUrl,
        fileName: fileName
      };
    } catch (error) {
      throw error;
    }
  }

  // Delete image from Supabase Storage
  async deleteImage(filePath) {
    try {
      const { error } = await supabase.storage
        .from('travel-images')
        .remove([filePath]);

      if (error) throw error;
      return true;
    } catch (error) {
      throw error;
    }
  }

  // Upload multiple images
  async uploadMultipleImages(files, folder = 'images') {
    try {
      const uploadPromises = files.map(file => this.uploadImage(file, folder));
      const results = await Promise.all(uploadPromises);
      return results;
    } catch (error) {
      throw error;
    }
  }

  // Get image URL from path
  getImageUrl(filePath) {
    const { data } = supabase.storage
      .from('travel-images')
      .getPublicUrl(filePath);
    
    return data.publicUrl;
  }

  // Create signed URL for private images (if needed)
  async createSignedUrl(filePath, expiresIn = 3600) {
    try {
      const { data, error } = await supabase.storage
        .from('travel-images')
        .createSignedUrl(filePath, expiresIn);

      if (error) throw error;
      return data.signedUrl;
    } catch (error) {
      throw error;
    }
  }

  // List images in a folder
  async listImages(folder = 'images') {
    try {
      const { data, error } = await supabase.storage
        .from('travel-images')
        .list(folder);

      if (error) throw error;
      return data;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new ImageService();
