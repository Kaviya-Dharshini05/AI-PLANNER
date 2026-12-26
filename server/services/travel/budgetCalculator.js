const CATEGORIES = [
  'flights',
  'accommodation',
  'food',
  'public_transportation',
  'taxi',
  'attraction_tickets',
  'adventure',
  'shopping',
  'other'
];

function emptyCategories() {
  return CATEGORIES.reduce((acc, key) => {
    acc[key] = { amount: 0, pricedItems: 0, unpricedItems: 0, items: [] };
    return acc;
  }, {});
}

function addItem(categories, category, item) {
  const bucket = categories[category] || categories.other;
  bucket.items.push(item);
  if (typeof item.amount === 'number' && Number.isFinite(item.amount)) {
    bucket.amount = Math.round((bucket.amount + item.amount) * 100) / 100;
    bucket.pricedItems += 1;
  } else {
    bucket.unpricedItems += 1;
  }
}

function activityCategory(activity) {
  const category = activity.category || activity.transportationType || '';
  if (category === 'flight') return 'flights';
  if (category === 'food' || category === 'restaurant') return 'food';
  if (category === 'taxi') return 'taxi';
  if (category === 'transport' || category === 'public_transit' || category === 'bus' || category === 'metro' || category === 'local_train' || category === 'intercity_train' || category === 'walking' || category === 'airport_shuttle') {
    return category === 'taxi' ? 'taxi' : 'public_transportation';
  }
  if (category === 'adventure') return 'adventure';
  if (category === 'shopping') return 'shopping';
  if (category === 'accommodation' || category === 'hotel') return 'accommodation';
  if (category === 'attraction' || category === 'sightseeing' || category === 'entertainment') return 'attraction_tickets';
  return 'other';
}

function statusOf(item) {
  if (item.priceStatus === 'confirmed' || item.bookingStatus === 'booked') return 'confirmed';
  if (item.priceStatus === 'live_quote' || item.priceStatus === 'provider_range') return 'live_quote';
  if (typeof item.amount === 'number') return item.priceStatus || 'estimated';
  return 'unavailable';
}

function calculateBudget({
  budgetTotal = 0,
  currency = 'USD',
  travelers = 1,
  durationDays = 1,
  flights = [],
  itinerary = [],
  manual = {}
}) {
  const categories = emptyCategories();
  const people = Math.max(Number(travelers) || 1, 1);
  const days = Math.max(Number(durationDays) || 1, 1);

  flights.forEach((flight) => {
    addItem(categories, 'flights', {
      id: flight.id,
      label: (flight.airlines || []).map((airline) => airline.name).filter(Boolean).join(', ') || 'Flight quote',
      amount: flight.price?.amount ?? null,
      currency: flight.price?.currency || currency,
      priceStatus: flight.bookingStatus === 'booked' ? 'confirmed' : (flight.price?.priceStatus || 'unavailable'),
      source: flight.provider || 'flight_search',
      date: flight.itineraries?.[0]?.segments?.[0]?.departure?.at?.slice(0, 10) || null
    });
  });

  const manualMap = {
    accommodation: manual.accommodation,
    taxi: manual.taxi,
    shopping: manual.shopping,
    adventure: manual.adventure,
    other: manual.other,
    public_transportation: manual.publicTransportation,
    food: manual.food,
    attraction_tickets: manual.attractionTickets
  };

  Object.entries(manualMap).forEach(([category, value]) => {
    if (value == null || value === '') return;
    const amount = Number(value);
    addItem(categories, category, {
      label: 'Entered by traveller',
      amount: Number.isFinite(amount) ? amount : null,
      currency,
      priceStatus: 'user_estimate',
      source: 'user',
      date: null
    });
  });

  (itinerary || []).forEach((day) => {
    (day.activities || []).forEach((activity) => {
      if (activity.category === 'flight' && activity.flightId) return;
      const category = activityCategory(activity);
      if (manualMap[category] != null && manualMap[category] !== '' && activity.priceStatus === 'user_estimate') return;
      const amount = activity.fare?.amount ?? activity.cost ?? activity.price?.amount ?? null;
      const numeric = typeof amount === 'number' && Number.isFinite(amount) ? amount : null;
      addItem(categories, category, {
        label: activity.activity || activity.transportationType || 'Activity',
        amount: numeric,
        currency: activity.currency || activity.fare?.currency || currency,
        priceStatus: activity.priceStatus || (activity.verified ? 'live_quote' : 'estimated'),
        source: activity.source || (activity.verified ? 'provider' : 'ai_itinerary'),
        date: day.date || null
      });
    });
  });

  const summary = {
    confirmed: 0,
    liveQuote: 0,
    estimated: 0,
    unavailable: 0
  };
  CATEGORIES.forEach((category) => {
    categories[category].items.forEach((item) => {
      const status = statusOf(item);
      if (status === 'unavailable' || item.amount == null) {
        summary.unavailable += 1;
        return;
      }
      if (status === 'confirmed') summary.confirmed += item.amount;
      else if (status === 'live_quote') summary.liveQuote += item.amount;
      else summary.estimated += item.amount;
    });
  });

  summary.confirmed = round(summary.confirmed);
  summary.liveQuote = round(summary.liveQuote);
  summary.estimated = round(summary.estimated);
  const plannedTotal = round(summary.confirmed + summary.liveQuote + summary.estimated);
  const totalBudget = Number(budgetTotal) || 0;
  const daily = {};
  CATEGORIES.forEach((category) => {
    categories[category].items.forEach((item) => {
      if (!item.date || item.amount == null) return;
      daily[item.date] = round((daily[item.date] || 0) + item.amount);
    });
  });

  return {
    currency,
    travelers: people,
    durationDays: days,
    categories,
    totals: {
      confirmed: summary.confirmed,
      liveQuote: summary.liveQuote,
      estimated: summary.estimated,
      plannedTotal,
      plannedTotalNote: 'Planned total adds confirmed prices, live quotes, and estimates. It is not a receipt.',
      perTraveler: round(plannedTotal / people),
      perDay: round(plannedTotal / days),
      budget: totalBudget,
      remaining: round(totalBudget - plannedTotal),
      overBudget: plannedTotal > totalBudget,
      unpricedCount: summary.unavailable
    },
    dailyExpenses: Object.entries(daily).map(([date, amount]) => ({ date, amount, priceStatus: 'mixed' }))
  };
}

function round(value) {
  return Math.round(value * 100) / 100;
}

module.exports = {
  CATEGORIES,
  calculateBudget,
  activityCategory
};
