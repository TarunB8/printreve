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

async function runDetailedReconciliation() {
  console.log('========================================================================');
  console.log('STEP 1: EXACT DATABASE COUNTS');
  console.log('========================================================================');

  const tables = [
    'categories',
    'products',
    'product_variants',
    'product_images',
    'product_pricing',
    'bulk_price_tiers',
    'orders',
    'bulk_quotes',
    'profiles'
  ];

  const counts = {};
  for (const table of tables) {
    const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
    if (error) {
      console.log(`[${table}]: COUNT ERROR: ${error.message}`);
      counts[table] = `ERROR: ${error.message}`;
    } else {
      console.log(`[${table}]: Exact Count = ${count}`);
      counts[table] = count;
    }
  }

  console.log('\n========================================================================');
  console.log('STEP 2: ALL PRODUCTS INSPECTION & CATEGORY MAPPING');
  console.log('========================================================================');

  const { data: categories, error: cErr } = await supabase.from('categories').select('*').order('display_order');
  console.log('Categories in DB:');
  const categoryMap = {};
  if (categories) {
    categories.forEach(c => {
      categoryMap[c.id] = c;
      console.log(`  - ID: ${c.id} | Slug: ${c.slug} | Name: ${c.name} | Active: ${c.is_active}`);
    });
  }

  const { data: products, error: pErr } = await supabase.from('products').select('*').order('created_at');
  console.log(`\nProducts in DB (${products ? products.length : 0} items):`);
  if (products) {
    products.forEach((p, idx) => {
      const catObj = categoryMap[p.category_id];
      console.log(`\n[Product ${idx + 1}]`);
      console.log(`  ID: ${p.id}`);
      console.log(`  Name: ${p.name}`);
      console.log(`  Slug: ${p.slug}`);
      console.log(`  Legacy Category: ${p.category}`);
      console.log(`  Mapped category_id: ${p.category_id} (${catObj ? catObj.name + ' [' + catObj.slug + ']' : 'UNMAPPED/INVALID'})`);
      console.log(`  Style: ${p.style}`);
      console.log(`  Base Price: ₹${p.base_price} (Legacy Price: ₹${p.price})`);
      console.log(`  Status: ${p.status}`);
      console.log(`  Inventory Tracking: ${p.inventory_tracking_enabled}`);
      console.log(`  Original Colors (${p.colors?.length || 0}):`, p.colors?.map(c => c.name));
      console.log(`  Original Sizes (${p.sizes?.length || 0}):`, p.sizes);
    });
  }

  console.log('\n========================================================================');
  console.log('STEP 3: PRODUCT VARIANTS INSPECTION & RECONCILIATION');
  console.log('========================================================================');

  const { data: variants, error: vErr } = await supabase.from('product_variants').select('*').order('created_at');
  console.log(`Total Variants in DB: ${variants ? variants.length : 0}`);

  if (products && variants) {
    for (const prod of products) {
      const prodVariants = variants.filter(v => v.product_id === prod.id);
      const expectedCombinations = (prod.colors?.length || 0) * (prod.sizes?.length || 0);
      console.log(`\nProduct: "${prod.name}" (${prod.id})`);
      console.log(`  Expected combinations: ${expectedCombinations} (${prod.colors?.length || 0} colors x ${prod.sizes?.length || 0} sizes)`);
      console.log(`  Actual variants found: ${prodVariants.length}`);

      // Check each variant details
      const seen = new Set();
      let hasDuplicates = false;
      prodVariants.forEach(v => {
        const key = `${v.color_name}__${v.size}`;
        if (seen.has(key)) hasDuplicates = true;
        seen.add(key);
      });

      console.log(`  Duplicate combinations: ${hasDuplicates ? 'YES (WARNING)' : 'None (Clean)'}`);
      console.log(`  Variant samples:`);
      prodVariants.slice(0, 3).forEach(v => {
        console.log(`    - [${v.color_name} / ${v.size}] SKU: ${v.sku} | Price Adj: ₹${v.price_adjustment} | Stock: ${v.stock_quantity === null ? 'NULL (untracked)' : v.stock_quantity} | Active: ${v.is_active}`);
      });
      if (prodVariants.length > 3) {
        console.log(`    ... and ${prodVariants.length - 3} more variants`);
      }
    }
  }

  console.log('\n========================================================================');
  console.log('STEP 4: STORAGE BUCKETS INSPECTION');
  console.log('========================================================================');

  const { data: buckets, error: bErr } = await supabase.storage.listBuckets();
  if (bErr) {
    console.log(`Storage listBuckets error: ${bErr.message}`);
  } else {
    console.log(`Storage buckets found: ${buckets.length}`);
    buckets.forEach(b => {
      console.log(`  - Bucket: ${b.name} | Public: ${b.public} | File Size Limit: ${b.file_size_limit} | Allowed Mimes: ${JSON.stringify(b.allowed_mime_types)}`);
    });
  }

  // Test storage upload to product-images
  console.log('\nTesting upload to product-images bucket...');
  const testFileName = `test-verify-${Date.now()}.txt`;
  const testContent = Buffer.from('Printreve test storage probe', 'utf-8');
  const { data: upData, error: upErr } = await supabase.storage
    .from('product-images')
    .upload(testFileName, testContent, { contentType: 'text/plain' });

  if (upErr) {
    console.log(`product-images upload test: FAILED -> ${upErr.message}`);
  } else {
    console.log(`product-images upload test: SUCCESS! Path: ${upData.path}`);
    const { data: pubUrl } = supabase.storage.from('product-images').getPublicUrl(testFileName);
    console.log(`Public URL: ${pubUrl.publicUrl}`);
    // Clean up
    await supabase.storage.from('product-images').remove([testFileName]);
    console.log(`Cleaned up test file.`);
  }

  console.log('\n========================================================================');
  console.log('STEP 5: ORDERS & BULK QUOTES INTEGRITY');
  console.log('========================================================================');
  const { data: orders } = await supabase.from('orders').select('id, order_number, total_amount, order_status');
  console.log(`Orders preserved (${orders?.length || 0}):`, orders);

  const { data: quotes } = await supabase.from('bulk_quotes').select('id, quote_number, company_name, quantity, status');
  console.log(`Bulk quotes preserved (${quotes?.length || 0}):`, quotes);
}

runDetailedReconciliation();
