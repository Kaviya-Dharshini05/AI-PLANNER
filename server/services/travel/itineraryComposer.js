function dateFromDateTime(value) {
  if (!value || typeof value !== 'string') return null;
  return value.slice(0, 10);
}

function timeFromDateTime(value) {
  if (!value || typeof value !== 'string') return null;
  const match = value.match(/T(\d{2}:\d{2})/);
  return match ? match[1] : null;
}

function toMinutes(time) {
  const match = String(time || '').match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return (Number(match[1]) * 60) + Number(match[2]);
}

function weekdayIndex(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function isOpenAt(openingHours, dateStr, timeStr) {
  if (!openingHours?.periods?.length || !dateStr || !timeStr) return null;
  const weekday = weekdayIndex(dateStr);
  const minutes = toMinutes(timeStr);
  if (minutes == null) return null;
  return openingHours.periods.some((period) => {
    if (!period.open) return false;
    const openDay = period.open.day;
    const openMinutes = (period.open.hour * 60) + (period.open.minute || 0);
    if (!period.close) return openDay === weekday;
    const closeDay = period.close.day;
    const closeMinutes = (period.close.hour * 60) + (period.close.minute || 0);
    if (openDay === closeDay) {
      return weekday === openDay && minutes >= openMinutes && minutes < closeMinutes;
    }
    if (weekday === openDay) return minutes >= openMinutes;
    if (weekday === closeDay) return minutes < closeMinutes;
    return false;
  });
}

function flightWindows(flights) {
  const windows = [];
  (flights || []).forEach((flight) => {
    (flight.itineraries || []).forEach((itinerary) => {
      const first = itinerary.segments?.[0];
      const last = itinerary.segments?.[itinerary.segments.length - 1];
      if (!first?.departure?.at || !last?.arrival?.at) return;
      windows.push({
        flightId: flight.id,
        direction: itinerary.direction,
        departureDate: dateFromDateTime(first.departure.at),
        departureTime: timeFromDateTime(first.departure.at),
        arrivalDate: dateFromDateTime(last.arrival.at),
        arrivalTime: timeFromDateTime(last.arrival.at),
        label: itinerary.segments.map((segment) => segment.flightNumber).filter(Boolean).join(' / '),
        from: `${first.departure.iata || ''}`,
        to: `${last.arrival.iata || ''}`,
        price: flight.price || null,
        provider: flight.provider
      });
    });
  });
  return windows;
}

function blocksForDay(day, windows) {
  const blocks = [];
  windows.forEach((window) => {
    const depart = toMinutes(window.departureTime);
    const arrive = toMinutes(window.arrivalTime);
    if (window.departureDate === day && window.arrivalDate === day && depart != null && arrive != null) {
      const end = arrive >= depart ? arrive : (24 * 60);
      blocks.push([Math.max(0, depart - 180), Math.min(24 * 60, end + 90)]);
    } else if (window.departureDate === day && depart != null) {
      blocks.push([Math.max(0, depart - 180), 24 * 60]);
    }
    if (window.arrivalDate === day && window.departureDate !== day && arrive != null) {
      blocks.push([0, Math.min(24 * 60, arrive + 90)]);
    }
  });
  return blocks;
}

function overlapsJourney(minutes, blocks) {
  if (minutes == null || !blocks?.length) return false;
  return blocks.some(([start, end]) => minutes >= start && minutes < end);
}

function flightActivities(day, windows) {
  const activities = [];
  windows.forEach((window) => {
    if (window.departureDate === day) {
      activities.push({
        time: window.departureTime,
        activity: `Flight departure ${window.label} (${window.from} → ${window.to})`,
        category: 'flight',
        flightId: window.flightId,
        verified: true,
        source: window.provider,
        priceStatus: window.price?.priceStatus || 'live_quote',
        cost: window.direction === 'outbound' ? window.price?.amount ?? null : 0,
        currency: window.price?.currency || null,
        description: 'Live flight quote placed on the schedule. This is not a booked ticket.',
        bookingStatus: 'not_booked',
        location: { name: window.from || 'Departure airport', address: window.from || '' }
      });
    }
    if (window.arrivalDate === day) {
      activities.push({
        time: window.arrivalTime,
        activity: `Flight arrival ${window.label} (${window.to})`,
        category: 'flight',
        flightId: window.flightId,
        verified: true,
        source: window.provider,
        priceStatus: 'live_quote',
        cost: 0,
        description: 'Arrival time from the selected flight quote.',
        bookingStatus: 'not_booked',
        location: { name: window.to || 'Arrival airport', address: window.to || '' }
      });
    }
  });
  return activities;
}

function haversineMeters(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return null;
  const radius = 6371000;
  const toRad = (value) => (value * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(radius * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

const MEAL_TIMES = {
  breakfast: '08:30',
  lunch: '13:00',
  dinner: '19:30',
  desserts: '16:00'
};

function placeSupportsMeal(place, meal) {
  const flags = place.mealFlags || {};
  if (meal === 'breakfast') return flags.breakfast !== false;
  if (meal === 'lunch') return flags.lunch !== false;
  if (meal === 'dinner') return flags.dinner !== false;
  if (meal === 'desserts') return flags.dessert !== false;
  return true;
}

function restaurantActivity(place, day, meal, anchor) {
  const time = MEAL_TIMES[meal];
  if (!time) return null;
  if (!placeSupportsMeal(place, meal)) return null;
  const open = isOpenAt(place.openingHours, day, time);
  if (open === false) return null;
  const distanceMeters = haversineMeters(anchor, place.location);
  const amount = place.priceRange?.start && place.priceRange?.end
    ? Math.round(((place.priceRange.start.amount + place.priceRange.end.amount) / 2) * 100) / 100
    : null;
  return {
    time,
    activity: `${meal[0].toUpperCase()}${meal.slice(1)} at ${place.name}`,
    category: 'food',
    verified: true,
    source: place.provider,
    placeId: place.id,
    priceStatus: amount == null ? 'unavailable' : 'provider_range',
    cost: amount,
    currency: place.priceRange?.start?.currency || place.priceRange?.end?.currency || null,
    description: place.summary || 'Restaurant selected from provider data.',
    openingHoursKnown: open,
    openingHoursNote: open == null ? 'Opening hours were not available, so this visit was not auto-scheduled.' : null,
    distanceMeters,
    distanceNote: distanceMeters == null ? null : 'Straight-line distance from the nearest scheduled stop, not a walking route.',
    location: {
      name: place.name,
      address: place.address || '',
      coordinates: place.location || null
    },
    mapsUrl: place.mapsUrl || null,
    rating: place.rating,
    scheduled: open === true
  };
}

function chooseRestaurants(day, places, anchor, usedIds, blocks = []) {
  const chosen = [];
  ['breakfast', 'lunch', 'dinner'].forEach((meal) => {
    if (overlapsJourney(toMinutes(MEAL_TIMES[meal]), blocks)) return;
    const match = (places || []).find((place) => {
      if (usedIds.has(place.id)) return false;
      if (place.mealQuery && place.mealQuery !== meal) return false;
      const activity = restaurantActivity(place, day.date, meal, anchor);
      return Boolean(activity?.scheduled);
    }) || (places || []).find((place) => {
      if (usedIds.has(place.id)) return false;
      return Boolean(restaurantActivity(place, day.date, meal, anchor)?.scheduled);
    });
    if (!match) return;
    const activity = restaurantActivity(match, day.date, meal, anchor);
    if (activity?.scheduled) {
      usedIds.add(match.id);
      chosen.push(activity);
    }
  });
  return chosen;
}

function transportActivity(route, fromActivity) {
  if (!route) return null;
  const depart = fromActivity?.time || timeFromDateTime(route.departureTime) || null;
  return {
    time: depart,
    activity: `${labelForTransport(route.transportationType)} to ${route.destination || 'next stop'}`,
    category: route.transportationType === 'taxi' ? 'taxi' : 'transport',
    transportationType: route.transportationType,
    verified: true,
    source: route.source || 'google_routes',
    freshness: route.freshness || 'live',
    priceStatus: route.fare?.priceStatus || 'unavailable',
    cost: route.fare?.amount ?? null,
    currency: route.fare?.currency || null,
    fare: route.fare || null,
    description: [
      route.durationText ? `Duration ${route.durationText}` : null,
      route.transfers != null ? `${route.transfers} transfer${route.transfers === 1 ? '' : 's'}` : null,
      route.distanceText || null
    ].filter(Boolean).join(' · '),
    transfers: route.transfers ?? null,
    durationMinutes: route.durationMinutes ?? null,
    distanceMeters: route.distanceMeters ?? null,
    stations: route.stations || [],
    labels: route.labels || [],
    location: {
      name: route.destination || fromActivity?.location?.name || 'Route',
      address: route.destination || ''
    }
  };
}

function labelForTransport(type) {
  const labels = {
    bus: 'Bus',
    metro: 'Metro',
    local_train: 'Local train',
    intercity_train: 'Intercity train',
    airport_shuttle: 'Airport shuttle',
    taxi: 'Taxi or driving route',
    walking: 'Walk',
    public_transit: 'Public transportation'
  };
  return labels[type] || 'Transportation';
}

function sortActivities(activities) {
  return [...activities].sort((a, b) => {
    const aTime = toMinutes(a.time);
    const bTime = toMinutes(b.time);
    if (aTime == null && bTime == null) return 0;
    if (aTime == null) return 1;
    if (bTime == null) return -1;
    return aTime - bTime;
  });
}

function composeItinerary({
  startDate,
  endDate,
  baseItinerary = [],
  flights = [],
  routes = [],
  restaurants = []
}) {
  const windows = flightWindows(flights);
  const days = baseItinerary.length
    ? baseItinerary.map((day) => ({ ...day, activities: [...(day.activities || [])] }))
    : eachDate(startDate, endDate).map((date) => ({ date, activities: [], totalCost: 0 }));

  const usedRestaurants = new Set();
  const skipped = [];

  const composed = days.map((day, index) => {
    const blocks = blocksForDay(day.date, windows);
    const kept = [];
    (day.activities || []).forEach((activity) => {
      if (activity.category === 'flight') return;
      const minutes = toMinutes(activity.time);
      if (overlapsJourney(minutes, blocks)) {
        skipped.push({
          date: day.date,
          activity: activity.activity,
          reason: 'Overlaps a selected flight, the airport buffer, or the period before the flight arrives.'
        });
        return;
      }
      kept.push({
        ...activity,
        verified: activity.verified === true,
        priceStatus: activity.priceStatus || 'estimated',
        source: activity.source || 'ai_itinerary'
      });
    });

    const anchorActivity = [...kept].reverse().find((activity) => activity.location?.coordinates);
    const anchor = anchorActivity?.location?.coordinates || null;
    const meals = chooseRestaurants(day, restaurants, anchor, usedRestaurants, blocks);
    const hasRealMeal = meals.length > 0;
    const withoutInventedMeals = hasRealMeal
      ? kept.filter((activity) => activity.category !== 'food' || activity.verified)
      : kept;

    const flightsForDay = flightActivities(day.date, windows);
    let activities = sortActivities([...flightsForDay, ...withoutInventedMeals, ...meals]);

    const dayRoutes = (routes || [])
      .filter((route) => route.dayIndex === index || route.date === day.date)
      .map((route) => ({ ...route, consumed: false }));
    if (dayRoutes.length) {
      const withTransport = [];
      activities.forEach((activity, activityIndex) => {
        withTransport.push(activity);
        const route = dayRoutes.find((item) => !item.consumed && item.afterActivityTitle && item.afterActivityTitle === activity.activity)
          || dayRoutes.find((item) => !item.consumed && item.origin && (
            item.origin === activity.location?.address || item.origin === activity.location?.name
          ))
          || dayRoutes.find((item) => !item.consumed && item.afterActivityIndex === activityIndex);
        if (!route) return;
        route.consumed = true;
        const transport = transportActivity(route, activity);
        if (transport && !overlapsJourney(toMinutes(transport.time), blocks)) {
          withTransport.push(transport);
        }
      });
      dayRoutes.filter((route) => !route.consumed).forEach((route) => {
        const transport = transportActivity(route, null);
        if (transport && !overlapsJourney(toMinutes(transport.time), blocks)) withTransport.push(transport);
      });
      activities = withTransport;
    }

    const totalCost = activities.reduce((sum, activity) => sum + (typeof activity.cost === 'number' ? activity.cost : 0), 0);
    return {
      ...day,
      date: day.date,
      activities,
      totalCost: Math.round(totalCost * 100) / 100,
      totalCostNote: 'Day total includes only items with a numeric price. Unpriced items are omitted from this sum.',
      weather: day.weather || null
    };
  });

  return { itinerary: composed, skipped };
}

function eachDate(startDate, endDate) {
  if (!startDate || !endDate) return [];
  const dates = [];
  const cursor = new Date(`${startDate}T00:00:00Z`);
  const last = new Date(`${endDate}T00:00:00Z`);
  while (cursor <= last) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

module.exports = {
  composeItinerary,
  isOpenAt,
  flightWindows,
  overlapsJourney,
  blocksForDay,
  haversineMeters,
  toMinutes,
  MEAL_TIMES,
  placeSupportsMeal
};
