const supabase = require('../config/supabase');
const localStore = require('./localStore');

function normalizeTrip(trip) {
  if (!trip) return trip;
  const startDate = trip.startDate || trip.start_date;
  const endDate = trip.endDate || trip.end_date;
  const totalCost = trip.totalCost ?? trip.total_cost ?? 0;
  return {
    ...trip,
    _id: trip._id || trip.id,
    id: trip.id || trip._id,
    startDate,
    endDate,
    start_date: trip.start_date || startDate,
    end_date: trip.end_date || endDate,
    totalCost,
    total_cost: trip.total_cost ?? totalCost,
    preferences: trip.preferences || {},
    budget: trip.budget || { total: 0, currency: 'USD' },
    itinerary: Array.isArray(trip.itinerary) ? trip.itinerary : [],
    destination: trip.destination || { city: '', country: '' }
  };
}

class TripService {
  // Create a new trip
  async createTrip(tripData) {
    try {
      if (localStore.isLocalMode()) {
        return normalizeTrip(localStore.createTrip(tripData));
      }
      const { data, error } = await supabase
        .from('trips')
        .insert([
          {
            ...tripData,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        ])
        .select()
        .single();

      if (error) throw error;
      return normalizeTrip(data);
    } catch (error) {
      throw error;
    }
  }

  // Get trips by user ID
  async getTripsByUserId(userId, options = {}) {
    try {
      const { status, limit = 10, page = 1 } = options;

      if (localStore.isLocalMode()) {
        const result = localStore.getTripsByUserId(userId, { status, limit, page });
        return { ...result, trips: result.trips.map(normalizeTrip) };
      }
      
      let query = supabase
        .from('trips')
        .select(`
          *,
          users!trips_user_id_fkey (
            id,
            name,
            email
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (status) {
        query = query.eq('status', status);
      }

      // Apply pagination
      const from = (page - 1) * limit;
      const to = from + limit - 1;
      query = query.range(from, to);

      const { data, error } = await query;

      if (error) throw error;

      // Get total count for pagination
      const { count, error: countError } = await supabase
        .from('trips')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      if (countError) throw countError;

      return {
        trips: (data || []).map(normalizeTrip),
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
        currentPage: page
      };
    } catch (error) {
      throw error;
    }
  }

  // Get trip by ID
  async getTripById(tripId, userId = null) {
    try {
      if (localStore.isLocalMode()) {
        return normalizeTrip(localStore.getTripById(tripId, userId));
      }
      let query = supabase
        .from('trips')
        .select(`
          *,
          users!trips_user_id_fkey (
            id,
            name,
            email
          )
        `)
        .eq('id', tripId);

      if (userId) {
        query = query.eq('user_id', userId);
      }

      const { data, error } = await query.single();

      if (error && error.code !== 'PGRST116') throw error;
      return normalizeTrip(data);
    } catch (error) {
      throw error;
    }
  }

  // Update trip
  async updateTrip(tripId, userId, updateData) {
    try {
      const {
        _id,
        id,
        startDate,
        endDate,
        totalCost,
        users,
        created_at,
        ...columns
      } = updateData || {};
      const payload = { ...columns, updated_at: new Date().toISOString() };
      if (startDate && !payload.start_date) payload.start_date = startDate;
      if (endDate && !payload.end_date) payload.end_date = endDate;
      if (totalCost != null && payload.total_cost == null) payload.total_cost = totalCost;
      if (localStore.isLocalMode()) {
        return normalizeTrip(localStore.updateTrip(tripId, userId, payload));
      }
      const { data, error } = await supabase
        .from('trips')
        .update(payload)
        .eq('id', tripId)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;
      return normalizeTrip(data);
    } catch (error) {
      throw error;
    }
  }

  // Delete trip
  async deleteTrip(tripId, userId) {
    try {
      if (localStore.isLocalMode()) {
        return localStore.deleteTrip(tripId, userId);
      }
      const { error } = await supabase
        .from('trips')
        .delete()
        .eq('id', tripId)
        .eq('user_id', userId);

      if (error) throw error;
      return true;
    } catch (error) {
      throw error;
    }
  }

  // Add note to trip
  async addNote(tripId, userId, note) {
    try {
      if (localStore.isLocalMode()) {
        const trip = localStore.getTripById(tripId, userId);
        if (!trip) return null;
        const notes = [...(trip.notes || []), note];
        return normalizeTrip(localStore.updateTrip(tripId, userId, { notes }));
      }
      // First get the current trip to append the note
      const { data: trip, error: fetchError } = await supabase
        .from('trips')
        .select('notes')
        .eq('id', tripId)
        .eq('user_id', userId)
        .single();

      if (fetchError) throw fetchError;

      const currentNotes = trip.notes || [];
      const updatedNotes = [...currentNotes, note];

      const { data, error } = await supabase
        .from('trips')
        .update({
          notes: updatedNotes,
          updated_at: new Date().toISOString()
        })
        .eq('id', tripId)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;
      return normalizeTrip(data);
    } catch (error) {
      throw error;
    }
  }

  // Get trip statistics
  async getTripStats(tripId, userId) {
    try {
      if (localStore.isLocalMode()) {
        const data = localStore.getTripById(tripId, userId);
        if (!data) return null;
        return {
          totalDays: data.duration,
          totalBudget: data.budget?.total || 0,
          spentAmount: data.total_cost || 0,
          remainingBudget: (data.budget?.total || 0) - (data.total_cost || 0),
          activitiesCount: data.itinerary ? data.itinerary.reduce((total, day) => total + (day.activities?.length || 0), 0) : 0,
          averageDailyCost: data.duration > 0 ? (data.total_cost || 0) / data.duration : 0,
          status: data.status
        };
      }
      const { data, error } = await supabase
        .from('trips')
        .select('*')
        .eq('id', tripId)
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      if (!data) return null;

      const stats = {
        totalDays: data.duration,
        totalBudget: data.budget.total,
        spentAmount: data.total_cost || 0,
        remainingBudget: data.budget.total - (data.total_cost || 0),
        activitiesCount: data.itinerary ? data.itinerary.reduce((total, day) => total + (day.activities?.length || 0), 0) : 0,
        averageDailyCost: data.duration > 0 ? (data.total_cost || 0) / data.duration : 0,
        status: data.status
      };

      return stats;
    } catch (error) {
      throw error;
    }
  }

  // Calculate total cost for a trip
  async calculateTotalCost(tripId) {
    try {
      const { data, error } = await supabase
        .from('trips')
        .select('itinerary')
        .eq('id', tripId)
        .single();

      if (error) throw error;

      let totalCost = 0;
      if (data.itinerary) {
        data.itinerary.forEach(day => {
          if (day.activities) {
            day.activities.forEach(activity => {
              totalCost += activity.cost || 0;
            });
          }
        });
      }

      // Update the trip with calculated total cost
      const { data: updatedTrip, error: updateError } = await supabase
        .from('trips')
        .update({
          total_cost: totalCost,
          updated_at: new Date().toISOString()
        })
        .eq('id', tripId)
        .select()
        .single();

      if (updateError) throw updateError;
      return normalizeTrip(updatedTrip);
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new TripService();
