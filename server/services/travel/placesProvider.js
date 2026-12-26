const axios = require('axios');

const SEARCH_URL = 'https://places.googleapis.com/v1/places:searchText';
const FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.location',
  'places.rating',
  'places.userRatingCount',
  'places.regularOpeningHours',
  'places.currentOpeningHours',
  'places.priceLevel',
  'places.priceRange',
  'places.photos',
  'places.googleMapsUri',
  'places.editorialSummary',
  'places.primaryTypeDisplayName',
  'places.servesBreakfast',
  'places.servesLunch',
  'places.servesDinner',
  'places.servesDessert',
  'places.servesVegetarianFood',
  'places.servesCoffee',
  'places.reviews'
].join(',');

const PRICE_LABELS = {
  PRICE_LEVEL_FREE: 'Free',
  PRICE_LEVEL_INEXPENSIVE: 'Inexpensive',
  PRICE_LEVEL_MODERATE: 'Moderate',
  PRICE_LEVEL_EXPENSIVE: 'Expensive',
  PRICE_LEVEL_VERY_EXPENSIVE: 'Very expensive'
};

function googleConfigured() {
  return Boolean(process.env.GOOGLE_MAPS_API_KEY);
}

function serpConfigured() {
  return Boolean(process.env.SERPAPI_API_KEY);
}

function getStatus() {
  const provider = googleConfigured() ? 'google_places' : serpConfigured() ? 'serpapi' : 'none';
  return {
    label: 'Restaurant and place discovery',
    provider,
    configured: provider !== 'none',
    notes: provider === 'none'
      ? 'Set GOOGLE_MAPS_API_KEY (Places API New) or SERPAPI_API_KEY. Restaurant facts are not filled in when both are missing.'
      : 'Ratings, hours, photos, and prices are shown only when the provider returns them.'
  };
}

function money(value) {
  if (!value || value.units == null) return null;
  const amount = Number(value.units) + (Number(value.nanos || 0) / 1e9);
  return Number.isFinite(amount) ? { amount, currency: value.currencyCode || null } : null;
}

function normalizeGooglePlace(place, meta) {
  const start = money(place.priceRange?.startPrice);
  const end = money(place.priceRange?.endPrice);
  const photos = (place.photos || []).slice(0, 4).map((photo) => ({
    name: photo.name,
    proxyPath: `/api/travel/places/photo?name=${encodeURIComponent(photo.name)}`,
    widthPx: photo.widthPx || null,
    heightPx: photo.heightPx || null,
    attributions: (photo.authorAttributions || []).map((author) => ({
      displayName: author.displayName || null,
      uri: author.uri || null
    }))
  }));
  const reviews = (place.reviews || []).slice(0, 3).map((review) => ({
    rating: typeof review.rating === 'number' ? review.rating : null,
    text: review.text?.text || review.originalText?.text || null,
    relativeTime: review.relativePublishTimeDescription || null,
    author: review.authorAttribution?.displayName || null
  })).filter((review) => review.text || review.rating != null);

  return {
    id: place.id,
    provider: 'google_places',
    name: place.displayName?.text || null,
    primaryType: place.primaryTypeDisplayName?.text || null,
    address: place.formattedAddress || null,
    location: place.location
      ? { lat: place.location.latitude, lng: place.location.longitude }
      : null,
    rating: typeof place.rating === 'number' ? place.rating : null,
    reviewCount: typeof place.userRatingCount === 'number' ? place.userRatingCount : null,
    reviews: reviews.length ? reviews : null,
    priceLevel: place.priceLevel || null,
    priceLevelLabel: PRICE_LABELS[place.priceLevel] || null,
    priceRange: start || end ? { start, end, priceStatus: 'provider_range' } : null,
    averagePriceNote: start || end
      ? 'Price range published by the places provider.'
      : 'Average menu price was not provided. Price level is shown only when the provider sends it.',
    openingHours: place.regularOpeningHours
      ? {
        weekdayDescriptions: place.regularOpeningHours.weekdayDescriptions || null,
        periods: place.regularOpeningHours.periods || null
      }
      : null,
    openNow: typeof place.currentOpeningHours?.openNow === 'boolean' ? place.currentOpeningHours.openNow : null,
    summary: place.editorialSummary?.text || null,
    popularDishes: null,
    popularDishesNote: 'A dish list was not provided by the places provider.',
    photos,
    mapsUrl: place.googleMapsUri || null,
    mealFlags: {
      breakfast: place.servesBreakfast ?? null,
      lunch: place.servesLunch ?? null,
      dinner: place.servesDinner ?? null,
      dessert: place.servesDessert ?? null,
      vegetarian: place.servesVegetarianFood ?? null,
      coffee: place.servesCoffee ?? null
    },
    mealQuery: meta.mealQuery || null,
    interest: meta.interest || null,
    freshness: 'live'
  };
}

async function searchGoogle(textQuery, locationBias) {
  const body = { textQuery, pageSize: 8 };
  if (locationBias?.lat != null && locationBias?.lng != null) {
    body.locationBias = {
      circle: {
        center: { latitude: Number(locationBias.lat), longitude: Number(locationBias.lng) },
        radius: 5000
      }
    };
  }
  const response = await axios.post(SEARCH_URL, body, {
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY,
      'X-Goog-FieldMask': FIELD_MASK
    },
    timeout: 20000,
    validateStatus: () => true
  });
  if (response.status >= 400) {
    const message = response.data?.error?.message || `Places API returned ${response.status}.`;
    throw new Error(message);
  }
  return response.data.places || [];
}

async function searchSerp(textQuery, locationText) {
  const response = await axios.get('https://serpapi.com/search.json', {
    params: {
      engine: 'google_maps',
      q: locationText ? `${textQuery} in ${locationText}` : textQuery,
      api_key: process.env.SERPAPI_API_KEY,
      type: 'search'
    },
    timeout: 20000
  });
  if (response.data.error) throw new Error(response.data.error);
  return (response.data.local_results || []).slice(0, 8).map((place) => ({
    id: place.place_id || place.data_id || place.title,
    provider: 'serpapi',
    name: place.title || null,
    primaryType: place.type || null,
    address: place.address || null,
    location: place.gps_coordinates
      ? { lat: place.gps_coordinates.latitude, lng: place.gps_coordinates.longitude }
      : null,
    rating: typeof place.rating === 'number' ? place.rating : null,
    reviewCount: typeof place.reviews === 'number' ? place.reviews : null,
    reviews: place.user_review ? [{ rating: null, text: place.user_review, relativeTime: null, author: null }] : null,
    priceLevel: null,
    priceLevelLabel: typeof place.price === 'string' ? place.price : null,
    priceRange: null,
    averagePriceNote: place.price
      ? 'Price text returned by the maps search provider.'
      : 'Average menu price was not provided.',
    openingHours: place.operating_hours
      ? { weekdayDescriptions: Object.entries(place.operating_hours).map(([day, hours]) => `${day}: ${hours}`), periods: null }
      : (place.hours ? { weekdayDescriptions: [String(place.hours)], periods: null } : null),
    openNow: typeof place.open_state === 'string' ? /open/i.test(place.open_state) : null,
    summary: place.description || null,
    popularDishes: null,
    popularDishesNote: 'A dish list was not provided by the maps search provider.',
    photos: place.thumbnail ? [{ name: null, proxyPath: place.thumbnail, attributions: [] }] : [],
    mapsUrl: place.place_id
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.title || '')}&query_place_id=${place.place_id}`
      : null,
    mealFlags: {
      breakfast: null,
      lunch: null,
      dinner: null,
      dessert: null,
      vegetarian: null,
      coffee: null
    },
    freshness: 'live'
  }));
}

async function searchRestaurants({ queries, locationText, locationBias }) {
  const provider = googleConfigured() ? 'google_places' : serpConfigured() ? 'serpapi' : null;
  if (!provider) {
    return {
      configured: false,
      provider: null,
      freshness: 'unavailable',
      places: [],
      message: 'Restaurant search is not configured. Add a Google Places or SerpAPI key. No sample restaurants are shown.'
    };
  }
  const list = (queries || []).map((item) => (typeof item === 'string' ? { query: item } : item)).filter((item) => item.query);
  if (!list.length) {
    return {
      configured: true,
      provider,
      freshness: 'unavailable',
      places: [],
      invalid: true,
      message: 'At least one restaurant search query is required.'
    };
  }

  const seen = new Set();
  const places = [];
  const errors = [];
  for (const item of list.slice(0, 6)) {
    try {
      const batch = provider === 'google_places'
        ? (await searchGoogle(
          locationText && !item.query.toLowerCase().includes(locationText.toLowerCase())
            ? `${item.query} in ${locationText}`
            : item.query,
          locationBias
        )).map((place) => normalizeGooglePlace(place, item))
        : (await searchSerp(item.query, locationText)).map((place) => ({
          ...place,
          mealQuery: item.mealQuery || null,
          interest: item.interest || null
        }));
      batch.forEach((place) => {
        if (!place.id || seen.has(place.id)) return;
        seen.add(place.id);
        places.push(place);
      });
    } catch (error) {
      errors.push(error.message);
    }
  }

  return {
    configured: true,
    provider,
    freshness: places.length ? 'live' : 'unavailable',
    fetchedAt: new Date().toISOString(),
    places,
    message: places.length
      ? `Restaurant details from ${provider === 'google_places' ? 'Google Places' : 'SerpAPI'}. Missing ratings, menus, and hours are left blank.`
      : (errors[0] || 'The restaurant provider returned no places.'),
    errors
  };
}

async function fetchPhoto(name) {
  if (!googleConfigured()) {
    const error = new Error('Google Places photos are not configured.');
    error.status = 503;
    throw error;
  }
  if (!name || !/^places\/[^/]+\/photos\/[^/]+$/.test(name)) {
    const error = new Error('Invalid photo reference.');
    error.status = 400;
    throw error;
  }
  const response = await axios.get(`https://places.googleapis.com/v1/${name}/media`, {
    params: { maxHeightPx: 480, skipHttpRedirect: true },
    headers: { 'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY },
    timeout: 20000,
    validateStatus: () => true
  });
  if (response.status >= 400) {
    const error = new Error('Photo could not be loaded from Google Places.');
    error.status = response.status;
    throw error;
  }
  return response.data?.photoUri || null;
}

module.exports = {
  getStatus,
  searchRestaurants,
  fetchPhoto,
  googleConfigured,
  PRICE_LABELS
};
