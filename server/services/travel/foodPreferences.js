const { GoogleGenerativeAI } = require('@google/generative-ai');

const INTERESTS = [
  { id: 'local-traditional', label: 'Local traditional food', query: 'traditional local restaurant' },
  { id: 'vegetarian', label: 'Vegetarian food', query: 'vegetarian restaurant' },
  { id: 'non-vegetarian', label: 'Non-vegetarian food', query: 'restaurant' },
  { id: 'street-food', label: 'Street food', query: 'street food' },
  { id: 'restaurants', label: 'Restaurants', query: 'restaurant' },
  { id: 'cafes', label: 'Cafes', query: 'cafe' },
  { id: 'breakfast', label: 'Breakfast', query: 'breakfast restaurant', meal: 'breakfast' },
  { id: 'lunch', label: 'Lunch', query: 'lunch restaurant', meal: 'lunch' },
  { id: 'dinner', label: 'Dinner', query: 'dinner restaurant', meal: 'dinner' },
  { id: 'desserts', label: 'Desserts', query: 'dessert cafe', meal: 'desserts' }
];

function dietQuery(diet) {
  if (diet === 'vegetarian') return 'vegetarian';
  if (diet === 'vegan') return 'vegan';
  if (diet === 'halal') return 'halal';
  return null;
}

function fallbackQueries({ destination, diet, interests }) {
  const place = [destination?.city, destination?.country].filter(Boolean).join(', ');
  const selected = INTERESTS.filter((item) => (interests || []).includes(item.id));
  const source = selected.length ? selected : INTERESTS.filter((item) => ['restaurants', 'lunch', 'dinner'].includes(item.id));
  const dietText = dietQuery(diet);
  return {
    source: 'user_preferences',
    cuisineNotes: dietText
      ? `Search is biased toward ${dietText} food because that is the saved preference.`
      : 'Search uses the food interests selected by the traveller.',
    queries: source.slice(0, 6).map((item) => ({
      query: [dietText, item.query, place].filter(Boolean).join(' '),
      interest: item.id,
      mealQuery: item.meal || null
    }))
  };
}

async function interpretFoodPreferences({ destination, diet, interests }) {
  const fallback = fallbackQueries({ destination, diet, interests });
  if (!process.env.GEMINI_API_KEY) {
    return { ...fallback, aiConfigured: false };
  }
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-1.5-pro' });
    const prompt = `You help a travel planner turn food preferences into place-search queries.
Destination: ${destination?.city || ''}, ${destination?.country || ''}
Diet: ${diet || 'unspecified'}
Interests: ${(interests || []).join(', ') || 'restaurants'}

Return JSON only:
{"cuisineNotes":"one sentence about what to search for","queries":[{"query":"short place search","interest":"one interest id","mealQuery":"breakfast|lunch|dinner|desserts|null"}]}

Rules:
- Do not name specific restaurants.
- Do not invent ratings, prices, menus, or opening hours.
- Maximum 6 queries.
- Interest ids must be chosen from: ${INTERESTS.map((item) => item.id).join(', ')}.`;
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return { ...fallback, aiConfigured: true, aiUsed: false };
    const parsed = JSON.parse(match[0]);
    const queries = (parsed.queries || []).slice(0, 6).map((item) => ({
      query: String(item.query || '').slice(0, 140),
      interest: INTERESTS.some((entry) => entry.id === item.interest) ? item.interest : null,
      mealQuery: ['breakfast', 'lunch', 'dinner', 'desserts'].includes(item.mealQuery) ? item.mealQuery : null
    })).filter((item) => item.query);
    if (!queries.length) return { ...fallback, aiConfigured: true, aiUsed: false };
    return {
      source: 'gemini',
      aiConfigured: true,
      aiUsed: true,
      cuisineNotes: String(parsed.cuisineNotes || fallback.cuisineNotes).slice(0, 400),
      queries
    };
  } catch (error) {
    console.error('Food preference interpretation failed:', error.message);
    return { ...fallback, aiConfigured: true, aiUsed: false, message: 'Gemini could not refine the food search, so traveller-selected interests were used.' };
  }
}

module.exports = {
  INTERESTS,
  fallbackQueries,
  interpretFoodPreferences
};
