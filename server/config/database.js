const supabase = require('./supabase');
const localStore = require('../services/localStore');

const connectDB = async () => {
  try {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
      throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY');
    }
    const { error } = await supabase.from('users').select('count').limit(1);

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    localStore.setMode('supabase', null);
    console.log('🗄️  Supabase Connected Successfully');
  } catch (error) {
    const allowFallback = process.env.ALLOW_LOCAL_DEV_FALLBACK !== 'false' && process.env.NODE_ENV !== 'production';
    if (allowFallback) {
      localStore.setMode('local_dev_fallback', error.message || 'Supabase unreachable');
      console.warn('⚠️  Supabase unreachable:', error.message);
      console.warn(`⚠️  Falling back to LOCAL DEV JSON STORAGE (${localStore.DATA_FILE})`);
      console.warn('    Auth (bcrypt + JWT) and trips still work locally. Restore SUPABASE_URL in server/.env for cloud persistence.');
      return;
    }
    console.error('❌ Supabase connection error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
