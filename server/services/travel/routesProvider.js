const axios = require('axios');

const ROUTES_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';
const FIELD_MASK = [
  'routes.duration',
  'routes.distanceMeters',
  'routes.staticDuration',
  'routes.legs.duration',
  'routes.legs.distanceMeters',
  'routes.legs.steps.travelMode',
  'routes.legs.steps.distanceMeters',
  'routes.legs.steps.staticDuration',
  'routes.legs.steps.transitDetails',
  'routes.travelAdvisory.transitFare',
  'routes.localizedValues'
].join(',');

function configured() {
  return Boolean(process.env.GOOGLE_MAPS_API_KEY);
}

function getStatus() {
  return {
    label: 'Maps and public transportation routing',
    provider: configured() ? 'google_routes' : 'none',
    configured: configured(),
    notes: configured()
      ? 'Transit coverage depends on Google Routes in that region. Missing fares are left blank.'
      : 'Set GOOGLE_MAPS_API_KEY and enable the Routes API.'
  };
}

function parseGoogleDuration(duration) {
  if (!duration) return null;
  const seconds = Number(String(duration).replace('s', ''));
  if (!Number.isFinite(seconds)) return null;
  return Math.round(seconds / 60);
}

function formatMinutes(minutes) {
  if (minutes == null) return null;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours <= 0) return `${mins}m`;
  return `${hours}h ${mins}m`;
}

function moneyToAmount(money) {
  if (!money || (money.units == null && money.nanos == null)) return null;
  const units = Number(money.units || 0);
  const nanos = Number(money.nanos || 0) / 1e9;
  const amount = units + nanos;
  return Number.isFinite(amount) ? Math.round(amount * 100) / 100 : null;
}

function vehicleCategory(vehicleType = '', lineName = '') {
  const type = String(vehicleType).toUpperCase();
  const name = String(lineName).toLowerCase();
  if (name.includes('shuttle')) return 'airport_shuttle';
  if (type.includes('SUBWAY') || type.includes('METRO') || type === 'TRAM') return 'metro';
  if (type === 'BUS' || type === 'INTERCITY_BUS' || type === 'TROLLEYBUS') return 'bus';
  if (type.includes('HIGH_SPEED') || type.includes('LONG_DISTANCE')) return 'intercity_train';
  if (type.includes('COMMUTER') || type.includes('RAIL') || type.includes('TRAIN') || type === 'MONORAIL') return 'local_train';
  if (type === 'FERRY') return 'ferry';
  return 'public_transit';
}

function normalizeRoute(route, requestedMode) {
  const durationMinutes = parseGoogleDuration(route.duration);
  const fareAmount = moneyToAmount(route.travelAdvisory?.transitFare);
  const fareCurrency = route.travelAdvisory?.transitFare?.currencyCode || null;
  const steps = [];
  const stations = [];
  let transfers = 0;
  let transitSteps = 0;

  (route.legs || []).forEach((leg) => {
    (leg.steps || []).forEach((step) => {
      const transit = step.transitDetails;
      const line = transit?.transitLine;
      const vehicleType = line?.vehicle?.type || '';
      const lineName = line?.name || line?.nameShort || '';
      if (step.travelMode === 'TRANSIT') {
        transitSteps += 1;
        const departureStop = transit?.stopDetails?.departureStop?.name;
        const arrivalStop = transit?.stopDetails?.arrivalStop?.name;
        if (departureStop) stations.push(departureStop);
        if (arrivalStop) stations.push(arrivalStop);
        steps.push({
          mode: vehicleCategory(vehicleType, lineName),
          vehicleType: vehicleType || null,
          lineName: lineName || null,
          agency: line?.agencies?.[0]?.name || null,
          headsign: transit?.headsign || null,
          departureStop: departureStop || null,
          arrivalStop: arrivalStop || null,
          departureTime: transit?.stopDetails?.departureTime || null,
          arrivalTime: transit?.stopDetails?.arrivalTime || null,
          stopCount: transit?.stopCount ?? null,
          distanceMeters: step.distanceMeters ?? null,
          durationMinutes: parseGoogleDuration(step.staticDuration)
        });
      } else {
        steps.push({
          mode: step.travelMode === 'WALK' ? 'walking' : requestedMode === 'DRIVE' ? 'taxi' : String(step.travelMode || 'travel').toLowerCase(),
          vehicleType: step.travelMode || null,
          lineName: null,
          distanceMeters: step.distanceMeters ?? null,
          durationMinutes: parseGoogleDuration(step.staticDuration),
          departureStop: null,
          arrivalStop: null
        });
      }
    });
  });

  if (transitSteps > 0) transfers = transitSteps - 1;

  const firstTransit = steps.find((step) => step.departureTime);
  const lastTransit = [...steps].reverse().find((step) => step.arrivalTime);
  const category = requestedMode === 'WALK'
    ? 'walking'
    : requestedMode === 'DRIVE'
      ? 'taxi'
      : (steps.find((step) => step.mode && step.mode !== 'walking')?.mode || 'public_transit');

  return {
    id: `${requestedMode}-${durationMinutes}-${route.distanceMeters}-${transfers}-${fareAmount}`,
    requestedMode,
    transportationType: category,
    durationMinutes,
    durationText: route.localizedValues?.duration?.text || formatMinutes(durationMinutes),
    distanceMeters: route.distanceMeters ?? null,
    distanceText: route.localizedValues?.distance?.text || (route.distanceMeters != null ? `${(route.distanceMeters / 1000).toFixed(1)} km` : null),
    transfers,
    departureTime: firstTransit?.departureTime || null,
    arrivalTime: lastTransit?.arrivalTime || null,
    fare: fareAmount == null ? null : {
      amount: fareAmount,
      currency: fareCurrency,
      priceStatus: 'live_quote'
    },
    fareNote: fareAmount == null
      ? (requestedMode === 'DRIVE'
        ? 'Taxi fare is not provided by the Routes API. No fare was estimated.'
        : 'The provider did not return a fare for this route.')
      : null,
    stations: [...new Set(stations)],
    steps,
    source: 'google_routes',
    freshness: 'live'
  };
}

async function computeMode(origin, destination, mode, departureTime, routingPreference) {
  const body = {
    origin: { address: origin },
    destination: { address: destination },
    travelMode: mode,
    computeAlternativeRoutes: mode === 'TRANSIT',
    languageCode: 'en'
  };
  if (departureTime) body.departureTime = departureTime;
  if (mode === 'TRANSIT') {
    body.transitPreferences = routingPreference
      ? { routingPreference }
      : { allowedTravelModes: ['BUS', 'SUBWAY', 'TRAIN', 'LIGHT_RAIL', 'RAIL'] };
  }
  const response = await axios.post(ROUTES_URL, body, {
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY,
      'X-Goog-FieldMask': FIELD_MASK
    },
    timeout: 20000,
    validateStatus: () => true
  });
  if (response.status >= 400) {
    const message = response.data?.error?.message || `Routes API returned ${response.status} for ${mode}.`;
    return { mode, routes: [], error: message };
  }
  return {
    mode,
    routes: (response.data.routes || []).map((route) => normalizeRoute(route, mode)),
    error: null
  };
}

function pickFastest(routes) {
  return [...routes].sort((a, b) => (a.durationMinutes ?? Infinity) - (b.durationMinutes ?? Infinity))[0] || null;
}

function pickCheapest(routes) {
  const priced = routes.filter((route) => route.fare && typeof route.fare.amount === 'number');
  if (!priced.length) return null;
  return priced.sort((a, b) => a.fare.amount - b.fare.amount)[0];
}

function pickConvenient(routes) {
  return [...routes].sort((a, b) => {
    const transferDiff = (a.transfers ?? 99) - (b.transfers ?? 99);
    if (transferDiff !== 0) return transferDiff;
    const walkA = (a.steps || []).filter((step) => step.mode === 'walking').reduce((sum, step) => sum + (step.distanceMeters || 0), 0);
    const walkB = (b.steps || []).filter((step) => step.mode === 'walking').reduce((sum, step) => sum + (step.distanceMeters || 0), 0);
    return walkA - walkB;
  })[0] || null;
}

async function planJourney({ origin, destination, departureTime }) {
  if (!configured()) {
    return {
      configured: false,
      provider: null,
      freshness: 'unavailable',
      options: [],
      message: 'Public transportation routing is not configured. Set GOOGLE_MAPS_API_KEY and enable the Routes API. No sample routes are shown.'
    };
  }
  if (!origin || !destination) {
    return {
      configured: true,
      provider: 'google_routes',
      freshness: 'unavailable',
      options: [],
      invalid: true,
      message: 'A starting location and destination are required.'
    };
  }

  const when = departureTime || new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const calls = await Promise.all([
    computeMode(origin, destination, 'TRANSIT', when).catch((error) => ({ mode: 'TRANSIT', routes: [], error: error.message })),
    computeMode(origin, destination, 'WALK', when).catch((error) => ({ mode: 'WALK', routes: [], error: error.message })),
    computeMode(origin, destination, 'DRIVE', when).catch((error) => ({ mode: 'DRIVE', routes: [], error: error.message }))
  ]);

  const routes = calls.flatMap((result) => result.routes || []);
  const modeStatus = calls.map((result) => ({
    mode: result.mode,
    resultCount: result.routes?.length || 0,
    error: result.error || null
  }));

  if (!routes.length) {
    return {
      configured: true,
      provider: 'google_routes',
      freshness: 'unavailable',
      fetchedAt: new Date().toISOString(),
      origin,
      destination,
      departureTime: when,
      options: [],
      modeStatus,
      message: 'Google Routes did not return a route. Transit data is not available for every city, and the service may be outside operating hours.'
    };
  }

  const fastest = pickFastest(routes);
  const cheapest = pickCheapest(routes);
  const convenient = pickConvenient(routes.filter((route) => route.requestedMode !== 'DRIVE'));
  const chosen = new Map();
  const add = (label, route) => {
    if (!route) return;
    const existing = chosen.get(route.id);
    if (existing) {
      existing.labels.push(label);
      return;
    }
    chosen.set(route.id, { ...route, labels: [label], label });
  };
  add('fastest', fastest);
  add('cheapest', cheapest);
  add('most_convenient', convenient || fastest);

  const unavailableLabels = [];
  if (!cheapest) {
    unavailableLabels.push({
      label: 'cheapest',
      reason: 'None of the returned routes included a fare, so a cheapest option was not ranked.'
    });
  }

  const shuttleReturned = routes.some((route) => (route.steps || []).some((step) => step.mode === 'airport_shuttle'));

  return {
    configured: true,
    provider: 'google_routes',
    freshness: 'live',
    fetchedAt: new Date().toISOString(),
    origin,
    destination,
    departureTime: when,
    options: [...chosen.values()],
    unavailableLabels,
    modeStatus,
    coverageNotes: [
      shuttleReturned
        ? 'At least one returned transit line was identified as a shuttle from its provider name.'
        : 'No airport-shuttle line was identified in the provider response.',
      'Bus, metro, and train types come from the transit vehicle type returned by Google.',
      'Taxi is represented by a driving route. A taxi price is not invented when the API omits a fare.'
    ],
    message: 'Live routes from Google Routes. Fares appear only when the provider supplies them.'
  };
}

module.exports = {
  getStatus,
  planJourney,
  configured,
  parseGoogleDuration,
  moneyToAmount,
  vehicleCategory,
  pickFastest,
  pickCheapest,
  pickConvenient
};
