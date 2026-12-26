const axios = require('axios');

const AMADEUS_HOSTS = {
  test: 'https://test.api.amadeus.com',
  production: 'https://api.amadeus.com'
};

const CABIN_CLASSES = ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST'];

let amadeusToken = null;

function amadeusConfigured() {
  return Boolean(process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET);
}

function duffelConfigured() {
  return Boolean(process.env.DUFFEL_API_TOKEN);
}

function activeFlightProvider() {
  const requested = (process.env.FLIGHT_PROVIDER || '').toLowerCase();
  if (requested === 'duffel' && duffelConfigured()) return 'duffel';
  if (requested === 'amadeus' && amadeusConfigured()) return 'amadeus';
  if (amadeusConfigured()) return 'amadeus';
  if (duffelConfigured()) return 'duffel';
  return null;
}

function getStatus() {
  const provider = activeFlightProvider();
  return {
    label: 'Flight search',
    provider: provider || 'none',
    configured: Boolean(provider),
    booking: false,
    accepts: ['amadeus', 'duffel'],
    notes: provider
      ? 'Search quotes only. Selecting a flight does not book a ticket.'
      : 'Set AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET, or DUFFEL_API_TOKEN.'
  };
}

function unavailable(message) {
  return {
    configured: false,
    provider: null,
    freshness: 'unavailable',
    bookingStatus: 'not_booked',
    offers: [],
    message
  };
}

function parseIsoDuration(iso = '') {
  const match = String(iso).match(/P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/);
  if (!match) return null;
  return (Number(match[1] || 0) * 1440) + (Number(match[2] || 0) * 60) + Number(match[3] || 0);
}

function formatMinutes(minutes) {
  if (minutes == null || Number.isNaN(minutes)) return null;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours <= 0) return `${mins}m`;
  return `${hours}h ${mins}m`;
}

function airlineLogoUrl(code) {
  if (!code || !/^[A-Z0-9]{2}$/i.test(code)) return null;
  return `https://images.kiwi.com/airlines/64/${code.toUpperCase()}.png`;
}

function externalFlightSearchLink({ origin, destination, departureDate, returnDate }) {
  const params = new URLSearchParams({
    hl: 'en',
    curr: 'USD'
  });
  const q = returnDate
    ? `Flights from ${origin} to ${destination} on ${departureDate} through ${returnDate}`
    : `One way flights from ${origin} to ${destination} on ${departureDate}`;
  params.set('q', q);
  return `https://www.google.com/travel/flights?${params.toString()}`;
}

function layoverBetween(previous, next) {
  const start = new Date(previous.arrival.at).getTime();
  const end = new Date(next.departure.at).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  const durationMinutes = Math.round((end - start) / 60000);
  return {
    airport: previous.arrival.iataCode,
    city: previous.arrival.city || null,
    durationMinutes,
    durationText: formatMinutes(durationMinutes)
  };
}

function normalizeAmadeusOffer(offer, dictionaries, search) {
  const carriers = dictionaries?.carriers || {};
  const locations = dictionaries?.locations || {};
  const pricedFor = Number(search.adults) || 1;

  const itineraries = (offer.itineraries || []).map((itinerary, index) => {
    const segments = (itinerary.segments || []).map((segment) => {
      const code = segment.carrierCode;
      const departureCity = locations[segment.departure?.iataCode]?.cityCode || null;
      const arrivalCity = locations[segment.arrival?.iataCode]?.cityCode || null;
      return {
        id: segment.id,
        flightNumber: `${code || ''}${segment.number || ''}`,
        airlineCode: code || null,
        airlineName: carriers[code] || code || 'Unknown airline',
        logoUrl: airlineLogoUrl(code),
        logoSource: code ? 'iata_logo_lookup' : null,
        departure: {
          at: segment.departure?.at || null,
          iata: segment.departure?.iataCode || null,
          terminal: segment.departure?.terminal || null,
          city: departureCity
        },
        arrival: {
          at: segment.arrival?.at || null,
          iata: segment.arrival?.iataCode || null,
          terminal: segment.arrival?.terminal || null,
          city: arrivalCity
        },
        durationMinutes: parseIsoDuration(segment.duration),
        durationText: formatMinutes(parseIsoDuration(segment.duration)),
        stops: segment.numberOfStops ?? 0
      };
    });

    const layovers = [];
    for (let i = 0; i < segments.length - 1; i += 1) {
      const layover = layoverBetween(itinerary.segments[i], itinerary.segments[i + 1]);
      if (layover) layovers.push(layover);
    }

    const durationMinutes = parseIsoDuration(itinerary.duration);
    return {
      direction: index === 0 ? 'outbound' : 'return',
      durationMinutes,
      durationText: formatMinutes(durationMinutes),
      segments,
      layovers,
      stops: Math.max(segments.length - 1, 0)
    };
  });

  const baggage = [];
  const fareNotes = [];
  (offer.travelerPricings || []).forEach((traveler) => {
    (traveler.fareDetailsBySegment || []).forEach((fare) => {
      if (fare.includedCheckedBags || fare.includedCabinBags) {
        baggage.push({
          segmentId: fare.segmentId,
          cabin: fare.cabin || null,
          checked: fare.includedCheckedBags || null,
          cabinBags: fare.includedCabinBags || null
        });
      }
      (fare.amenities || []).forEach((amenity) => {
        if (amenity?.description) {
          fareNotes.push({
            description: amenity.description,
            isChargeable: amenity.isChargeable ?? null,
            type: amenity.amenityType || null
          });
        }
      });
    });
  });

  const amount = offer.price?.grandTotal != null ? Number(offer.price.grandTotal) : null;
  const airlines = [];
  itineraries.forEach((itinerary) => {
    itinerary.segments.forEach((segment) => {
      if (!airlines.some((airline) => airline.code === segment.airlineCode)) {
        airlines.push({
          code: segment.airlineCode,
          name: segment.airlineName,
          logoUrl: segment.logoUrl
        });
      }
    });
  });

  const totalDuration = itineraries.reduce((sum, item) => sum + (item.durationMinutes || 0), 0);

  return {
    id: offer.id,
    provider: 'amadeus',
    freshness: 'live',
    bookingStatus: 'not_booked',
    price: {
      amount: Number.isFinite(amount) ? amount : null,
      currency: offer.price?.currency || search.currency || 'USD',
      priceStatus: Number.isFinite(amount) ? 'live_quote' : 'unavailable',
      pricedForPassengers: pricedFor,
      perTraveler: Number.isFinite(amount) && pricedFor > 0
        ? Math.round((amount / pricedFor) * 100) / 100
        : null,
      perTravelerNote: 'Divided from the quoted total. This is not a separate published fare.'
    },
    airlines,
    itineraries,
    totalDurationMinutes: totalDuration,
    baggage: baggage.length ? baggage : null,
    baggageNote: baggage.length ? null : 'Baggage allowance was not included in this offer.',
    fareConditions: {
      fareTypes: offer.pricingOptions?.fareType || [],
      refundable: null,
      lastTicketingDate: offer.lastTicketingDate || offer.lastTicketingDateTime || null,
      amenities: fareNotes
    },
    fareConditionsNote: 'Refund rules are shown only when the provider includes them. Search results are not a booking.',
    bookingLink: {
      url: externalFlightSearchLink(search),
      label: 'Open matching search on Google Flights',
      kind: 'external_search'
    }
  };
}

function normalizeDuffelOffer(offer, search) {
  const slices = (offer.slices || []).map((slice, index) => {
    const segments = (slice.segments || []).map((segment) => {
      const code = segment.marketing_carrier?.iata_code || segment.operating_carrier?.iata_code || null;
      const name = segment.marketing_carrier?.name || segment.operating_carrier?.name || code || 'Unknown airline';
      return {
        id: segment.id,
        flightNumber: `${code || ''}${segment.marketing_carrier_flight_number || ''}`,
        airlineCode: code,
        airlineName: name,
        logoUrl: segment.marketing_carrier?.logo_symbol_url || airlineLogoUrl(code),
        logoSource: segment.marketing_carrier?.logo_symbol_url ? 'duffel' : 'iata_logo_lookup',
        departure: {
          at: segment.departing_at || null,
          iata: segment.origin?.iata_code || null,
          terminal: segment.origin_terminal || null,
          city: segment.origin?.city_name || null
        },
        arrival: {
          at: segment.arriving_at || null,
          iata: segment.destination?.iata_code || null,
          terminal: segment.destination_terminal || null,
          city: segment.destination?.city_name || null
        },
        durationMinutes: parseIsoDuration(segment.duration),
        durationText: formatMinutes(parseIsoDuration(segment.duration)),
        stops: 0
      };
    });
    const layovers = [];
    for (let i = 0; i < segments.length - 1; i += 1) {
      const layover = layoverBetween(
        { arrival: { at: segments[i].arrival.at, iataCode: segments[i].arrival.iata, city: segments[i].arrival.city } },
        { departure: { at: segments[i + 1].departure.at } }
      );
      if (layover) layovers.push(layover);
    }
    const durationMinutes = parseIsoDuration(slice.duration);
    return {
      direction: index === 0 ? 'outbound' : 'return',
      durationMinutes,
      durationText: formatMinutes(durationMinutes),
      segments,
      layovers,
      stops: Math.max(segments.length - 1, 0)
    };
  });

  const amount = offer.total_amount != null ? Number(offer.total_amount) : null;
  const pricedFor = Number(search.adults) || 1;
  const airlines = [];
  slices.forEach((slice) => {
    slice.segments.forEach((segment) => {
      if (!airlines.some((airline) => airline.code === segment.airlineCode)) {
        airlines.push({ code: segment.airlineCode, name: segment.airlineName, logoUrl: segment.logoUrl });
      }
    });
  });

  const conditions = offer.conditions || {};
  const duffelBaggage = [];
  (offer.slices || []).forEach((slice) => {
    (slice.segments || []).forEach((segment) => {
      (segment.passengers || []).forEach((pax) => {
        if (Array.isArray(pax.baggages) && pax.baggages.length) {
          duffelBaggage.push({
            segmentId: segment.id,
            cabin: pax.cabin_class_marketing_name || pax.cabin_class || null,
            checked: pax.baggages.filter((b) => b.type === 'checked').reduce((sum, b) => ({ quantity: sum.quantity + (b.quantity || 0) }), { quantity: 0 }),
            cabinBags: pax.baggages.filter((b) => b.type === 'carry_on').reduce((sum, b) => ({ quantity: sum.quantity + (b.quantity || 0) }), { quantity: 0 })
          });
        }
      });
    });
  });

  return {
    id: offer.id,
    provider: 'duffel',
    freshness: 'live',
    bookingStatus: 'not_booked',
    price: {
      amount: Number.isFinite(amount) ? amount : null,
      currency: offer.total_currency || search.currency || 'USD',
      priceStatus: Number.isFinite(amount) ? 'live_quote' : 'unavailable',
      pricedForPassengers: pricedFor,
      perTraveler: Number.isFinite(amount) && pricedFor > 0
        ? Math.round((amount / pricedFor) * 100) / 100
        : null,
      perTravelerNote: 'Divided from the quoted total. This is not a separate published fare.'
    },
    airlines,
    itineraries: slices,
    totalDurationMinutes: slices.reduce((sum, item) => sum + (item.durationMinutes || 0), 0),
    baggage: duffelBaggage.length ? duffelBaggage : null,
    baggageNote: duffelBaggage.length ? null : 'Baggage allowance was not included in this offer.',
    fareConditions: {
      refundable: conditions.refund_before_departure ? conditions.refund_before_departure.allowed : null,
      changeable: conditions.change_before_departure ? conditions.change_before_departure.allowed : null,
      amenities: []
    },
    fareConditionsNote: 'Selecting this result does not create a Duffel order.',
    bookingLink: {
      url: externalFlightSearchLink(search),
      label: 'Open matching search on Google Flights',
      kind: 'external_search'
    }
  };
}

async function getAmadeusToken() {
  if (amadeusToken && amadeusToken.expiresAt > Date.now() + 15000) {
    return amadeusToken.accessToken;
  }
  const host = AMADEUS_HOSTS[process.env.AMADEUS_ENV === 'production' ? 'production' : 'test'];
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: process.env.AMADEUS_CLIENT_ID,
    client_secret: process.env.AMADEUS_CLIENT_SECRET
  });
  const response = await axios.post(`${host}/v1/security/oauth2/token`, body.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  });
  amadeusToken = {
    accessToken: response.data.access_token,
    expiresAt: Date.now() + (Number(response.data.expires_in || 300) * 1000)
  };
  return amadeusToken.accessToken;
}

function amadeusHost() {
  return AMADEUS_HOSTS[process.env.AMADEUS_ENV === 'production' ? 'production' : 'test'];
}

function validateSearch(input) {
  const origin = String(input.origin || '').trim().toUpperCase();
  const destination = String(input.destination || '').trim().toUpperCase();
  const departureDate = input.departureDate;
  const tripType = input.tripType === 'one_way' ? 'one_way' : 'round_trip';
  const travelClass = CABIN_CLASSES.includes(input.travelClass) ? input.travelClass : 'ECONOMY';
  const adults = Math.min(Math.max(parseInt(input.adults, 10) || 1, 1), 9);
  if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(destination)) {
    return { error: 'Origin and destination must be 3-letter IATA airport or city codes.' };
  }
  if (!departureDate || !/^\d{4}-\d{2}-\d{2}$/.test(departureDate)) {
    return { error: 'Departure date must be YYYY-MM-DD.' };
  }
  if (tripType === 'round_trip') {
    if (!input.returnDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.returnDate)) {
      return { error: 'Return date is required for a round trip.' };
    }
    if (input.returnDate < departureDate) {
      return { error: 'Return date must be on or after the departure date.' };
    }
  }
  const currency = String(input.currency || 'USD').trim().toUpperCase();
  return {
    value: {
      origin,
      destination,
      departureDate,
      returnDate: tripType === 'round_trip' ? input.returnDate : null,
      adults,
      travelClass,
      tripType,
      currency: /^[A-Z]{3}$/.test(currency) ? currency : 'USD',
      originCity: input.originCity || null,
      destinationCity: input.destinationCity || null
    }
  };
}

async function searchAirports(keyword) {
  if (!amadeusConfigured()) {
    return {
      configured: false,
      airports: [],
      message: 'Airport lookup requires Amadeus credentials. Enter a 3-letter IATA code directly.'
    };
  }
  const term = String(keyword || '').trim();
  if (term.length < 2) {
    return { configured: true, airports: [], message: 'Enter at least 2 characters.' };
  }
  const token = await getAmadeusToken();
  const response = await axios.get(`${amadeusHost()}/v1/reference-data/locations`, {
    headers: { Authorization: `Bearer ${token}` },
    params: {
      subType: 'AIRPORT,CITY',
      keyword: term,
      'page[limit]': 8
    }
  });
  const airports = (response.data.data || []).map((place) => ({
    code: place.iataCode,
    name: place.name,
    city: place.address?.cityName || null,
    country: place.address?.countryName || null,
    subType: place.subType
  })).filter((place) => place.code);
  return { configured: true, provider: 'amadeus', freshness: 'live', airports };
}

async function searchFlights(input) {
  const provider = activeFlightProvider();
  if (!provider) {
    return unavailable('Flight search is not configured. Add Amadeus or Duffel credentials on the server. No sample flights are shown.');
  }
  const validated = validateSearch(input);
  if (validated.error) {
    return { configured: true, provider, freshness: 'unavailable', offers: [], message: validated.error, invalid: true };
  }
  const search = validated.value;

  if (provider === 'amadeus') {
    const token = await getAmadeusToken();
    const params = {
      originLocationCode: search.origin,
      destinationLocationCode: search.destination,
      departureDate: search.departureDate,
      adults: search.adults,
      travelClass: search.travelClass,
      currencyCode: search.currency,
      max: 20
    };
    if (search.returnDate) params.returnDate = search.returnDate;
    const response = await axios.get(`${amadeusHost()}/v2/shopping/flight-offers`, {
      headers: { Authorization: `Bearer ${token}` },
      params
    });
    const offers = (response.data.data || []).map((offer) => normalizeAmadeusOffer(offer, response.data.dictionaries, search));
    return {
      configured: true,
      provider: 'amadeus',
      environment: process.env.AMADEUS_ENV === 'production' ? 'production' : 'test',
      freshness: 'live',
      fetchedAt: new Date().toISOString(),
      bookingStatus: 'not_booked',
      search,
      offers,
      message: offers.length
        ? 'Live flight quotes from Amadeus. These are search results, not booked tickets.'
        : 'Amadeus returned no offers for this search.'
    };
  }

  const slices = [{
    origin: search.origin,
    destination: search.destination,
    departure_date: search.departureDate
  }];
  if (search.returnDate) {
    slices.push({
      origin: search.destination,
      destination: search.origin,
      departure_date: search.returnDate
    });
  }
  const cabin = {
    ECONOMY: 'economy',
    PREMIUM_ECONOMY: 'premium_economy',
    BUSINESS: 'business',
    FIRST: 'first'
  }[search.travelClass];
  const response = await axios.post('https://api.duffel.com/air/offer_requests?return_offers=true', {
    data: {
      slices,
      passengers: Array.from({ length: search.adults }, () => ({ type: 'adult' })),
      cabin_class: cabin
    }
  }, {
    headers: {
      Authorization: `Bearer ${process.env.DUFFEL_API_TOKEN}`,
      'Duffel-Version': 'v2',
      'Content-Type': 'application/json'
    }
  });
  const offers = (response.data?.data?.offers || []).slice(0, 20).map((offer) => normalizeDuffelOffer(offer, search));
  return {
    configured: true,
    provider: 'duffel',
    freshness: 'live',
    fetchedAt: new Date().toISOString(),
    bookingStatus: 'not_booked',
    search,
    offers,
    message: offers.length
      ? 'Live flight quotes from Duffel. Creating an order is not part of this search.'
      : 'Duffel returned no offers for this search.'
  };
}

module.exports = {
  getStatus,
  searchFlights,
  searchAirports,
  activeFlightProvider,
  parseIsoDuration,
  formatMinutes,
  normalizeAmadeusOffer,
  validateSearch,
  CABIN_CLASSES
};
