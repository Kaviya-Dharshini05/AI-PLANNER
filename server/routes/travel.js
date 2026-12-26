const express = require('express');
const auth = require('../middleware/auth');
const flightProvider = require('../services/travel/flightProvider');
const placesProvider = require('../services/travel/placesProvider');
const travelService = require('../services/travel/travelService');
const activitiesService = require('../services/travel/activitiesService');
const currencyService = require('../services/travel/currencyService');
const { listCapabilities } = require('../services/travel/providerRegistry');

const router = express.Router();

// Currency exchange rates endpoint (INR base + destination country currency)
router.get('/currency/rates', async (req, res) => {
  try {
    const fx = await currencyService.getRates();
    const destinationCurrency = currencyService.getDestinationCurrency(req.query.country, req.query.city);
    res.json({
      baseCurrency: 'INR',
      destinationCurrency,
      inrPerDestinationUnit: destinationCurrency === 'INR'
        ? 1
        : currencyService.convert(1, destinationCurrency, 'INR', fx.rates),
      rates: fx.rates,
      freshness: fx.freshness,
      fetchedAt: fx.fetchedAt
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Unable to load exchange rates' });
  }
});

// Public discovery endpoints for Explore Activities
router.get('/activities/categories', (req, res) => {
  res.json({ categories: activitiesService.getCategories() });
});

router.post('/activities/discover', async (req, res) => {
  try {
    const body = req.body || {};
    const result = await activitiesService.discoverActivities({
      city: body.city,
      country: body.country,
      budget: body.budget,
      durationDays: body.durationDays,
      travelStyle: body.travelStyle,
      interests: body.interests,
      categories: body.categories,
      ageSuitability: body.ageSuitability,
      currency: body.currency || 'INR',
      verifyLive: body.verifyLive !== false
    });
    res.json(result);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Activity discovery failed' });
  }
});

router.post('/activities/add-to-trip', auth, async (req, res) => {
  try {
    const result = await activitiesService.addActivityToTrip(req.body.tripId, req.userId, req.body);
    res.json({ message: 'Activity added to itinerary. Budget recalculated.', ...result });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to add activity to trip' });
  }
});

router.post('/itinerary/activity/reorder', auth, async (req, res) => {
  try {
    const result = await activitiesService.reorderActivities(req.body.tripId, req.userId, req.body);
    res.json({ message: 'Activities reordered and budget recalculated.', ...result });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to reorder activities' });
  }
});

router.get('/capabilities', auth, (req, res) => {
  res.json(listCapabilities());
});

router.get('/airports', auth, async (req, res) => {
  try {
    const result = await flightProvider.searchAirports(req.query.keyword);
    res.json(result);
  } catch (error) {
    const message = error.response?.data?.errors?.[0]?.detail || error.message;
    res.status(502).json({
      configured: true,
      airports: [],
      message: `Airport lookup failed: ${message}`
    });
  }
});

router.get('/places/photo', auth, async (req, res) => {
  try {
    const photoUri = await placesProvider.fetchPhoto(req.query.name);
    if (!photoUri) return res.status(404).json({ message: 'Photo not available from the provider.' });
    res.json({ url: photoUri, source: 'google_places' });
  } catch (error) {
    res.status(error.status || 502).json({ message: error.message });
  }
});

router.get('/dashboard/:tripId', auth, async (req, res) => {
  try {
    const payload = await travelService.dashboard(req.params.tripId, req.userId);
    res.json(payload);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to load the travel dashboard' });
  }
});

router.post('/flights/search', auth, async (req, res) => {
  try {
    const body = req.body || {};
    const criteria = {
      origin: body.origin || body.originLocationCode,
      destination: body.destination || body.destinationLocationCode,
      departureDate: body.departureDate,
      returnDate: body.returnDate,
      adults: body.adults || body.passengers,
      travelClass: body.travelClass,
      tripType: body.tripType,
      currency: body.currency,
      originCity: body.originCity,
      destinationCity: body.destinationCity
    };
    const result = await travelService.searchFlights(body.tripId, req.userId, criteria, { refresh: body.refresh === true });
    res.status(result.invalid ? 400 : 200).json(result);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Flight search failed' });
  }
});

router.post('/flights/select', auth, async (req, res) => {
  try {
    const result = await travelService.selectFlight(req.body.tripId, req.userId, req.body.offerId);
    res.json({
      message: 'Flight selected. This is not a booking.',
      bookingStatus: 'not_booked',
      ...result
    });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to select that flight' });
  }
});

router.post('/flights/clear', auth, async (req, res) => {
  try {
    const result = await travelService.clearFlight(req.body.tripId, req.userId);
    res.json({ message: 'Selected flight cleared.', bookingStatus: 'not_booked', ...result });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to clear the flight' });
  }
});

router.post('/routes', auth, async (req, res) => {
  try {
    const result = await travelService.planRoutes(req.body.tripId, req.userId, {
      origin: req.body.origin,
      destination: req.body.destination,
      departureTime: req.body.departureTime,
      dayIndex: req.body.dayIndex,
      date: req.body.date,
      afterActivityIndex: req.body.afterActivityIndex,
      replaceExisting: req.body.replaceExisting === true
    });
    res.json(result);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Route planning failed' });
  }
});

router.post('/routes/select', auth, async (req, res) => {
  try {
    const result = await travelService.selectRoute(req.body.tripId, req.userId, req.body);
    res.json({ message: 'Route updated. Budget and itinerary were recalculated.', ...result });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to select that route' });
  }
});

router.delete('/routes', auth, async (req, res) => {
  try {
    const body = req.body || {};
    const result = await travelService.removeRoute(body.tripId, req.userId, body);
    res.json({ message: 'Route removed. Itinerary and budget recalculated.', ...result });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to remove that route' });
  }
});

router.post('/restaurants', auth, async (req, res) => {
  try {
    const result = await travelService.discoverRestaurants(req.body.tripId, req.userId, {
      refresh: req.body.refresh === true
    });
    res.json(result);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Restaurant search failed' });
  }
});

router.put('/food-preferences', auth, async (req, res) => {
  try {
    const result = await travelService.updateFoodPreferences(req.body.tripId, req.userId, {
      diet: req.body.diet,
      interests: req.body.interests,
      refresh: req.body.refresh !== false
    });
    res.json({ message: 'Food preferences updated.', ...result });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to update food preferences' });
  }
});

router.post('/itinerary/restaurant/add', auth, async (req, res) => {
  try {
    const result = await travelService.addRestaurantToItinerary(req.body.tripId, req.userId, req.body);
    res.json({ message: 'Restaurant added to itinerary.', ...result });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to add restaurant' });
  }
});

router.post('/itinerary/activity/add', auth, async (req, res) => {
  try {
    const result = await travelService.addCustomActivity(req.body.tripId, req.userId, req.body);
    res.json({ message: 'Activity added and budget recalculated.', ...result });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to add activity' });
  }
});

router.put('/itinerary/activity/update', auth, async (req, res) => {
  try {
    const result = await travelService.updateActivity(req.body.tripId, req.userId, req.body);
    res.json({ message: 'Activity updated and budget recalculated.', ...result });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to update activity' });
  }
});

router.put('/budget', auth, async (req, res) => {
  try {
    const result = await travelService.updateBudget(req.body.tripId, req.userId, req.body);
    res.json({ message: 'Budget recalculated.', ...result });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to update the budget' });
  }
});

router.post('/itinerary/activity/remove', auth, async (req, res) => {
  try {
    const result = await travelService.removeActivity(req.body.tripId, req.userId, req.body);
    res.json({ message: 'Itinerary updated.', ...result });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Unable to update the activity' });
  }
});

router.post('/recalculate', auth, async (req, res) => {
  try {
    const tripService = require('../services/tripService');
    const trip = await tripService.getTripById(req.body.tripId, req.userId);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    const result = await travelService.recompute(trip, req.userId, { withRoutes: req.body.includeRoutes === true });
    res.json({ message: 'Itinerary and budget recalculated.', ...result });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Recalculation failed' });
  }
});

module.exports = router;
