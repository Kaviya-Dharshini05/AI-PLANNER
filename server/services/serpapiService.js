const axios = require('axios');

class SerpApiService {
  constructor() {
    this.apiKey = process.env.SERPAPI_API_KEY;
    this.baseUrl = 'https://serpapi.com/search.json';
  }

  // Search for places using Google Maps via SerpAPI
  async searchPlaces({ query, location, type, radius = 5000 }) {
    try {
      const params = {
        engine: 'google_maps',
        q: query,
        api_key: this.apiKey,
        type: 'search'
      };

      // Add location if provided
      if (location) {
        if (typeof location === 'string') {
          params.ll = location;
        } else if (location.lat && location.lng) {
          params.ll = `@${location.lat},${location.lng},14z`;
        }
      }

      // Add type filter if provided
      if (type) {
        params.q = `${query} ${type}`;
      }

      const response = await axios.get(this.baseUrl, { params });
      
      if (response.data.error) {
        throw new Error(response.data.error);
      }

      return this.formatPlacesData(response.data);
    } catch (error) {
      console.error('SerpAPI search error:', error);
      throw error;
    }
  }

  // Search for specific types of places (restaurants, attractions, etc.)
  async searchByType({ type, location, radius = 5000 }) {
    try {
      const params = {
        engine: 'google_maps',
        q: type,
        api_key: this.apiKey,
        type: 'search'
      };

      if (location) {
        if (typeof location === 'string') {
          params.ll = location;
        } else if (location.lat && location.lng) {
          params.ll = `@${location.lat},${location.lng},14z`;
        }
      }

      const response = await axios.get(this.baseUrl, { params });
      
      if (response.data.error) {
        throw new Error(response.data.error);
      }

      return this.formatPlacesData(response.data);
    } catch (error) {
      console.error('SerpAPI type search error:', error);
      throw error;
    }
  }

  // Get place details by place_id
  async getPlaceDetails(placeId) {
    try {
      const params = {
        engine: 'google_maps',
        place_id: placeId,
        api_key: this.apiKey
      };

      const response = await axios.get(this.baseUrl, { params });
      
      if (response.data.error) {
        throw new Error(response.data.error);
      }

      return this.formatPlaceDetails(response.data);
    } catch (error) {
      console.error('SerpAPI place details error:', error);
      throw error;
    }
  }

  // Search for restaurants near a location
  async searchRestaurants({ location, cuisine, radius = 1000 }) {
    try {
      let query = 'restaurants';
      if (cuisine) {
        query = `${cuisine} restaurants`;
      }

      return await this.searchPlaces({
        query,
        location,
        type: 'restaurant',
        radius
      });
    } catch (error) {
      console.error('SerpAPI restaurants search error:', error);
      throw error;
    }
  }

  // Search for attractions near a location
  async searchAttractions({ location, type = 'attractions', radius = 5000 }) {
    try {
      return await this.searchPlaces({
        query: type,
        location,
        radius
      });
    } catch (error) {
      console.error('SerpAPI attractions search error:', error);
      throw error;
    }
  }

  // Format places data from SerpAPI response
  formatPlacesData(data) {
    if (!data.local_results || !Array.isArray(data.local_results)) {
      return { places: [] };
    }

    const places = data.local_results.map((place, index) => ({
      id: place.place_id || `place_${index}`,
      name: place.title || 'Unknown Place',
      type: this.determinePlaceType(place.type_id || place.type),
      rating: place.rating || 0,
      reviews: place.reviews || 0,
      priceLevel: this.parsePriceLevel(place.price),
      location: {
        lat: place.gps_coordinates?.latitude || 0,
        lng: place.gps_coordinates?.longitude || 0,
        address: place.address || 'Address not available'
      },
      photos: place.thumbnail ? [place.thumbnail] : [],
      openingHours: place.hours || 'Hours not available',
      openState: place.open_state || 'Unknown',
      description: place.description || '',
      phone: place.phone || '',
      website: place.website || '',
      placeId: place.place_id,
      dataId: place.data_id,
      userReview: place.user_review || '',
      serviceOptions: place.service_options || {},
      extensions: place.extensions || [],
      operatingHours: place.operating_hours || {}
    }));

    return { places };
  }

  // Format place details from SerpAPI response
  formatPlaceDetails(data) {
    if (!data.local_results || data.local_results.length === 0) {
      return null;
    }

    const place = data.local_results[0];
    return {
      id: place.place_id,
      name: place.title,
      type: this.determinePlaceType(place.type_id || place.type),
      rating: place.rating || 0,
      reviews: place.reviews || 0,
      priceLevel: this.parsePriceLevel(place.price),
      location: {
        lat: place.gps_coordinates?.latitude || 0,
        lng: place.gps_coordinates?.longitude || 0,
        address: place.address || 'Address not available'
      },
      photos: place.thumbnail ? [place.thumbnail] : [],
      openingHours: place.hours || 'Hours not available',
      openState: place.open_state || 'Unknown',
      description: place.description || '',
      phone: place.phone || '',
      website: place.website || '',
      userReview: place.user_review || '',
      serviceOptions: place.service_options || {},
      extensions: place.extensions || [],
      operatingHours: place.operating_hours || {},
      reviewsLink: place.reviews_link || '',
      photosLink: place.photos_link || ''
    };
  }

  // Determine place type from SerpAPI data
  determinePlaceType(typeId) {
    const typeMap = {
      'coffee_shop': 'coffee',
      'restaurant': 'restaurant',
      'tourist_attraction': 'attraction',
      'museum': 'museum',
      'park': 'park',
      'shopping_mall': 'shopping',
      'lodging': 'hotel',
      'gas_station': 'gas_station',
      'hospital': 'hospital',
      'bank': 'bank',
      'pharmacy': 'pharmacy',
      'gym': 'gym',
      'movie_theater': 'entertainment',
      'night_club': 'nightlife',
      'bar': 'bar'
    };

    return typeMap[typeId] || 'place';
  }

  // Parse price level from SerpAPI price string
  parsePriceLevel(priceString) {
    if (!priceString) return 0;
    
    const priceMap = {
      'Free': 0,
      '$': 1,
      '$$': 2,
      '$$$': 3,
      '$$$$': 4
    };

    // Handle ranges like "$1–10"
    if (priceString.includes('$')) {
      const dollarCount = (priceString.match(/\$/g) || []).length;
      return Math.min(dollarCount, 4);
    }

    return priceMap[priceString] || 0;
  }

  // Get reviews for a place
  async getPlaceReviews(placeId) {
    try {
      const params = {
        engine: 'google_maps_reviews',
        place_id: placeId,
        api_key: this.apiKey
      };

      const response = await axios.get(this.baseUrl, { params });
      
      if (response.data.error) {
        throw new Error(response.data.error);
      }

      return this.formatReviewsData(response.data);
    } catch (error) {
      console.error('SerpAPI reviews error:', error);
      throw error;
    }
  }

  // Get photos for a place
  async getPlacePhotos(placeId) {
    try {
      const params = {
        engine: 'google_maps_photos',
        place_id: placeId,
        api_key: this.apiKey
      };

      const response = await axios.get(this.baseUrl, { params });
      
      if (response.data.error) {
        throw new Error(response.data.error);
      }

      return this.formatPhotosData(response.data);
    } catch (error) {
      console.error('SerpAPI photos error:', error);
      throw error;
    }
  }

  // Format reviews data
  formatReviewsData(data) {
    if (!data.reviews || !Array.isArray(data.reviews)) {
      return { reviews: [] };
    }

    const reviews = data.reviews.map(review => ({
      author: review.user?.name || 'Anonymous',
      rating: review.rating || 0,
      text: review.snippet || '',
      date: review.date || '',
      profilePhoto: review.user?.thumbnail || '',
      helpful: review.helpful || 0
    }));

    return { reviews };
  }

  // Format photos data
  formatPhotosData(data) {
    if (!data.photos || !Array.isArray(data.photos)) {
      return { photos: [] };
    }

    const photos = data.photos.map(photo => ({
      url: photo.image || '',
      thumbnail: photo.thumbnail || '',
      title: photo.title || '',
      attribution: photo.attribution || ''
    }));

    return { photos };
  }
}

module.exports = new SerpApiService();
