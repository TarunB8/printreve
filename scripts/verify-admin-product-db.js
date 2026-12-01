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

async function verify() {
  console.log('================================================================');
  console.log('PRINTREVE - ADMIN PRODUCT MANAGEMENT DATABASE VERIFICATION');
  console.log('================================================================');
  console.log(`Target Supabase URL: ${env.NEXT_PUBLIC_SUPABASE_URL}`);
  console.log('----------------------------------------------------------------');

  const results = {
    logicalTables: {},
    categoriesData: null,
    productsData: null,
    storage: null,
  };

  // 1. Test each required table
  const requiredTables = [
    'categories',
    'products',
    'product_variants',
    'product_images',
    'product_pricing',
    'bulk_price_tiers',
    'profiles',
    'orders',
    'bulk_quotes'
  ];

  for (const table of requiredTables) {
    const { data, error } = await supabase.from(table).select('*').limit(5);
    if (error) {
      results.logicalTables[table] = {
        exists: false,
        error: error.message,
        code: error.code
      };
      console.log(`❌ Table [${table}]: NOT ACCESSIBLE -> ${error.message}`);
    } else {
      results.logicalTables[table] = {
        exists: true,
        count: data.length,
        columns: data.length > 0 ? Object.keys(data[0]) : 'Empty table'
      };
      console.log(`✅ Table [${table}]: EXISTS (${data.length} sample rows loaded)`);
    }
  }

  // 2. Test categories content
  console.log('\n--- Category Verification ---');
  if (results.logicalTables['categories']?.exists) {
    const { data: cats, error: cErr } = await supabase.from('categories').select('*').order('display_order');
    if (cErr) {
      console.log(`❌ Error querying categories: ${cErr.message}`);
    } else {
      console.log(`Found ${cats.length} categories:`);
      cats.forEach(c => console.log(`   - [${c.slug}] ${c.name} (active: ${c.is_active}, order: ${c.display_order})`));
      results.categoriesData = cats;
    }
  } else {
    console.log('⚠️ Categories table does not exist in schema yet.');
  }

  // 3. Test products content & preservation of existing records
  console.log('\n--- Products & Data Preservation ---');
  if (results.logicalTables['products']?.exists) {
    const { data: prods, error: pErr } = await supabase.from('products').select('*');
    if (pErr) {
      console.log(`❌ Error querying products: ${pErr.message}`);
    } else {
      console.log(`Existing products preserved: ${prods.length} records`);
      prods.forEach(p => console.log(`   - ${p.name} (Price: ₹${p.price}, Base: ₹${p.base_price || 'N/A'}, Category: ${p.category_id || p.category}, Status: ${p.status || 'N/A'})`));
      results.productsData = prods;
    }
  }

  // 4. Test storage buckets
  console.log('\n--- Storage Buckets ---');
  const { data: buckets, error: bErr } = await supabase.storage.listBuckets();
  if (bErr) {
    console.log(`ℹ️ Storage buckets query (anon client): ${bErr.message}`);
  } else {
    console.log(`Available buckets (${buckets.length}):`);
    buckets.forEach(b => console.log(`   - ${b.name} (public: ${b.public})`));
    results.storage = buckets;
  }

  console.log('\n================================================================');
  return results;
}

verify();
