const { GoogleGenerativeAI } = require('@google/generative-ai');
const serpapiService = require('./serpapiService');

class GeminiService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // Use a current, supported Gemini model (configurable via GEMINI_MODEL)
    this.model = this.genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-1.5-pro' });
  }

  // Generate AI-powered itinerary using Gemini
  async generateItinerary({ destination, duration, budget, preferences, travelers, startDate }) {
    try {
      // First, get real places data from SerpAPI
      const placesData = await this.getRealPlacesData(destination, preferences);
      
      const prompt = this.buildItineraryPrompt({
        destination,
        duration,
        budget,
        preferences,
        travelers,
        placesData,
        startDate
      });

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Parse the JSON response from Gemini
      const itinerary = this.parseItineraryResponse(text, destination, duration, budget, startDate);
      return itinerary;
    } catch (error) {
      console.error('Gemini API error:', error);
      // Fallback to sample itinerary if API fails
      return this.generateSampleItinerary({ destination, duration, budget, preferences, travelers, startDate });
    }
  }

  // Get real places data from SerpAPI
  async getRealPlacesData(destination, preferences) {
    try {
      const location = `${destination.city}, ${destination.country}`;
      const placesData = {};

      // Get attractions
      if (preferences.activities?.includes('sightseeing') || !preferences.activities) {
        const attractions = await serpapiService.searchAttractions({
          location: { lat: destination.lat || 40.7128, lng: destination.lng || -74.0060 },
          type: 'attractions'
        });
        placesData.attractions = attractions.places || [];
      }

      // Get restaurants
      if (preferences.activities?.includes('food') || !preferences.activities) {
        const restaurants = await serpapiService.searchRestaurants({
          location: { lat: destination.lat || 40.7128, lng: destination.lng || -74.0060 },
          cuisine: preferences.cuisine || 'local'
        });
        placesData.restaurants = restaurants.places || [];
      }

      // Get coffee shops
      const coffeeShops = await serpapiService.searchPlaces({
        query: 'coffee shops',
        location: { lat: destination.lat || 40.7128, lng: destination.lng || -74.0060 }
      });
      placesData.coffeeShops = coffeeShops.places || [];

      return placesData;
    } catch (error) {
      console.error('Error fetching places data:', error);
      return {};
    }
  }

  buildItineraryPrompt({ destination, duration, budget, preferences, travelers, placesData = {}, startDate }) {
    return `
Create a detailed travel itinerary for ${destination.city}, ${destination.country} for ${duration} days.

Travel Details:
- Destination: ${destination.city}, ${destination.country}
- Duration: ${duration} days
- Budget: ${budget.total} ${budget.currency} (${budget.per_day || budget.perDay || ''} per day)
- Start date: ${startDate || 'unspecified'}
- Travelers: ${travelers} people
- Preferences: ${JSON.stringify(preferences)}
- Food interests: ${Array.isArray(preferences?.foodInterests) ? preferences.foodInterests.join(', ') : 'unspecified'}

Available Places Data:
- Attractions: ${JSON.stringify(placesData.attractions?.slice(0, 10) || [])}
- Restaurants: ${JSON.stringify(placesData.restaurants?.slice(0, 10) || [])}
- Coffee Shops: ${JSON.stringify(placesData.coffeeShops?.slice(0, 5) || [])}

Please create a day-by-day itinerary with the following structure for each day:
- Date (in YYYY-MM-DD format)
- 3-5 activities with specific times, locations, and descriptions
- Estimated costs for each activity
- Weather considerations
- Transportation suggestions

Format the response as a JSON array where each day contains:
{
  "date": "YYYY-MM-DD",
  "activities": [
    {
      "time": "HH:MM",
      "activity": "Activity name",
      "location": {
        "name": "Location name",
        "address": "Full address",
        "coordinates": {
          "lat": latitude,
          "lng": longitude
        }
      },
      "duration": hours,
      "cost": amount,
      "description": "Detailed description",
      "category": "attraction|food|shopping|entertainment|transport"
    }
  ],
  "totalCost": daily_total,
  "weather": {
    "condition": "sunny|cloudy|rainy|etc",
    "temperature": celsius,
    "humidity": percentage
  }
}

Make sure the itinerary is realistic, culturally appropriate, and fits within the budget. Include a mix of popular attractions, local experiences, and free activities.
    `.trim();
  }

  parseItineraryResponse(text, destination, duration, budget, startDate) {
    try {
      // Extract JSON from the response (Gemini might include extra text)
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const itinerary = JSON.parse(jsonMatch[0]);
        return this.validateAndFormatItinerary(itinerary, destination, duration, budget, startDate);
      }
    } catch (error) {
      console.error('Error parsing Gemini response:', error);
    }

    // Fallback to sample itinerary
    return this.generateSampleItinerary({ destination, duration, budget, preferences: {}, travelers: 1, startDate });
  }

  validateAndFormatItinerary(itinerary, destination, duration, budget, startDate) {
    // Ensure we have the right number of days
    if (itinerary.length !== duration) {
      console.warn(`Expected ${duration} days, got ${itinerary.length} days`);
    }

    // Validate and format each day
    return itinerary.map((day, index) => {
      const date = shiftDate(startDate, index) || day.date;

      return {
        date,
        activities: (day.activities || []).map((activity) => ({
          ...activity,
          priceStatus: activity.priceStatus || 'estimated',
          source: activity.source || 'ai_itinerary',
          verified: false,
          costNote: 'Estimated by the itinerary model. This is not a confirmed ticket or menu price.'
        })),
        totalCost: day.totalCost || 0,
        totalCostNote: 'Sum of model estimates unless a later provider price replaces an item.',
        weather: day.weather || null
      };
    });
  }

  // Fallback sample itinerary generator
  generateSampleItinerary({ destination, duration, budget, preferences, travelers, startDate }) {
    const itinerary = [];
    const selectedActivities = preferences.activities || ['sightseeing', 'food'];

    for (let day = 0; day < duration; day++) {
      const currentDate = shiftDate(startDate, day) || new Date(Date.now() + day * 86400000).toISOString().split('T')[0];
      
      const dayPlan = {
        date: currentDate,
        activities: [],
        totalCost: 0,
        weather: {
          condition: 'sunny',
          temperature: 25,
          humidity: 60
        }
      };

      // Generate activities for the day
      const numActivities = Math.floor(Math.random() * 4) + 2; // 2-5 activities per day
      
      for (let i = 0; i < numActivities; i++) {
        const activity = {
          time: `${9 + i * 3}:00`,
          activity: `Sample ${selectedActivities[i % selectedActivities.length]} activity`,
          location: {
            name: `${destination.city} Attraction ${i + 1}`,
            address: `Sample Address ${i + 1}, ${destination.city}`,
            coordinates: {
              lat: 40.7128 + (Math.random() - 0.5) * 0.1,
              lng: -74.0060 + (Math.random() - 0.5) * 0.1
            }
          },
          duration: 2,
          cost: Math.floor((budget.per_day || budget.perDay || 0) / numActivities),
          priceStatus: 'estimated',
          source: 'fallback_sample',
          verified: false,
          costNote: 'Placeholder estimate used because itinerary generation failed. It is not a live price.',
          description: `A sample ${selectedActivities[i % selectedActivities.length]} suggestion in ${destination.city}. Replace it with a verified place.`,
          category: 'attraction'
        };
        
        dayPlan.activities.push(activity);
        dayPlan.totalCost += activity.cost;
      }

      itinerary.push(dayPlan);
    }

    return itinerary;
  }
}

function shiftDate(startDate, offset) {
  if (!startDate) return null;
  const cursor = new Date(`${startDate}T00:00:00Z`);
  if (Number.isNaN(cursor.getTime())) return null;
  cursor.setUTCDate(cursor.getUTCDate() + offset);
  return cursor.toISOString().slice(0, 10);
}

module.exports = new GeminiService();
