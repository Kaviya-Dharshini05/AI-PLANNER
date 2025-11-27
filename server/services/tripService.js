const supabase = require('../config/supabase');

class TripService {
  // Create a new trip
  async createTrip(tripData) {
    try {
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
      return data;
    } catch (error) {
      throw error;
    }
  }

  // Get trips by user ID
  async getTripsByUserId(userId, options = {}) {
    try {
      const { status, limit = 10, page = 1 } = options;
      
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
        trips: data || [],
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
      return data;
    } catch (error) {
      throw error;
    }
  }

  // Update trip
  async updateTrip(tripId, userId, updateData) {
    try {
      const { data, error } = await supabase
        .from('trips')
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('id', tripId)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      throw error;
    }
  }

  // Delete trip
  async deleteTrip(tripId, userId) {
    try {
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
      return data;
    } catch (error) {
      throw error;
    }
  }

  // Get trip statistics
  async getTripStats(tripId, userId) {
    try {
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
      return updatedTrip;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new TripService();
