const express = require('express');
const imageService = require('../services/imageService');
const auth = require('../middleware/auth');

const router = express.Router();

// Upload single image
router.post('/upload', auth, imageService.upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' });
    }

    const result = await imageService.uploadImage(req.file);
    
    res.json({
      message: 'Image uploaded successfully',
      image: result
    });
  } catch (error) {
    console.error('Image upload error:', error);
    res.status(500).json({ message: 'Error uploading image' });
  }
});

// Upload multiple images
router.post('/upload-multiple', auth, imageService.upload.array('images', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No image files provided' });
    }

    const results = await imageService.uploadMultipleImages(req.files);
    
    res.json({
      message: 'Images uploaded successfully',
      images: results
    });
  } catch (error) {
    console.error('Multiple image upload error:', error);
    res.status(500).json({ message: 'Error uploading images' });
  }
});

// Delete image
router.delete('/:imagePath', auth, async (req, res) => {
  try {
    const { imagePath } = req.params;
    const decodedPath = decodeURIComponent(imagePath);
    
    await imageService.deleteImage(decodedPath);
    
    res.json({ message: 'Image deleted successfully' });
  } catch (error) {
    console.error('Image deletion error:', error);
    res.status(500).json({ message: 'Error deleting image' });
  }
});

// Get image URL
router.get('/url/:imagePath', async (req, res) => {
  try {
    const { imagePath } = req.params;
    const decodedPath = decodeURIComponent(imagePath);
    
    const url = imageService.getImageUrl(decodedPath);
    
    res.json({ url });
  } catch (error) {
    console.error('Get image URL error:', error);
    res.status(500).json({ message: 'Error getting image URL' });
  }
});

// List images in folder
router.get('/list/:folder?', auth, async (req, res) => {
  try {
    const { folder = 'images' } = req.params;
    const images = await imageService.listImages(folder);
    
    res.json({ images });
  } catch (error) {
    console.error('List images error:', error);
    res.status(500).json({ message: 'Error listing images' });
  }
});

module.exports = router;
