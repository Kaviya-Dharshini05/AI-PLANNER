/**
 * Extension point for travel services.
 * Implemented providers are registered at startup.
 * Planned services are listed so later integrations can be added
 * without changing the registry shape. They are not callable.
 */
const implemented = new Map();

const PLANNED = [
  { id: 'hotels', label: 'Hotel availability and reservation' },
  { id: 'flight_booking', label: 'Flight ticket booking' },
  { id: 'train_booking', label: 'Train ticket booking' },
  { id: 'bus_booking', label: 'Bus ticket booking' },
  { id: 'travel_insurance', label: 'Travel insurance recommendations' },
  { id: 'weather_adjustments', label: 'Weather-based itinerary adjustments' },
  { id: 'currency', label: 'Currency conversion' },
  { id: 'multilingual', label: 'Multilingual travel assistant' },
  { id: 'offline', label: 'Offline itinerary access' },
  { id: 'emergency', label: 'Emergency contacts and travel assistance' }
];

function registerProvider(serviceId, provider) {
  if (!serviceId || !provider || typeof provider.getStatus !== 'function') {
    throw new Error(`Invalid provider registration for ${serviceId}`);
  }
  implemented.set(serviceId, provider);
}

function getProvider(serviceId) {
  return implemented.get(serviceId) || null;
}

function listCapabilities() {
  const active = [];
  for (const [id, provider] of implemented.entries()) {
    active.push({
      id,
      status: 'implemented',
      ...provider.getStatus()
    });
  }
  return {
    implemented: active,
    planned: PLANNED.map((item) => ({ ...item, status: 'planned', callable: false }))
  };
}

module.exports = {
  registerProvider,
  getProvider,
  listCapabilities,
  PLANNED
};
