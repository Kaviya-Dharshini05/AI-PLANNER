const tripService = require('../tripService');
const flightProvider = require('./flightProvider');
const routesProvider = require('./routesProvider');
const placesProvider = require('./placesProvider');
const { interpretFoodPreferences } = require('./foodPreferences');
const { calculateBudget } = require('./budgetCalculator');
const { composeItinerary, isOpenAt, MEAL_TIMES } = require('./itineraryComposer');
const { registerProvider, listCapabilities } = require('./providerRegistry');

registerProvider('flights', flightProvider);
registerProvider('ground_transport', routesProvider);
registerProvider('restaurants', placesProvider);

const CACHE_MS = 15 * 60 * 1000;

function tripDates(trip) {
  return {
    startDate: trip.start_date || trip.startDate,
    endDate: trip.end_date || trip.endDate
  };
}

function travelState(trip) {
  return trip.preferences?.travel || {};
}

function freshCache(cache) {
  if (!cache?.fetchedAt) return false;
  return (Date.now() - new Date(cache.fetchedAt).getTime()) < CACHE_MS;
}

async function loadTrip(tripId, userId) {
  const trip = await tripService.getTripById(tripId, userId);
  if (!trip) {
    const error = new Error('Trip not found');
    error.status = 404;
    throw error;
  }
  return trip;
}

async function saveTrip(trip, userId, patch) {
  const currentTravel = travelState(trip);
  const nextTravel = patch.travel ? { ...currentTravel, ...patch.travel } : currentTravel;
  const preferences = {
    ...(trip.preferences || {}),
    ...(patch.preferences || {}),
    travel: nextTravel
  };
  const budget = patch.budget ? { ...(trip.budget || {}), ...patch.budget } : trip.budget;
  const update = { preferences, budget };
  if (patch.itinerary) update.itinerary = patch.itinerary;
  if (patch.total_cost != null) update.total_cost = patch.total_cost;
  return tripService.updateTrip(trip.id || trip._id, userId, update);
}

function selectedFlights(travel) {
  const offers = travel.flightCache?.offers || [];
  if (!travel.selectedFlightId) return [];
  const selected = offers.find((offer) => offer.id === travel.selectedFlightId);
  return selected ? [selected] : [];
}

function buildBudget(trip, travel, itinerary) {
  const dates = tripDates(trip);
  const duration = trip.duration || daysBetween(dates.startDate, dates.endDate);
  return calculateBudget({
    budgetTotal: trip.budget?.total || 0,
    currency: trip.budget?.currency || 'USD',
    travelers: trip.preferences?.travelers || travel.criteria?.adults || 1,
    durationDays: duration,
    flights: selectedFlights(travel),
    itinerary,
    manual: travel.manualExpenses || {}
  });
}

function daysBetween(start, end) {
  if (!start || !end) return 1;
  const diff = new Date(end) - new Date(start);
  return Math.max(Math.ceil(diff / 86400000), 1);
}

async function routesForItinerary(itinerary, departureDate) {
  if (!routesProvider.configured()) return [];
  const routes = [];
  let calls = 0;
  for (let dayIndex = 0; dayIndex < itinerary.length && calls < 6; dayIndex += 1) {
    const day = itinerary[dayIndex];
    const stops = (day.activities || []).filter((activity) => activity.location?.name && activity.category !== 'transport' && activity.category !== 'flight');
    for (let index = 0; index < stops.length - 1 && calls < 6; index += 1) {
      const from = stops[index];
      const to = stops[index + 1];
      const origin = from.location.address || from.location.name;
      const destination = to.location.address || to.location.name;
      if (!origin || !destination || origin === destination) continue;
      const departureTime = day.date && from.time
        ? `${day.date}T${from.time.length === 5 ? from.time : '09:00'}:00`
        : undefined;
      try {
        const plan = await routesProvider.planJourney({
          origin,
          destination,
          departureTime: departureTime ? new Date(departureTime).toISOString() : undefined
        });
        const preferred = plan.options?.find((option) => option.labels?.includes('most_convenient'))
          || plan.options?.find((option) => option.labels?.includes('fastest'))
          || plan.options?.[0];
        if (preferred) {
          routes.push({
            ...preferred,
            dayIndex,
            date: day.date,
            afterActivityIndex: (day.activities || []).indexOf(from),
            afterActivityTitle: from.activity || null,
            origin,
            destination,
            options: plan.options,
            freshness: plan.freshness
          });
        }
        calls += 1;
      } catch (error) {
        calls += 1;
        console.error('Route lookup failed:', error.message);
      }
    }
  }
  return routes;
}

async function recompute(trip, userId, { withRoutes = false } = {}) {
  const travel = travelState(trip);
  const dates = tripDates(trip);
  let routePlan = travel.routePlan || [];
  if (withRoutes) {
    routePlan = await routesForItinerary(trip.itinerary || [], dates.startDate);
  }
  const dismissed = new Set(travel.dismissedActivityKeys || []);
  const dismissedPlaces = new Set(travel.dismissedPlaceIds || []);
  const baseItinerary = stripGenerated(trip.itinerary).map((day) => ({
    ...day,
    activities: (day.activities || []).filter((activity) => !dismissed.has(activityKey(day, activity)))
  }));
  const composed = composeItinerary({
    startDate: dates.startDate,
    endDate: dates.endDate,
    baseItinerary,
    flights: selectedFlights(travel),
    routes: routePlan,
    restaurants: (travel.restaurantCache?.places || []).filter((place) => !dismissedPlaces.has(place.id))
  });
  const budgetSummary = buildBudget(trip, { ...travel, routePlan }, composed.itinerary);
  const saved = await saveTrip(trip, userId, {
    itinerary: composed.itinerary,
    total_cost: budgetSummary.totals.plannedTotal,
    budget: {
      summary: budgetSummary,
      currency: trip.budget?.currency || 'USD',
      total: trip.budget?.total,
      per_day: trip.budget?.per_day
    },
    travel: {
      routePlan,
      skippedActivities: composed.skipped,
      updatedAt: new Date().toISOString()
    }
  });
  return { trip: saved, budget: budgetSummary, skipped: composed.skipped };
}

function activityKey(day, activity) {
  return `${day.date}|${activity.time || ''}|${activity.activity || ''}`;
}

function stripGenerated(itinerary = []) {
  return (itinerary || []).map((day) => ({
    ...day,
    activities: (day.activities || []).filter((activity) => (
      activity.source !== 'google_routes'
      && !activity.flightId
      && !(activity.verified && activity.category === 'food' && activity.placeId && !activity.userSelected)
    ))
  }));
}

async function searchFlights(tripId, userId, criteria, { refresh = false } = {}) {
  const trip = await loadTrip(tripId, userId);
  const travel = travelState(trip);
  if (!refresh && freshCache(travel.flightCache) && sameSearch(travel.flightCache.search, criteria)) {
    return {
      ...travel.flightCache,
      freshness: 'cached',
      message: `Cached ${travel.flightCache.provider || 'flight'} quotes from ${travel.flightCache.fetchedAt}. Search again to refresh live availability.`
    };
  }
  let result;
  try {
    result = await flightProvider.searchFlights(criteria);
  } catch (error) {
    const message = error.response?.data?.errors?.[0]?.detail
      || error.response?.data?.errors?.[0]?.title
      || error.response?.data?.errors?.[0]?.message
      || error.message;
    result = {
      configured: flightProvider.getStatus().configured,
      provider: flightProvider.activeFlightProvider(),
      freshness: 'unavailable',
      offers: [],
      message: `Flight provider error: ${message}`
    };
  }
  await saveTrip(trip, userId, {
    travel: {
      criteria: result.search || criteria,
      flightCache: {
        ...result,
        offers: result.offers || []
      },
      selectedFlightId: (result.offers || []).some((offer) => offer.id === travel.selectedFlightId)
        ? travel.selectedFlightId
        : null
    }
  });
  return result;
}

function sameSearch(previous, next) {
  if (!previous || !next) return false;
  return previous.origin === next.origin
    && previous.destination === next.destination
    && previous.departureDate === next.departureDate
    && previous.returnDate === next.returnDate
    && Number(previous.adults) === Number(next.adults)
    && previous.travelClass === next.travelClass
    && previous.tripType === next.tripType;
}

async function selectFlight(tripId, userId, offerId) {
  const trip = await loadTrip(tripId, userId);
  const travel = travelState(trip);
  const offer = (travel.flightCache?.offers || []).find((item) => item.id === offerId);
  if (!offer) {
    const error = new Error('That flight is not in the current search results. Search again before selecting.');
    error.status = 400;
    throw error;
  }
  const updated = await saveTrip(trip, userId, { travel: { selectedFlightId: offerId } });
  return recompute(updated, userId, { withRoutes: false });
}

async function clearFlight(tripId, userId) {
  const trip = await loadTrip(tripId, userId);
  const updated = await saveTrip(trip, userId, { travel: { selectedFlightId: null } });
  return recompute(updated, userId, { withRoutes: false });
}

async function planRoutes(tripId, userId, input) {
  const trip = await loadTrip(tripId, userId);
  let result;
  try {
    result = await routesProvider.planJourney(input);
  } catch (error) {
    result = {
      configured: routesProvider.configured(),
      freshness: 'unavailable',
      options: [],
      message: error.response?.data?.error?.message || error.message
    };
  }
  const travel = travelState(trip);
  const chosen = result.options?.[0];
  const savedPlans = chosen
    ? [{
      ...chosen,
      dayIndex: input.dayIndex,
      date: input.date,
      afterActivityIndex: input.afterActivityIndex,
      origin: input.origin,
      destination: input.destination,
      selectedOptionId: chosen.id,
      options: result.options
    }]
    : (travel.routePlan || []);
  const updated = await saveTrip(trip, userId, {
    travel: {
      lastRouteSearch: result,
      routePlan: input.replaceExisting ? savedPlans : [...(travel.routePlan || []).filter((route) => route.date !== input.date || route.origin !== input.origin), ...savedPlans]
    }
  });
  return { result, ...(await recompute(updated, userId, { withRoutes: false })) };
}

async function selectRoute(tripId, userId, { date, origin, destination, optionId, dayIndex }) {
  const trip = await loadTrip(tripId, userId);
  const travel = travelState(trip);
  const existingRoute = (travel.routePlan || []).find((route) => (
    (!date || route.date === date)
    && (!origin || route.origin === origin)
    && (!destination || route.destination === destination)
  ));
  const candidates = [
    ...(travel.lastRouteSearch?.options || []),
    ...(existingRoute?.options || [])
  ];
  const option = candidates.find((item) => item.id === optionId);
  if (!option) {
    const error = new Error('That route is not in the saved search results. Plan the journey again.');
    error.status = 400;
    throw error;
  }
  const routeDate = date || existingRoute?.date || travel.lastRouteSearch?.departureTime?.slice(0, 10) || tripDates(trip).startDate;
  const routeOrigin = origin || existingRoute?.origin || travel.lastRouteSearch?.origin;
  const routeDestination = destination || existingRoute?.destination || travel.lastRouteSearch?.destination;
  const routeOptions = existingRoute?.options || travel.lastRouteSearch?.options || [];
  const routePlan = (travel.routePlan || []).filter((route) => !(route.date === routeDate && route.origin === routeOrigin && route.destination === routeDestination));
  routePlan.push({
    ...option,
    dayIndex: dayIndex ?? existingRoute?.dayIndex ?? null,
    date: routeDate,
    origin: routeOrigin,
    destination: routeDestination,
    selectedOptionId: optionId,
    options: routeOptions
  });
  const updated = await saveTrip(trip, userId, { travel: { routePlan } });
  return recompute(updated, userId, { withRoutes: false });
}

async function removeRoute(tripId, userId, { date, origin, destination }) {
  const trip = await loadTrip(tripId, userId);
  const travel = travelState(trip);
  const routePlan = (travel.routePlan || []).filter((route) => !(
    route.date === date && route.origin === origin && route.destination === destination
  ));
  const updated = await saveTrip(trip, userId, { travel: { routePlan } });
  return recompute(updated, userId, { withRoutes: false });
}

async function discoverRestaurants(tripId, userId, { refresh = false, maxPriceLevel = null } = {}) {
  const trip = await loadTrip(tripId, userId);
  const travel = travelState(trip);
  if (!refresh && freshCache(travel.restaurantCache)) {
    return {
      ...travel.restaurantCache,
      freshness: 'cached',
      message: `Cached restaurant results from ${travel.restaurantCache.fetchedAt}.`
    };
  }
  const diet = trip.preferences?.foodPreferences;
  const interests = trip.preferences?.foodInterests || [];
  const interpretation = await interpretFoodPreferences({
    destination: trip.destination,
    diet: typeof diet === 'string' ? diet : diet?.diet,
    interests
  });
  let result;
  try {
    result = await placesProvider.searchRestaurants({
      queries: interpretation.queries,
      locationText: [trip.destination?.city, trip.destination?.country].filter(Boolean).join(', '),
      locationBias: trip.destination?.lat ? { lat: trip.destination.lat, lng: trip.destination.lng } : null
    });
  } catch (error) {
    result = {
      configured: placesProvider.getStatus().configured,
      freshness: 'unavailable',
      places: [],
      message: error.message
    };
  }
  if (maxPriceLevel && result.places) {
    const rank = {
      PRICE_LEVEL_FREE: 0,
      PRICE_LEVEL_INEXPENSIVE: 1,
      PRICE_LEVEL_MODERATE: 2,
      PRICE_LEVEL_EXPENSIVE: 3,
      PRICE_LEVEL_VERY_EXPENSIVE: 4
    };
    result.places = result.places.filter((place) => {
      if (!place.priceLevel || rank[place.priceLevel] == null) return true;
      return rank[place.priceLevel] <= maxPriceLevel;
    });
    result.message = `${result.message || ''} Results were limited to the selected price level when the provider included one.`.trim();
  }
  result.interpretation = {
    source: interpretation.source,
    cuisineNotes: interpretation.cuisineNotes,
    aiUsed: interpretation.aiUsed === true
  };
  await saveTrip(trip, userId, { travel: { restaurantCache: result } });
  const updated = await loadTrip(tripId, userId);
  const recomputed = await recompute(updated, userId, { withRoutes: false });
  return { ...result, trip: recomputed.trip, budget: recomputed.budget };
}

async function updateBudget(tripId, userId, { total, currency, manual, regenerate }) {
  const trip = await loadTrip(tripId, userId);
  const nextTotal = total == null ? trip.budget?.total : Number(total);
  const duration = trip.duration || daysBetween(tripDates(trip).startDate, tripDates(trip).endDate);
  const updated = await saveTrip(trip, userId, {
    budget: {
      total: nextTotal,
      currency: currency || trip.budget?.currency || 'USD',
      per_day: duration ? Math.floor(nextTotal / duration) : trip.budget?.per_day
    },
    travel: {
      manualExpenses: {
        ...(travelState(trip).manualExpenses || {}),
        ...(manual || {})
      }
    }
  });
  if (regenerate) {
    const level = nextTotal < 1500 ? 1 : nextTotal < 5000 ? 2 : 4;
    await discoverRestaurants(tripId, userId, { refresh: true, maxPriceLevel: level });
    const latest = await loadTrip(tripId, userId);
    return recompute(latest, userId, { withRoutes: routesProvider.configured() });
  }
  return recompute(updated, userId, { withRoutes: false });
}

async function updateFoodPreferences(tripId, userId, { diet, interests, refresh = true }) {
  const trip = await loadTrip(tripId, userId);
  const nextPreferences = {
    ...(trip.preferences || {}),
    ...(diet ? { foodPreferences: diet } : {}),
    ...(Array.isArray(interests) ? { foodInterests: interests } : {})
  };
  await saveTrip(trip, userId, { preferences: nextPreferences });
  if (refresh) {
    return discoverRestaurants(tripId, userId, { refresh: true });
  }
  const updated = await loadTrip(tripId, userId);
  return recompute(updated, userId, { withRoutes: false });
}

async function addRestaurantToItinerary(tripId, userId, { placeId, dayIndex = 0, meal = 'lunch' }) {
  const trip = await loadTrip(tripId, userId);
  const travel = travelState(trip);
  const place = (travel.restaurantCache?.places || []).find((item) => item.id === placeId);
  if (!place) {
    const error = new Error('Restaurant not found in the current discovery results.');
    error.status = 400;
    throw error;
  }
  const itinerary = Array.isArray(trip.itinerary) ? trip.itinerary.map((day) => ({ ...day, activities: [...(day.activities || [])] })) : [];
  if (!itinerary[dayIndex]) {
    const error = new Error('Selected day does not exist in this trip itinerary.');
    error.status = 400;
    throw error;
  }
  const mealKey = ['breakfast', 'lunch', 'dinner', 'desserts'].includes(meal) ? meal : 'lunch';
  const time = MEAL_TIMES[mealKey];
  const open = isOpenAt(place.openingHours, itinerary[dayIndex].date, time);
  const amount = place.priceRange?.start && place.priceRange?.end
    ? Math.round(((place.priceRange.start.amount + place.priceRange.end.amount) / 2) * 100) / 100
    : null;
  itinerary[dayIndex].activities.push({
    time,
    activity: `${mealKey[0].toUpperCase()}${mealKey.slice(1)} at ${place.name}`,
    category: 'food',
    verified: true,
    userSelected: true,
    source: place.provider,
    placeId: place.id,
    priceStatus: amount == null ? 'unavailable' : 'provider_range',
    cost: amount,
    currency: place.priceRange?.start?.currency || place.priceRange?.end?.currency || trip.budget?.currency || 'USD',
    description: place.summary || 'Restaurant added by traveller from provider data.',
    openingHoursKnown: open,
    openingHoursNote: open === false
      ? 'Warning: provider hours indicate this place may be closed at the selected time.'
      : (open == null ? 'Opening hours were not provided by the source; please verify before visiting.' : null),
    location: {
      name: place.name,
      address: place.address || '',
      coordinates: place.location || null
    },
    mapsUrl: place.mapsUrl || null,
    rating: place.rating ?? null
  });
  const updated = await saveTrip(trip, userId, {
    itinerary,
    travel: {
      dismissedPlaceIds: (travel.dismissedPlaceIds || []).filter((id) => id !== place.id)
    }
  });
  return recompute(updated, userId, { withRoutes: false });
}

async function addCustomActivity(tripId, userId, { dayIndex = 0, time, activity, category = 'attraction', cost, locationName, locationAddress, description }) {
  const trip = await loadTrip(tripId, userId);
  if (!activity || !String(activity).trim()) {
    const error = new Error('Activity title is required.');
    error.status = 400;
    throw error;
  }
  const itinerary = Array.isArray(trip.itinerary) ? trip.itinerary.map((day) => ({ ...day, activities: [...(day.activities || [])] })) : [];
  if (!itinerary[dayIndex]) {
    const error = new Error('Selected day does not exist.');
    error.status = 400;
    throw error;
  }
  const numericCost = cost === '' || cost == null ? null : Number(cost);
  itinerary[dayIndex].activities.push({
    time: time || '10:00',
    activity: String(activity).trim(),
    category,
    cost: Number.isFinite(numericCost) ? numericCost : null,
    currency: trip.budget?.currency || 'USD',
    priceStatus: Number.isFinite(numericCost) ? 'user_estimate' : 'unavailable',
    source: 'user',
    verified: false,
    description: description ? String(description).trim() : 'Added by traveller.',
    location: {
      name: locationName ? String(locationName).trim() : String(activity).trim(),
      address: locationAddress ? String(locationAddress).trim() : ''
    }
  });
  const updated = await saveTrip(trip, userId, { itinerary });
  return recompute(updated, userId, { withRoutes: false });
}

async function updateActivity(tripId, userId, { dayIndex, activityIndex, patch = {} }) {
  const trip = await loadTrip(tripId, userId);
  const itinerary = Array.isArray(trip.itinerary) ? trip.itinerary.map((day) => ({ ...day, activities: [...(day.activities || [])] })) : [];
  const item = itinerary[dayIndex]?.activities?.[activityIndex];
  if (!item) {
    const error = new Error('Activity not found.');
    error.status = 400;
    throw error;
  }
  if (item.flightId) {
    const error = new Error('Flight entries cannot be edited directly. Change or clear your selected flight instead.');
    error.status = 400;
    throw error;
  }
  const numericCost = patch.cost === '' || patch.cost == null ? item.cost : Number(patch.cost);
  itinerary[dayIndex].activities[activityIndex] = {
    ...item,
    ...(patch.time ? { time: String(patch.time).trim() } : {}),
    ...(patch.activity ? { activity: String(patch.activity).trim() } : {}),
    ...(patch.description != null ? { description: String(patch.description).trim() } : {}),
    ...(patch.category ? { category: patch.category } : {}),
    cost: Number.isFinite(numericCost) ? numericCost : null,
    priceStatus: patch.cost !== undefined
      ? (Number.isFinite(numericCost) ? (patch.priceStatus === 'confirmed' ? 'confirmed' : 'user_estimate') : 'unavailable')
      : item.priceStatus
  };
  const updated = await saveTrip(trip, userId, { itinerary });
  return recompute(updated, userId, { withRoutes: false });
}

async function removeActivity(tripId, userId, { dayIndex, activityIndex }) {
  const trip = await loadTrip(tripId, userId);
  const day = (trip.itinerary || [])[dayIndex];
  const activity = day?.activities?.[activityIndex];
  if (!activity) {
    const error = new Error('Activity not found');
    error.status = 400;
    throw error;
  }
  const travel = travelState(trip);
  const patch = {};
  let itineraryPatch = null;
  if (activity.flightId) {
    patch.selectedFlightId = null;
  } else if (activity.userSelected && activity.placeId) {
    itineraryPatch = trip.itinerary.map((d, idx) => (
      idx === dayIndex
        ? { ...d, activities: d.activities.filter((_, aIdx) => aIdx !== activityIndex) }
        : d
    ));
  } else if (activity.placeId) {
    patch.dismissedPlaceIds = [...new Set([...(travel.dismissedPlaceIds || []), activity.placeId])];
  } else if (activity.category === 'transport' || activity.category === 'taxi') {
    patch.routePlan = (travel.routePlan || []).filter((route) => !(route.date === day.date && route.destination === activity.location?.address));
  } else {
    patch.dismissedActivityKeys = [...new Set([...(travel.dismissedActivityKeys || []), activityKey(day, activity)])];
  }
  const updated = await saveTrip(trip, userId, { travel: patch, ...(itineraryPatch ? { itinerary: itineraryPatch } : {}) });
  return recompute(updated, userId, { withRoutes: false });
}

async function dashboard(tripId, userId) {
  const trip = await loadTrip(tripId, userId);
  const travel = travelState(trip);
  const budget = travel && trip.budget?.summary
    ? trip.budget.summary
    : buildBudget(trip, travel, trip.itinerary || []);
  return {
    trip,
    budget,
    capabilities: listCapabilities(),
    travel: {
      flightSearch: travel.flightCache || null,
      selectedFlightId: travel.selectedFlightId || null,
      routes: travel.lastRouteSearch || null,
      routePlan: travel.routePlan || [],
      restaurants: travel.restaurantCache || null,
      foodPreferences: {
        diet: trip.preferences?.foodPreferences || null,
        interests: trip.preferences?.foodInterests || []
      },
      skippedActivities: travel.skippedActivities || []
    }
  };
}

module.exports = {
  searchFlights,
  selectFlight,
  clearFlight,
  planRoutes,
  selectRoute,
  removeRoute,
  discoverRestaurants,
  updateFoodPreferences,
  addRestaurantToItinerary,
  addCustomActivity,
  updateActivity,
  updateBudget,
  removeActivity,
  dashboard,
  recompute,
  listCapabilities,
  buildBudget
};
