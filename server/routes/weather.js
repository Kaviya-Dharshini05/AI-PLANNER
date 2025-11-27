const express = require('express');
const axios = require('axios');

const router = express.Router();

// Get weather for a specific location
router.get('/:city/:country', async (req, res) => {
  try {
    const { city, country } = req.params;
    
    // In production, you would use a real weather API like OpenWeatherMap
    // For now, we'll return mock data
    const mockWeather = {
      location: `${city}, ${country}`,
      current: {
        temperature: Math.floor(Math.random() * 30) + 10, // 10-40°C
        condition: ['sunny', 'cloudy', 'rainy', 'partly-cloudy'][Math.floor(Math.random() * 4)],
        humidity: Math.floor(Math.random() * 40) + 40, // 40-80%
        windSpeed: Math.floor(Math.random() * 20) + 5, // 5-25 km/h
        description: 'Partly cloudy with occasional sunshine'
      },
      forecast: [
        {
          date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          high: Math.floor(Math.random() * 10) + 25,
          low: Math.floor(Math.random() * 10) + 15,
          condition: 'sunny',
          precipitation: Math.floor(Math.random() * 30)
        },
        {
          date: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().split('T')[0],
          high: Math.floor(Math.random() * 10) + 25,
          low: Math.floor(Math.random() * 10) + 15,
          condition: 'cloudy',
          precipitation: Math.floor(Math.random() * 30)
        },
        {
          date: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString().split('T')[0],
          high: Math.floor(Math.random() * 10) + 25,
          low: Math.floor(Math.random() * 10) + 15,
          condition: 'rainy',
          precipitation: Math.floor(Math.random() * 30) + 50
        }
      ]
    };

    res.json(mockWeather);
  } catch (error) {
    console.error('Weather fetch error:', error);
    res.status(500).json({ message: 'Error fetching weather data' });
  }
});

// Get weather recommendations based on conditions
router.post('/recommendations', async (req, res) => {
  try {
    const { weather, preferences } = req.body;
    
    let recommendations = [];
    
    if (weather.condition === 'rainy') {
      recommendations = [
        'Visit indoor museums and galleries',
        'Explore covered markets and shopping centers',
        'Try local cafes and restaurants',
        'Attend indoor cultural events'
      ];
    } else if (weather.condition === 'sunny') {
      recommendations = [
        'Go to outdoor attractions and parks',
        'Visit beaches and waterfront areas',
        'Take walking tours of the city',
        'Enjoy outdoor dining and rooftop bars'
      ];
    } else if (weather.condition === 'cloudy') {
      recommendations = [
        'Perfect for sightseeing and photography',
        'Visit outdoor markets and street vendors',
        'Take city walking tours',
        'Explore historical sites'
      ];
    }

    res.json({ recommendations });
  } catch (error) {
    console.error('Weather recommendations error:', error);
    res.status(500).json({ message: 'Error generating weather recommendations' });
  }
});

module.exports = router;
