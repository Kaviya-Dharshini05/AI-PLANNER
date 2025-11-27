const express = require('express');
const serpapiService = require('../services/serpapiService');

const router = express.Router();

// Search for places near a location using SerpAPI
router.get('/search', async (req, res) => {
  try {
    const { query, location, type, radius = 5000 } = req.query;
    
    if (!query) {
      return res.status(400).json({ message: 'Query parameter is required' });
    }

    const locationObj = location ? { lat: location.split(',')[0], lng: location.split(',')[1] } : null;
    
    const result = await serpapiService.searchPlaces({
      query,
      location: locationObj,
      type,
      radius: parseInt(radius)
    });

    res.json(result);
  } catch (error) {
    console.error('Places search error:', error);
    res.status(500).json({ message: 'Error searching places' });
  }
});

// Get place details using SerpAPI
router.get('/:placeId', async (req, res) => {
  try {
    const { placeId } = req.params;
    
    const placeDetails = await serpapiService.getPlaceDetails(placeId);
    
    if (!placeDetails) {
      return res.status(404).json({ message: 'Place not found' });
    }

    res.json(placeDetails);
  } catch (error) {
    console.error('Place details error:', error);
    res.status(500).json({ message: 'Error fetching place details' });
  }
});

// Get nearby restaurants using SerpAPI
router.get('/nearby/restaurants', async (req, res) => {
  try {
    const { lat, lng, radius = 1000, cuisine } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }

    const location = { lat: parseFloat(lat), lng: parseFloat(lng) };
    
    const result = await serpapiService.searchRestaurants({
      location,
      cuisine,
      radius: parseInt(radius)
    });

    res.json(result);
  } catch (error) {
    console.error('Nearby restaurants error:', error);
    res.status(500).json({ message: 'Error fetching nearby restaurants' });
  }
});

// Get nearby attractions using SerpAPI
router.get('/nearby/attractions', async (req, res) => {
  try {
    const { lat, lng, radius = 5000, type = 'attractions' } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }

    const location = { lat: parseFloat(lat), lng: parseFloat(lng) };
    
    const result = await serpapiService.searchAttractions({
      location,
      type,
      radius: parseInt(radius)
    });

    res.json(result);
  } catch (error) {
    console.error('Nearby attractions error:', error);
    res.status(500).json({ message: 'Error fetching nearby attractions' });
  }
});

// Get place reviews using SerpAPI
router.get('/:placeId/reviews', async (req, res) => {
  try {
    const { placeId } = req.params;
    
    const result = await serpapiService.getPlaceReviews(placeId);
    res.json(result);
  } catch (error) {
    console.error('Place reviews error:', error);
    res.status(500).json({ message: 'Error fetching place reviews' });
  }
});

// Get place photos using SerpAPI
router.get('/:placeId/photos', async (req, res) => {
  try {
    const { placeId } = req.params;
    
    const result = await serpapiService.getPlacePhotos(placeId);
    res.json(result);
  } catch (error) {
    console.error('Place photos error:', error);
    res.status(500).json({ message: 'Error fetching place photos' });
  }
});

module.exports = router;
