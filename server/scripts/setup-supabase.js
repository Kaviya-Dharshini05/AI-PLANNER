const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY; // Use service role key for admin operations

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function setupDatabase() {
  try {
    console.log('🚀 Setting up Supabase database...');

    // Create storage bucket for images
    const { data: bucketData, error: bucketError } = await supabase.storage
      .createBucket('travel-images', {
        public: true,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
        fileSizeLimit: 5242880 // 5MB
      });

    if (bucketError && bucketError.message !== 'Bucket already exists') {
      console.error('Error creating storage bucket:', bucketError);
    } else {
      console.log('✅ Storage bucket created successfully');
    }

    // Set up storage policies
    const storagePolicies = [
      {
        name: 'Public images are viewable by everyone',
        policy: `CREATE POLICY "Public images are viewable by everyone" ON storage.objects FOR SELECT USING (bucket_id = 'travel-images');`
      },
      {
        name: 'Users can upload images',
        policy: `CREATE POLICY "Users can upload images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'travel-images' AND auth.role() = 'authenticated');`
      },
      {
        name: 'Users can update own images',
        policy: `CREATE POLICY "Users can update own images" ON storage.objects FOR UPDATE USING (bucket_id = 'travel-images' AND auth.uid()::text = (storage.foldername(name))[1]);`
      },
      {
        name: 'Users can delete own images',
        policy: `CREATE POLICY "Users can delete own images" ON storage.objects FOR DELETE USING (bucket_id = 'travel-images' AND auth.uid()::text = (storage.foldername(name))[1]);`
      }
    ];

    for (const policy of storagePolicies) {
      try {
        const { error } = await supabase.rpc('exec_sql', { sql: policy.policy });
        if (error && !error.message.includes('already exists')) {
          console.error(`Error creating policy ${policy.name}:`, error);
        } else {
          console.log(`✅ Policy ${policy.name} created successfully`);
        }
      } catch (err) {
        console.log(`⚠️  Policy ${policy.name} might already exist or need manual creation`);
      }
    }

    console.log('🎉 Database setup completed successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Make sure your .env file has the correct Supabase credentials');
    console.log('2. Run the SQL schema file in your Supabase SQL editor');
    console.log('3. Start your application with: npm run dev');

  } catch (error) {
    console.error('❌ Error setting up database:', error);
    process.exit(1);
  }
}

// Run setup if this file is executed directly
if (require.main === module) {
  setupDatabase();
}

module.exports = setupDatabase;
