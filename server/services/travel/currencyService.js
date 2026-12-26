const axios = require('axios');

const RATES_URL = 'https://open.er-api.com/v6/latest/USD';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

// Approximate reference rates per 1 USD (used only if live FX endpoint is unreachable)
const FALLBACK_RATES_PER_USD = {
  USD: 1,
  INR: 84.5,
  AED: 3.6725,
  EUR: 0.92,
  GBP: 0.79,
  CHF: 0.88,
  JPY: 153,
  SGD: 1.34,
  THB: 34.5,
  AUD: 1.53,
  CAD: 1.39,
  NZD: 1.68,
  KRW: 1380,
  MYR: 4.4,
  IDR: 15800,
  VND: 25300,
  HKD: 7.78,
  CNY: 7.2,
  QAR: 3.64,
  SAR: 3.75,
  OMR: 0.385,
  MVR: 15.4,
  LKR: 295,
  NPR: 135.2,
  TRY: 34.5,
  EGP: 49,
  ZAR: 18,
  BRL: 5.8,
  MXN: 20,
  SEK: 10.7,
  NOK: 11,
  DKK: 6.9,
  PLN: 4.0,
  CZK: 23.5,
  HUF: 380,
  PHP: 58.5,
  BHD: 0.376,
  KWD: 0.307
};

const COUNTRY_CURRENCY_RULES = [
  { match: ['india', 'delhi', 'mumbai', 'bangalore', 'bengaluru', 'goa', 'jaipur', 'kerala', 'chennai', 'kolkata', 'hyderabad', 'agra', 'varanasi', 'udaipur', 'manali', 'shimla', 'pune', 'kochi'], currency: 'INR' },
  { match: ['uae', 'united arab emirates', 'dubai', 'abu dhabi', 'sharjah'], currency: 'AED' },
  { match: ['switzerland', 'zurich', 'geneva', 'interlaken', 'lucerne', 'zermatt', 'grindelwald', 'bern', 'basel'], currency: 'CHF' },
  { match: ['usa', 'united states', 'new york', 'los angeles', 'san francisco', 'miami', 'las vegas', 'chicago', 'boston', 'seattle', 'orlando', 'washington'], currency: 'USD' },
  { match: ['japan', 'tokyo', 'kyoto', 'osaka', 'hiroshima', 'sapporo', 'nara', 'hakone', 'fuji'], currency: 'JPY' },
  { match: ['uk', 'united kingdom', 'england', 'scotland', 'london', 'edinburgh', 'manchester'], currency: 'GBP' },
  { match: ['italy', 'rome', 'venice', 'florence', 'milan', 'amalfi', 'naples', 'tuscany', 'france', 'paris', 'nice', 'lyon', 'germany', 'berlin', 'munich', 'spain', 'madrid', 'barcelona', 'portugal', 'lisbon', 'porto', 'netherlands', 'amsterdam', 'austria', 'vienna', 'salzburg', 'greece', 'athens', 'santorini', 'belgium', 'brussels', 'ireland', 'dublin', 'finland', 'helsinki', 'croatia', 'europe'], currency: 'EUR' },
  { match: ['singapore'], currency: 'SGD' },
  { match: ['thailand', 'bangkok', 'phuket', 'chiang mai', 'krabi', 'pattaya'], currency: 'THB' },
  { match: ['australia', 'sydney', 'melbourne', 'brisbane', 'perth', 'gold coast'], currency: 'AUD' },
  { match: ['canada', 'toronto', 'vancouver', 'montreal', 'quebec', 'banff'], currency: 'CAD' },
  { match: ['new zealand', 'auckland', 'queenstown'], currency: 'NZD' },
  { match: ['south korea', 'korea', 'seoul', 'busan', 'jeju'], currency: 'KRW' },
  { match: ['malaysia', 'kuala lumpur', 'penang', 'langkawi'], currency: 'MYR' },
  { match: ['indonesia', 'bali', 'jakarta', 'ubud'], currency: 'IDR' },
  { match: ['vietnam', 'hanoi', 'ho chi minh', 'hoi an', 'da nang'], currency: 'VND' },
  { match: ['hong kong'], currency: 'HKD' },
  { match: ['china', 'beijing', 'shanghai'], currency: 'CNY' },
  { match: ['qatar', 'doha'], currency: 'QAR' },
  { match: ['saudi', 'riyadh', 'jeddah', 'alula'], currency: 'SAR' },
  { match: ['oman', 'muscat'], currency: 'OMR' },
  { match: ['bahrain', 'manama'], currency: 'BHD' },
  { match: ['kuwait'], currency: 'KWD' },
  { match: ['maldives', 'male'], currency: 'MVR' },
  { match: ['sri lanka', 'colombo', 'kandy', 'galle'], currency: 'LKR' },
  { match: ['nepal', 'kathmandu', 'pokhara'], currency: 'NPR' },
  { match: ['turkey', 'istanbul', 'cappadocia', 'antalya'], currency: 'TRY' },
  { match: ['egypt', 'cairo', 'luxor'], currency: 'EGP' },
  { match: ['south africa', 'cape town', 'johannesburg'], currency: 'ZAR' },
  { match: ['brazil', 'rio', 'sao paulo'], currency: 'BRL' },
  { match: ['mexico', 'cancun', 'mexico city'], currency: 'MXN' },
  { match: ['sweden', 'stockholm'], currency: 'SEK' },
  { match: ['norway', 'oslo', 'bergen', 'tromso'], currency: 'NOK' },
  { match: ['denmark', 'copenhagen'], currency: 'DKK' },
  { match: ['poland', 'warsaw', 'krakow'], currency: 'PLN' },
  { match: ['czech', 'prague'], currency: 'CZK' },
  { match: ['hungary', 'budapest'], currency: 'HUF' },
  { match: ['philippines', 'manila', 'boracay', 'palawan'], currency: 'PHP' }
];

let cache = null;

function getDestinationCurrency(country = '', city = '') {
  const combined = `${String(country || '').toLowerCase()} ${String(city || '').toLowerCase()}`;
  for (const rule of COUNTRY_CURRENCY_RULES) {
    if (rule.match.some((term) => combined.includes(term))) {
      return rule.currency;
    }
  }
  return 'USD';
}

async function getRates() {
  if (cache && (Date.now() - cache.fetchedAtMs) < CACHE_TTL_MS) {
    return {
      rates: cache.rates,
      freshness: cache.freshness,
      fetchedAt: cache.fetchedAt
    };
  }
  try {
    const res = await axios.get(RATES_URL, { timeout: 6000 });
    if (res.data?.rates?.INR) {
      cache = {
        rates: res.data.rates,
        freshness: 'live',
        fetchedAt: new Date().toISOString(),
        fetchedAtMs: Date.now()
      };
      return {
        rates: cache.rates,
        freshness: cache.freshness,
        fetchedAt: cache.fetchedAt
      };
    }
  } catch (err) {
    console.warn('FX rate lookup failed, using reference fallback:', err.message);
  }
  return {
    rates: FALLBACK_RATES_PER_USD,
    freshness: 'reference_fallback',
    fetchedAt: new Date().toISOString()
  };
}

function convert(amount, fromCurrency, toCurrency, rates) {
  if (amount == null || Number.isNaN(Number(amount))) return null;
  const from = String(fromCurrency || 'USD').toUpperCase();
  const to = String(toCurrency || 'INR').toUpperCase();
  if (from === to) return Number(amount);
  const fromRate = rates?.[from] || FALLBACK_RATES_PER_USD[from];
  const toRate = rates?.[to] || FALLBACK_RATES_PER_USD[to];
  if (!fromRate || !toRate) return null;
  const usd = Number(amount) / fromRate;
  const converted = usd * toRate;
  const zeroDecimal = ['JPY', 'KRW', 'VND', 'IDR', 'HUF'].includes(to);
  return zeroDecimal ? Math.round(converted) : Math.round(converted * 100) / 100;
}

module.exports = {
  getDestinationCurrency,
  getRates,
  convert,
  FALLBACK_RATES_PER_USD
};
