const supabase = require('../config/supabase');
const bcrypt = require('bcryptjs');
const localStore = require('./localStore');

class UserService {
  // Create a new user
  async createUser(userData) {
    try {
      const { name, email, password, preferences = {} } = userData;

      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      if (localStore.isLocalMode()) {
        const data = localStore.createUser({ name, email, password: hashedPassword, preferences });
        const { password: _, ...userWithoutPassword } = data;
        return userWithoutPassword;
      }
      
      const { data, error } = await supabase
        .from('users')
        .insert([
          {
            name,
            email,
            password: hashedPassword,
            preferences,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        ])
        .select()
        .single();

      if (error) throw error;
      
      // Remove password from returned data
      const { password: _, ...userWithoutPassword } = data;
      return userWithoutPassword;
    } catch (error) {
      throw error;
    }
  }

  // Find user by email
  async findByEmail(email) {
    try {
      if (localStore.isLocalMode()) {
        return localStore.findUserByEmail(email);
      }
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    } catch (error) {
      throw error;
    }
  }

  // Find user by ID
  async findById(id) {
    try {
      if (localStore.isLocalMode()) {
        return localStore.findUserById(id);
      }
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    } catch (error) {
      throw error;
    }
  }

  // Update user preferences
  async updatePreferences(userId, preferences) {
    try {
      if (localStore.isLocalMode()) {
        const data = localStore.updateUser(userId, { preferences });
        if (!data) return null;
        const { password: _, ...userWithoutPassword } = data;
        return userWithoutPassword;
      }
      const { data, error } = await supabase
        .from('users')
        .update({
          preferences,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select()
        .single();

      if (error) throw error;
      
      // Remove password from returned data
      const { password: _, ...userWithoutPassword } = data;
      return userWithoutPassword;
    } catch (error) {
      throw error;
    }
  }

  // Compare password
  async comparePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  // Update user
  async updateUser(userId, updateData) {
    try {
      if (localStore.isLocalMode()) {
        const data = localStore.updateUser(userId, updateData);
        if (!data) return null;
        const { password: _, ...userWithoutPassword } = data;
        return userWithoutPassword;
      }
      const { data, error } = await supabase
        .from('users')
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select()
        .single();

      if (error) throw error;
      
      // Remove password from returned data
      const { password: _, ...userWithoutPassword } = data;
      return userWithoutPassword;
    } catch (error) {
      throw error;
    }
  }

  // Delete user
  async deleteUser(userId) {
    try {
      if (localStore.isLocalMode()) {
        return localStore.deleteUser(userId);
      }
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', userId);

      if (error) throw error;
      return true;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new UserService();
