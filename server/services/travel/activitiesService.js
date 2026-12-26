const axios = require('axios');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const tripService = require('../tripService');
const { toMinutes, blocksForDay, flightWindows, overlapsJourney } = require('./itineraryComposer');
const travelService = require('./travelService');
const currencyService = require('./currencyService');

/**
 * 15 Activity Categories — each has a unique, high-resolution Unsplash photograph
 * used for category discovery cards and honest fallback imagery.
 */
const ACTIVITY_CATEGORIES = [
  {
    id: 'adventure',
    label: 'Adventure Activities',
    shortLabel: 'Adventure',
    description: 'Skydiving, ziplining, desert safaris, and adrenaline thrills.',
    image: 'https://images.unsplash.com/photo-1533130061792-64b345e4a833?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'historical',
    label: 'Historical Sightseeing',
    shortLabel: 'Historical',
    description: 'Ancient ruins, castles, monuments, and heritage walks.',
    image: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'nature',
    label: 'Nature & Wildlife',
    shortLabel: 'Nature',
    description: 'National parks, botanical gardens, safaris, and scenic valleys.',
    image: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'beaches',
    label: 'Beaches & Water Sports',
    shortLabel: 'Beaches',
    description: 'Turquoise bays, surfing, snorkeling, kayaking, and coastal lounging.',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'shopping',
    label: 'Shopping Experiences',
    shortLabel: 'Shopping',
    description: 'Local bazaars, flagship malls, boutiques, and artisan markets.',
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'museums',
    label: 'Museums & Art Galleries',
    shortLabel: 'Museums',
    description: 'Fine art, contemporary exhibitions, science centers, and history halls.',
    image: 'https://images.unsplash.com/photo-1554907984-15263bfd63bd?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'cultural',
    label: 'Cultural Experiences',
    shortLabel: 'Cultural',
    description: 'Temples, tea ceremonies, performances, and neighborhood immersion.',
    image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'food',
    label: 'Food & Culinary Experiences',
    shortLabel: 'Culinary',
    description: 'Cooking classes, street-food tours, wine tastings, and local markets.',
    image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'theme-parks',
    label: 'Theme Parks & Entertainment',
    shortLabel: 'Theme Parks',
    description: 'Amusement parks, observation decks, immersive shows, and family fun.',
    image: 'https://images.unsplash.com/photo-1513889961551-628c1e5e2ee9?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'photography',
    label: 'Photography Locations',
    shortLabel: 'Photography',
    description: 'Golden-hour viewpoints, iconic skylines, bridges, and hidden alleys.',
    image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'nightlife',
    label: 'Nightlife & Entertainment',
    shortLabel: 'Nightlife',
    description: 'Broadway shows, rooftop lounges, live music, and night markets.',
    image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'scenic-transit',
    label: 'Scenic Train & Cable Car Journeys',
    shortLabel: 'Scenic Rides',
    description: 'Panoramic alpine trains, gondolas, funiculars, and mountain cable cars.',
    image: 'https://images.unsplash.com/photo-1527668752968-14dc70a27c95?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'cruises',
    label: 'Cruises & Boat Rides',
    shortLabel: 'Cruises',
    description: 'Harbor cruises, Venetian gondolas, lake ferries, and sunset sails.',
    image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'hiking',
    label: 'Hiking & Trekking',
    shortLabel: 'Hiking',
    description: 'Summit trails, coastal cliffs, canyon walks, and guided day treks.',
    image: 'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  },
  {
    id: 'wellness',
    label: 'Relaxation & Wellness',
    shortLabel: 'Wellness',
    description: 'Thermal baths, spas, yoga retreats, and serene sunset gardens.',
    image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=80',
    imageAttribution: 'Photo via Unsplash'
  }
];

const CATEGORY_MAP = new Map(ACTIVITY_CATEGORIES.map((c) => [c.id, c]));

const DESTINATION_EXAMPLES = {
  dubai: [
    { name: 'Desert Safari & Dune Bashing', category: 'adventure', durationHours: 6, estimatedPrice: 85, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'high', description: '4x4 dune bashing across golden Arabian dunes with sunset views and desert camp dinner.' },
    { name: 'Burj Khalifa Observation Deck', category: 'photography', durationHours: 2, estimatedPrice: 48, indoorOutdoor: 'indoor', familyFriendly: true, adventureLevel: 'easy', description: 'Panoramic views from the 124th and 125th floors of the world’s tallest building.' },
    { name: 'Dubai Marina Sunset Cruise', category: 'cruises', durationHours: 2, estimatedPrice: 55, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Dhow or yacht cruise gliding past glittering Marina towers and Ain Dubai.' },
    { name: 'Skydive Dubai Palm Dropzone', category: 'adventure', durationHours: 3, estimatedPrice: 650, indoorOutdoor: 'outdoor', familyFriendly: false, adventureLevel: 'high', description: 'Tandem skydive with aerial views over Palm Jumeirah and the coastline.' },
    { name: 'The Dubai Mall & Fountain Show', category: 'shopping', durationHours: 4, estimatedPrice: 0, indoorOutdoor: 'indoor', familyFriendly: true, adventureLevel: 'easy', description: 'Explore flagship boutiques, aquarium views, and the evening choreographed fountain.' },
    { name: 'Museum of the Future', category: 'museums', durationHours: 2.5, estimatedPrice: 40, indoorOutdoor: 'indoor', familyFriendly: true, adventureLevel: 'easy', description: 'Iconic torus landmark showcasing interactive exhibits on AI, space, and sustainability.' }
  ],
  switzerland: [
    { name: 'Grindelwald First Mountain Trekking', category: 'hiking', durationHours: 4.5, estimatedPrice: 70, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'moderate', description: 'Alpine trail to Bachalpsee Lake framed by dramatic Bernese Oberland peaks.' },
    { name: 'Zermatt Matterhorn Skiing', category: 'adventure', durationHours: 6, estimatedPrice: 120, indoorOutdoor: 'outdoor', familyFriendly: false, adventureLevel: 'high', description: 'High-altitude alpine runs with iconic views of the Matterhorn peak.' },
    { name: 'Titlis Rotair Cable Car Ride', category: 'scenic-transit', durationHours: 3.5, estimatedPrice: 105, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Revolving cable car ascending to glacier viewpoints and the Cliff Walk.' },
    { name: 'Glacier Express Scenic Train', category: 'scenic-transit', durationHours: 7, estimatedPrice: 170, indoorOutdoor: 'indoor', familyFriendly: true, adventureLevel: 'easy', description: 'Panoramic glass-roof rail journey crossing viaducts and snow-capped passes.' },
    { name: 'Lake Lucerne Paddle Steamer Cruise', category: 'cruises', durationHours: 2.5, estimatedPrice: 45, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Glide across fjord-like waters ringed by Mount Pilatus and Rigi.' },
    { name: 'Interlaken Tandem Paragliding', category: 'adventure', durationHours: 2, estimatedPrice: 195, indoorOutdoor: 'outdoor', familyFriendly: false, adventureLevel: 'high', description: 'Soar above Lake Thun and Lake Brienz with licensed alpine pilots.' }
  ],
  'new york': [
    { name: 'Statue of Liberty & Ellis Island', category: 'historical', durationHours: 4, estimatedPrice: 25, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Ferry ride across New York Harbor to America’s iconic monument and museum.' },
    { name: 'Central Park Bike & Walk Tour', category: 'nature', durationHours: 2.5, estimatedPrice: 35, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Explore Bethesda Terrace, Bow Bridge, and tree-lined park loops.' },
    { name: 'Times Square Evening Exploration', category: 'photography', durationHours: 1.5, estimatedPrice: 0, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Take in neon billboards, street performers, and midtown energy after dusk.' },
    { name: 'Broadway Theatre Show', category: 'nightlife', durationHours: 3, estimatedPrice: 140, indoorOutdoor: 'indoor', familyFriendly: true, adventureLevel: 'easy', description: 'Catch a world-class musical or drama in the historic Theatre District.' },
    { name: 'Metropolitan Museum of Art', category: 'museums', durationHours: 3.5, estimatedPrice: 30, indoorOutdoor: 'indoor', familyFriendly: true, adventureLevel: 'easy', description: 'Over 5,000 years of global art, sculpture, and architecture along Fifth Avenue.' },
    { name: 'Manhattan Skyline Harbor Cruise', category: 'cruises', durationHours: 2, estimatedPrice: 44, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Sightseeing loop past Brooklyn Bridge, Empire State Building, and One World Trade.' }
  ],
  japan: [
    { name: 'Mount Fuji & Kawaguchiko Viewpoint', category: 'nature', durationHours: 6, estimatedPrice: 65, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'moderate', description: 'Day excursion for crisp views of Mount Fuji mirrored in Lake Kawaguchiko.' },
    { name: 'Cherry Blossom Park Stroll', category: 'photography', durationHours: 2.5, estimatedPrice: 0, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Seasonal sakura viewing beneath blooming canopies (springtime availability).' },
    { name: 'Traditional Matcha Tea Ceremony', category: 'cultural', durationHours: 1.5, estimatedPrice: 40, indoorOutdoor: 'indoor', familyFriendly: true, adventureLevel: 'easy', description: 'Guided etiquette session serving whisked matcha and wagashi sweets.' },
    { name: 'Historic Temple & Shrine Visit', category: 'historical', durationHours: 2, estimatedPrice: 5, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Wander vermilion torii gates, cedar courtyards, and centuries-old pagodas.' },
    { name: 'Japanese Ramen & Sushi Class', category: 'food', durationHours: 3, estimatedPrice: 75, indoorOutdoor: 'indoor', familyFriendly: true, adventureLevel: 'easy', description: 'Hands-on culinary workshop crafting authentic local dishes with a chef.' },
    { name: 'Universal / Theme Park Experience', category: 'theme-parks', durationHours: 8, estimatedPrice: 70, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'moderate', description: 'Full day of immersive rides, themed worlds, and live entertainment.' }
  ],
  italy: [
    { name: 'Colosseum & Roman Forum Tour', category: 'historical', durationHours: 3.5, estimatedPrice: 38, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Step inside the ancient amphitheater and walk the heart of Imperial Rome.' },
    { name: 'Venice Grand Canal Gondola Ride', category: 'cruises', durationHours: 1, estimatedPrice: 95, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Classic wooden gondola glide beneath stone bridges and historic palazzi.' },
    { name: 'Amalfi Coast Boat Trip', category: 'beaches', durationHours: 6, estimatedPrice: 110, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Sail past cliffside villages, sea grottos, and swim stops near Positano.' },
    { name: 'Fresh Pasta Cooking Class', category: 'food', durationHours: 3, estimatedPrice: 80, indoorOutdoor: 'indoor', familyFriendly: true, adventureLevel: 'easy', description: 'Roll handmade tagliatelle and tiramisu with a local Italian host.' },
    { name: 'Florence Renaissance Walking Tour', category: 'cultural', durationHours: 2.5, estimatedPrice: 30, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: 'Discover Ponte Vecchio, Duomo facades, and Medici heritage plazas.' },
    { name: 'Tuscany Wine-Region Sightseeing', category: 'food', durationHours: 5, estimatedPrice: 125, indoorOutdoor: 'outdoor', familyFriendly: false, adventureLevel: 'easy', description: 'Rolling cypress vineyards, historic cellars, and guided Chianti tastings.' }
  ]
};

function normalizeKey(value = '') {
  return String(value || '').trim().toLowerCase();
}

function getCategories() {
  return ACTIVITY_CATEGORIES;
}

function slugId(name, dest) {
  return `${normalizeKey(dest)}-${normalizeKey(name)}`
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 72);
}

function validUrl(url) {
  if (!url || typeof url !== 'string') return null;
  if (/^https?:\/\//i.test(url)) return url;
  return null;
}

function pickExampleTemplate(destinationCity, destinationCountry) {
  const combined = `${normalizeKey(destinationCity)} ${normalizeKey(destinationCountry)}`;
  for (const key of Object.keys(DESTINATION_EXAMPLES)) {
    if (combined.includes(key)) {
      return DESTINATION_EXAMPLES[key];
    }
  }
  const city = destinationCity || destinationCountry || 'this destination';
  return [
    { name: `${city} Historic Old Town Walk`, category: 'historical', durationHours: 2.5, estimatedPrice: 20, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: `Guided walk through the historic center and landmarks of ${city}.` },
    { name: `${city} Culinary & Street Food Tour`, category: 'food', durationHours: 3, estimatedPrice: 55, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: `Sample regional specialties, local markets, and traditional dishes in ${city}.` },
    { name: `${city} National Museum & Gallery`, category: 'museums', durationHours: 2.5, estimatedPrice: 18, indoorOutdoor: 'indoor', familyFriendly: true, adventureLevel: 'easy', description: `Explore regional art, history, and cultural heritage collections.` },
    { name: `${city} Scenic Viewpoint at Sunset`, category: 'photography', durationHours: 1.5, estimatedPrice: 0, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'easy', description: `Golden-hour panorama across the skyline and natural surroundings of ${city}.` },
    { name: `${city} Artisan Markets & Shopping`, category: 'shopping', durationHours: 2.5, estimatedPrice: 0, indoorOutdoor: 'indoor', familyFriendly: true, adventureLevel: 'easy', description: `Browse local crafts, souvenirs, and contemporary shops.` },
    { name: `${city} Nature Trail & Park Escape`, category: 'hiking', durationHours: 3.5, estimatedPrice: 10, indoorOutdoor: 'outdoor', familyFriendly: true, adventureLevel: 'moderate', description: `Fresh-air hike through parks, hills, or coastal paths near ${city}.` },
    { name: `${city} Cultural Heritage Performance`, category: 'cultural', durationHours: 2, estimatedPrice: 35, indoorOutdoor: 'indoor', familyFriendly: true, adventureLevel: 'easy', description: `Experience traditional music, dance, or storytelling.` },
    { name: `${city} Spa & Wellness Retreat`, category: 'wellness', durationHours: 2.5, estimatedPrice: 75, indoorOutdoor: 'indoor', familyFriendly: false, adventureLevel: 'easy', description: `Unwind with massages, thermal pools, or calm garden sanctuaries.` }
  ];
}

function validateActivity(raw, { destinationLabel, currency }) {
  const name = String(raw?.name || '').trim().slice(0, 120);
  if (!name) return null;
  const catId = CATEGORY_MAP.has(raw.category) ? raw.category : 'cultural';
  const cat = CATEGORY_MAP.get(catId);
  const durationHours = Math.min(Math.max(Number(raw.durationHours) || 2, 0.5), 14);
  const priceNum = raw.estimatedPrice === null || raw.estimatedPrice === undefined || raw.estimatedPrice === ''
    ? null
    : Number(raw.estimatedPrice);
  const estimatedPrice = priceNum != null && Number.isFinite(priceNum) && priceNum >= 0
    ? Math.round(priceNum * 100) / 100
    : null;
  const indoorOutdoor = ['indoor', 'outdoor', 'both'].includes(raw.indoorOutdoor) ? raw.indoorOutdoor : 'both';
  const adventureLevel = ['easy', 'moderate', 'high'].includes(raw.adventureLevel) ? raw.adventureLevel : 'easy';

  return {
    id: slugId(name, destinationLabel),
    name,
    destination: destinationLabel,
    category: catId,
    categoryLabel: cat.label,
    shortDescription: String(raw.description || raw.shortDescription || cat.description).trim().slice(0, 260),
    fullDescription: String(raw.fullDescription || raw.description || cat.description).trim().slice(0, 900),
    durationHours,
    durationText: durationHours % 1 === 0 ? `${durationHours}h` : `${durationHours.toFixed(1)}h`,
    estimatedPrice,
    currency: currency || 'USD',
    priceStatus: estimatedPrice === 0 ? 'estimated' : (estimatedPrice != null ? 'estimated' : 'unavailable'),
    indoorOutdoor,
    familyFriendly: raw.familyFriendly !== false,
    adventureLevel,
    popularityScore: Math.min(Math.max(Number(raw.popularityScore) || 80, 1), 100),
    bestTimeOfDay: raw.bestTimeOfDay || null,
    highlights: Array.isArray(raw.highlights) ? raw.highlights.slice(0, 5).map(String) : [],
    ticketInfo: raw.ticketInfo ? String(raw.ticketInfo).slice(0, 260) : 'Check official venue website or box office for live ticket availability.',
    availabilityNote: raw.availabilityNote ? String(raw.availabilityNote).slice(0, 200) : 'Live booking availability is not connected for this activity.',
    location: {
      name: raw.locationName ? String(raw.locationName).slice(0, 140) : name,
      address: raw.address ? String(raw.address).slice(0, 220) : destinationLabel
    },
    rating: null,
    reviewCount: null,
    openingHours: null,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${destinationLabel}`)}`,
    image: cat.image,
    gallery: [cat.image],
    imageSource: 'category_unsplash',
    imageAttribution: cat.imageAttribution,
    verifiedByProvider: false,
    recommendationSource: raw._source || 'curated_reference'
  };
}

async function generateWithGemini({ city, country, budget, durationDays, travelStyle, interests, categories, ageSuitability, currency }) {
  if (!process.env.GEMINI_API_KEY) {
    return { items: null, aiUsed: false, message: 'GEMINI_API_KEY is not set; showing destination reference suggestions.' };
  }
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-1.5-pro' });
    const prompt = `Recommend 12 diverse, authentic tourist activities for ${city}${country ? `, ${country}` : ''}.
Trip context:
- Budget level/amount: ${budget || 'mid-range'} ${currency || 'USD'}
- Trip duration: ${durationDays || 3} day(s)
- Travel style: ${travelStyle || 'balanced'}
- User interests: ${(interests || []).join(', ') || 'general sightseeing'}
- Preferred category ids: ${(categories || []).join(', ') || 'diverse mix'}
- Age suitability: ${ageSuitability || 'all ages'}

Return STRICT JSON array only (no markdown fences), where each element matches:
{
  "name": "Specific real activity or attraction name",
  "category": "one of: ${ACTIVITY_CATEGORIES.map((c) => c.id).join(', ')}",
  "description": "1-2 concise sentences",
  "fullDescription": "2-4 sentence overview",
  "durationHours": 2.5,
  "estimatedPrice": 35,
  "indoorOutdoor": "indoor|outdoor|both",
  "familyFriendly": true,
  "adventureLevel": "easy|moderate|high",
  "popularityScore": 90,
  "bestTimeOfDay": "morning|afternoon|evening|any",
  "highlights": ["short highlight 1", "short highlight 2"],
  "ticketInfo": "Brief ticket guidance without claiming live availability",
  "locationName": "Landmark/neighborhood name"
}

Rules:
- Do NOT invent ratings, review counts, or exact opening/closing hours.
- Use realistic approximate prices in ${currency || 'USD'} (0 for free public places).
- Include diverse categories covering the user's preferences.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) return { items: null, aiUsed: false, message: 'Gemini returned non-JSON output; used reference suggestions.' };
    const parsed = JSON.parse(match[0]);
    if (!Array.isArray(parsed) || !parsed.length) {
      return { items: null, aiUsed: false, message: 'Gemini returned empty list; used reference suggestions.' };
    }
    return {
      items: parsed.slice(0, 15).map((item) => ({ ...item, _source: 'gemini' })),
      aiUsed: true,
      message: 'Personalized recommendations generated by Gemini AI.'
    };
  } catch (error) {
    console.warn('Gemini activity recommendation failed:', error.message);
    return { items: null, aiUsed: false, message: `Gemini unavailable (${error.message}); showing reference suggestions.` };
  }
}

async function fetchUnsplashPhoto(query) {
  if (!process.env.UNSPLASH_ACCESS_KEY) return null;
  try {
    const res = await axios.get('https://api.unsplash.com/search/photos', {
      params: { query, per_page: 2, orientation: 'landscape' },
      headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` },
      timeout: 6000
    });
    const first = res.data?.results?.[0];
    if (!first?.urls?.regular) return null;
    return {
      url: first.urls.regular,
      gallery: res.data.results.map((p) => p.urls?.regular).filter(Boolean),
      source: 'unsplash',
      attribution: first.user?.name ? `Photo by ${first.user.name} on Unsplash` : 'Photo via Unsplash'
    };
  } catch {
    return null;
  }
}

async function enrichWithSerpApi(activity, destinationLabel) {
  if (!process.env.SERPAPI_API_KEY) return activity;
  try {
    const res = await axios.get('https://serpapi.com/search.json', {
      params: {
        engine: 'google_maps',
        q: `${activity.name} ${destinationLabel}`,
        type: 'search',
        api_key: process.env.SERPAPI_API_KEY
      },
      timeout: 7000
    });
    const top = res.data?.local_results?.[0];
    if (!top) return activity;
    const thumb = validUrl(top.thumbnail);
    const hours = top.operating_hours
      ? Object.entries(top.operating_hours).map(([day, time]) => `${day}: ${time}`)
      : (top.hours ? [String(top.hours)] : null);
    return {
      ...activity,
      location: {
        name: top.title || activity.location.name,
        address: top.address || activity.location.address,
        coordinates: top.gps_coordinates
          ? { lat: top.gps_coordinates.latitude, lng: top.gps_coordinates.longitude }
          : undefined
      },
      rating: typeof top.rating === 'number' ? top.rating : activity.rating,
      reviewCount: typeof top.reviews === 'number' ? top.reviews : activity.reviewCount,
      openingHours: hours || activity.openingHours,
      mapsUrl: top.place_id
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(top.title || activity.name)}&query_place_id=${top.place_id}`
        : activity.mapsUrl,
      image: thumb || activity.image,
      gallery: thumb ? [...new Set([thumb, ...activity.gallery])] : activity.gallery,
      imageSource: thumb ? 'serpapi_google_maps' : activity.imageSource,
      imageAttribution: thumb ? 'Photo via Google Maps (SerpAPI)' : activity.imageAttribution,
      verifiedByProvider: true,
      verificationProvider: 'serpapi'
    };
  } catch {
    return activity;
  }
}

async function discoverActivities({
  city,
  country,
  budget,
  durationDays,
  travelStyle,
  interests,
  categories,
  ageSuitability,
  currency = 'INR',
  verifyLive = true
}) {
  const destinationLabel = [city, country].filter(Boolean).join(', ') || 'Dubai, UAE';
  const destinationCurrency = currencyService.getDestinationCurrency(country, city);
  const fx = await currencyService.getRates();
  const gemini = await generateWithGemini({
    city: city || destinationLabel,
    country,
    budget,
    durationDays,
    travelStyle,
    interests,
    categories,
    ageSuitability,
    currency: 'USD'
  });

  const rawList = gemini.items || pickExampleTemplate(city, country).map((item) => ({ ...item, _source: 'curated_reference' }));
  let activities = rawList
    .map((item) => validateActivity(item, { destinationLabel, currency: 'USD' }))
    .filter(Boolean);

  // Deduplicate by normalized name
  const seen = new Set();
  activities = activities.filter((a) => {
    const key = normalizeKey(a.name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Attach INR and destination country currency equivalents
  activities = activities.map((act) => {
    const srcCur = act.currency || 'USD';
    const priceInINR = currencyService.convert(act.estimatedPrice, srcCur, 'INR', fx.rates);
    const priceInDestination = currencyService.convert(act.estimatedPrice, srcCur, destinationCurrency, fx.rates);
    return {
      ...act,
      sourceCurrency: srcCur,
      estimatedPriceUSD: act.estimatedPrice,
      estimatedPrice: priceInINR != null ? Math.round(priceInINR) : act.estimatedPrice,
      currency: 'INR',
      priceInINR: priceInINR != null ? Math.round(priceInINR) : null,
      priceInDestination,
      destinationCurrency
    };
  });

  // Enrich up to 8 activities with unique photos & live factual data (respecting API quotas)
  if (verifyLive) {
    const usedImages = new Set();
    const enriched = await Promise.all(activities.map(async (act, idx) => {
      let current = act;
      if (idx < 8 && process.env.SERPAPI_API_KEY) {
        current = await enrichWithSerpApi(current, destinationLabel);
      }
      if ((current.imageSource === 'category_unsplash' || usedImages.has(current.image)) && process.env.UNSPLASH_ACCESS_KEY && idx < 10) {
        const photo = await fetchUnsplashPhoto(`${act.name} ${city || country || ''}`);
        if (photo && !usedImages.has(photo.url)) {
          current = {
            ...current,
            image: photo.url,
            gallery: [...new Set([...photo.gallery, ...current.gallery])],
            imageSource: photo.source,
            imageAttribution: photo.attribution
          };
        }
      }
      usedImages.add(current.image);
      return current;
    }));
    activities = enriched;
  }

  return {
    destination: destinationLabel,
    city: city || '',
    country: country || '',
    baseCurrency: 'INR',
    destinationCurrency,
    exchangeRate: {
      freshness: fx.freshness,
      fetchedAt: fx.fetchedAt,
      inrPerDestinationUnit: destinationCurrency === 'INR'
        ? 1
        : currencyService.convert(1, destinationCurrency, 'INR', fx.rates),
      rates: fx.rates
    },
    aiUsed: gemini.aiUsed,
    source: gemini.aiUsed ? 'gemini' : 'curated_reference',
    verificationEnabled: Boolean(process.env.SERPAPI_API_KEY || process.env.GOOGLE_MAPS_API_KEY),
    unsplashEnabled: Boolean(process.env.UNSPLASH_ACCESS_KEY),
    message: gemini.message,
    categories: ACTIVITY_CATEGORIES,
    activities,
    fetchedAt: new Date().toISOString()
  };
}

function findAvailableSlot(day, durationHours, flightBlocks = [], preferredTime = null) {
  const durationMins = Math.round((Number(durationHours) || 2) * 60);
  const occupied = (day.activities || [])
    .map((a) => {
      const start = toMinutes(a.time);
      if (start == null) return null;
      const dur = Math.round((Number(a.duration) || 1.5) * 60);
      return [start, start + dur];
    })
    .filter(Boolean);

  // Reserve gentle meal windows if empty
  const mealBuffers = [[12 * 60 + 30, 13 * 60 + 30], [19 * 60, 20 * 60]];

  const candidates = [];
  if (preferredTime && toMinutes(preferredTime) != null) candidates.push(toMinutes(preferredTime));
  for (let m = 9 * 60; m <= 20 * 60; m += 30) {
    candidates.push(m);
  }

  const overlaps = (start, end, ranges) => ranges.some(([rs, re]) => start < re && end > rs);

  for (const start of candidates) {
    const end = start + durationMins;
    if (end > 22 * 60) continue;
    if (overlapsJourney(start, flightBlocks) || overlaps(start, end, flightBlocks)) continue;
    if (overlaps(start, end, occupied)) continue;
    if (overlaps(start, end, mealBuffers)) continue;
    return `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`;
  }
  // Secondary pass without meal buffer constraint
  for (const start of candidates) {
    const end = start + durationMins;
    if (end > 22 * 60 + 30) continue;
    if (overlapsJourney(start, flightBlocks) || overlaps(start, end, flightBlocks)) continue;
    if (overlaps(start, end, occupied)) continue;
    return `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`;
  }
  return '10:00';
}

async function addActivityToTrip(tripId, userId, { activity, dayIndex = 0, preferredTime = null, replaceActivityIndex = null }) {
  if (!activity?.name) {
    const err = new Error('Activity details are required.');
    err.status = 400;
    throw err;
  }
  const trip = await tripService.getTripById(tripId, userId);
  if (!trip) {
    const err = new Error('Trip not found.');
    err.status = 404;
    throw err;
  }
  const itinerary = Array.isArray(trip.itinerary)
    ? trip.itinerary.map((d) => ({ ...d, activities: [...(d.activities || [])] }))
    : [];
  if (!itinerary[dayIndex]) {
    const err = new Error('Selected trip day does not exist.');
    err.status = 400;
    throw err;
  }

  // Prevent duplicates across entire trip (unless explicitly replacing)
  const normName = normalizeKey(activity.name);
  if (replaceActivityIndex == null) {
    const duplicateDay = itinerary.findIndex((d) =>
      (d.activities || []).some((a) => normalizeKey(a.activity) === normName)
    );
    if (duplicateDay !== -1) {
      const err = new Error(`"${activity.name}" is already in Day ${duplicateDay + 1} of this trip.`);
      err.status = 409;
      throw err;
    }
  }

  const travel = trip.preferences?.travel || {};
  const selectedFlight = (travel.flightCache?.offers || []).find((f) => f.id === travel.selectedFlightId);
  const windows = selectedFlight ? flightWindows([selectedFlight]) : [];
  const blocks = blocksForDay(itinerary[dayIndex].date, windows);

  const slotTime = preferredTime || findAvailableSlot(itinerary[dayIndex], activity.durationHours || 2, blocks, null);
  const newEntry = {
    time: slotTime,
    activity: activity.name,
    category: activity.category === 'food' ? 'food' : (activity.category === 'shopping' ? 'shopping' : (activity.category === 'adventure' || activity.category === 'hiking' ? 'adventure' : 'attraction')),
    activityCategory: activity.category,
    duration: Number(activity.durationHours) || 2,
    cost: activity.estimatedPrice != null ? Number(activity.estimatedPrice) : null,
    currency: activity.currency || trip.budget?.currency || 'USD',
    priceStatus: activity.estimatedPrice != null ? 'estimated' : 'unavailable',
    source: activity.verifiedByProvider ? 'serpapi' : (activity.recommendationSource || 'explore_activities'),
    verified: Boolean(activity.verifiedByProvider),
    description: activity.shortDescription || activity.description || '',
    image: activity.image || null,
    mapsUrl: activity.mapsUrl || null,
    rating: activity.rating ?? null,
    openingHoursNote: activity.openingHours?.length ? activity.openingHours[0] : null,
    location: {
      name: activity.location?.name || activity.name,
      address: activity.location?.address || activity.destination || '',
      coordinates: activity.location?.coordinates || undefined
    }
  };

  if (replaceActivityIndex != null && itinerary[dayIndex].activities[replaceActivityIndex]) {
    itinerary[dayIndex].activities[replaceActivityIndex] = newEntry;
  } else {
    itinerary[dayIndex].activities.push(newEntry);
  }

  const updated = await tripService.updateTrip(trip.id || trip._id, userId, { itinerary });
  return travelService.recompute(updated, userId, { withRoutes: false });
}

async function reorderActivities(tripId, userId, { dayIndex, fromIndex, toIndex }) {
  const trip = await tripService.getTripById(tripId, userId);
  if (!trip) {
    const err = new Error('Trip not found.');
    err.status = 404;
    throw err;
  }
  const itinerary = Array.isArray(trip.itinerary)
    ? trip.itinerary.map((d) => ({ ...d, activities: [...(d.activities || [])] }))
    : [];
  const day = itinerary[dayIndex];
  if (!day || !day.activities[fromIndex] || !day.activities[toIndex]) {
    const err = new Error('Invalid activity reorder indices.');
    err.status = 400;
    throw err;
  }
  const times = day.activities.map((a) => a.time);
  const [moved] = day.activities.splice(fromIndex, 1);
  day.activities.splice(toIndex, 0, moved);
  // Re-assign original time slots to preserve chronological order visually
  day.activities = day.activities.map((a, idx) => ({
    ...a,
    time: times[idx] || a.time
  }));
  const updated = await tripService.updateTrip(trip.id || trip._id, userId, { itinerary });
  return travelService.recompute(updated, userId, { withRoutes: false });
}

module.exports = {
  ACTIVITY_CATEGORIES,
  getCategories,
  discoverActivities,
  addActivityToTrip,
  reorderActivities,
  findAvailableSlot
};
