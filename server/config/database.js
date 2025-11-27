const supabase = require('./supabase');

const connectDB = async () => {
  try {
    // Test the connection by making a simple query
    const { data, error } = await supabase.from('users').select('count').limit(1);
    
    if (error && error.code !== 'PGRST116') { // PGRST116 is "relation does not exist" which is expected for new projects
      throw error;
    }

    console.log('🗄️  Supabase Connected Successfully');
  } catch (error) {
    console.error('❌ Supabase connection error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
