const fs = require('fs');
const path = require('path');

const envFile = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const env = {};
envFile.split(/\r?\n/).forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let value = match[2] || '';
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    else if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
    env[match[1]] = value;
  }
});

const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function testTables() {
  console.log('--- Testing table schemas via supabase client ---');

  // Let's test all possible tables that could exist
  const candidateTables = [
    'categories',
    'products',
    'product_variants',
    'product_images',
    'product_pricing',
    'bulk_price_tiers',
    'pricing_tiers',
    'store_settings',
    'profiles',
    'orders',
    'bulk_quotes'
  ];

  for (const table of candidateTables) {
    const { data, error } = await supabase.from(table).select('*').limit(2);
    if (error) {
      console.log(`[${table}]: NOT ACCESSIBLE (${error.code}) - ${error.message}`);
    } else {
      console.log(`[${table}]: EXISTS! Rows: ${data.length}`);
      if (data.length > 0) {
        console.log(`  Columns:`, Object.keys(data[0]));
        console.log(`  Sample:`, JSON.stringify(data[0], null, 2));
      } else {
        console.log(`  (Table is empty)`);
      }
    }
  }

  // Storage buckets check
  const { data: buckets, error: bErr } = await supabase.storage.listBuckets();
  if (bErr) {
    console.log('Storage buckets error:', bErr.message);
  } else {
    console.log('Storage buckets count:', buckets.length);
    buckets.forEach(b => console.log(`  Bucket: ${b.name} (public: ${b.public})`));
  }
}

testTables();
