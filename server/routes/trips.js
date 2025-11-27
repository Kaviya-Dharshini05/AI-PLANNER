const express = require('express');
const tripService = require('../services/tripService');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all trips for a user
router.get('/', auth, async (req, res) => {
  try {
    const { status, limit = 10, page = 1 } = req.query;
    
    const result = await tripService.getTripsByUserId(req.userId, {
      status,
      limit: parseInt(limit),
      page: parseInt(page)
    });

    res.json(result);
  } catch (error) {
    console.error('Fetch trips error:', error);
    res.status(500).json({ message: 'Error fetching trips' });
  }
});

// Create a new trip
router.post('/', auth, async (req, res) => {
  try {
    const tripData = {
      ...req.body,
      user_id: req.userId
    };

    const trip = await tripService.createTrip(tripData);

    res.status(201).json({
      message: 'Trip created successfully',
      trip
    });
  } catch (error) {
    console.error('Create trip error:', error);
    res.status(500).json({ message: 'Error creating trip' });
  }
});

// Get a specific trip
router.get('/:id', auth, async (req, res) => {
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

// Update a trip
router.put('/:id', auth, async (req, res) => {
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

// Delete a trip
router.delete('/:id', auth, async (req, res) => {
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

// Add note to trip
router.post('/:id/notes', auth, async (req, res) => {
  try {
    const { note } = req.body;
    
    const trip = await tripService.addNote(req.params.id, req.userId, note);

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    res.json({
      message: 'Note added successfully',
      trip
    });
  } catch (error) {
    console.error('Add note error:', error);
    res.status(500).json({ message: 'Error adding note' });
  }
});

// Get trip statistics
router.get('/:id/stats', auth, async (req, res) => {
  try {
    const stats = await tripService.getTripStats(req.params.id, req.userId);

    if (!stats) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    res.json({ stats });
  } catch (error) {
    console.error('Trip stats error:', error);
    res.status(500).json({ message: 'Error fetching trip statistics' });
  }
});

module.exports = router;
