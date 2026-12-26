const express = require('express');
const axios = require('axios');
const tripService = require('../services/tripService');
const geminiService = require('../services/geminiService');
const { calculateBudget } = require('../services/travel/budgetCalculator');
const auth = require('../middleware/auth');

const router = express.Router();

// Generate AI-powered itinerary
router.post('/generate', auth, async (req, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ message: 'Unauthorized: missing user id' });
    }
    const {
      destination,
      startDate,
      endDate,
      budget,
      preferences,
      travelers,
      origin,
      travelClass,
      tripType
    } = req.body;

    // Calculate duration
    const start = new Date(startDate);
    const end = new Date(endDate);
    const duration = Math.max(Math.ceil((end - start) / (1000 * 60 * 60 * 24)) || 0, 1);

    const initialTravelCriteria = origin || travelClass || tripType ? {
      origin: origin?.airportCode || '',
      originCity: origin?.city || '',
      destinationCity: destination?.city || '',
      departureDate: startDate,
      returnDate: tripType === 'one_way' ? null : endDate,
      adults: travelers || preferences?.travelers || 1,
      travelClass: travelClass || 'ECONOMY',
      tripType: tripType || 'round_trip',
      currency: budget?.currency || 'USD'
    } : null;

    // Create trip record
    const tripData = {
      user_id: req.userId,
      destination,
      start_date: startDate,
      end_date: endDate,
      duration,
      budget: {
        total: budget.total,
        per_day: Math.floor(budget.total / duration),
        currency: budget.currency || 'USD'
      },
      preferences: {
        ...(preferences || {}),
        travelers: travelers || preferences?.travelers || 1,
        foodInterests: Array.isArray(preferences?.foodInterests) ? preferences.foodInterests : [],
        ...(initialTravelCriteria ? { travel: { criteria: initialTravelCriteria } } : {})
      },
      status: 'planning'
    };

    // Generate itinerary using Gemini AI
    const itinerary = await geminiService.generateItinerary({
      destination,
      duration,
      budget: tripData.budget,
      preferences: tripData.preferences,
      travelers,
      startDate
    });

    tripData.itinerary = itinerary;
    try {
      const summary = calculateBudget({
        budgetTotal: tripData.budget.total,
        currency: tripData.budget.currency,
        travelers: tripData.preferences.travelers,
        durationDays: duration,
        flights: [],
        itinerary
      });
      tripData.budget.summary = summary;
      tripData.total_cost = summary.totals.plannedTotal;
    } catch (budgetErr) {
      console.warn('Initial budget calculation skipped:', budgetErr.message);
    }
    const trip = await tripService.createTrip(tripData);

    res.json({
      message: 'Itinerary generated successfully',
      trip
    });
  } catch (error) {
    console.error('Itinerary generation error:', error);
    res.status(500).json({ message: 'Error generating itinerary' });
  }
});

// Get user's trips
router.get('/trips', auth, async (req, res) => {
  try {
    const result = await tripService.getTripsByUserId(req.userId);
    res.json({ trips: result.trips });
  } catch (error) {
    console.error('Fetch trips error:', error);
    res.status(500).json({ message: 'Error fetching trips' });
  }
});

// Get specific trip
router.get('/trips/:id', auth, async (req, res) => {
  try {
    const trip = await tripService.getTripById(req.params.id, req.userId);

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    res.json({ trip });
  } catch (error) {
    console.error('Fetch trip error:', error);
    res.status(500).json({ message: 'Error fetching trip' });
  }
});

// Update trip
router.put('/trips/:id', auth, async (req, res) => {
  try {
    const trip = await tripService.updateTrip(req.params.id, req.userId, req.body);

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    res.json({
      message: 'Trip updated successfully',
      trip
    });
  } catch (error) {
    console.error('Update trip error:', error);
    res.status(500).json({ message: 'Error updating trip' });
  }
});

// Delete trip
router.delete('/trips/:id', auth, async (req, res) => {
  try {
    const success = await tripService.deleteTrip(req.params.id, req.userId);

    if (!success) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    res.json({ message: 'Trip deleted successfully' });
  } catch (error) {
    console.error('Delete trip error:', error);
    res.status(500).json({ message: 'Error deleting trip' });
  }
});

// Note: Itinerary generation is now handled by the GeminiService

module.exports = router;
