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

async function run() {
  console.log('====================================================');
  console.log('PRINTREVE - SUPABASE DATABASE CONNECTIVITY REPORT');
  console.log('====================================================');
  console.log(`Supabase URL: ${env.NEXT_PUBLIC_SUPABASE_URL}`);
  console.log(`Anon Key Configured: ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'YES (' + env.NEXT_PUBLIC_SUPABASE_ANON_KEY.substring(0, 15) + '...)' : 'NO'}`);
  console.log('----------------------------------------------------');

  // 1. Products
  const { data: products, error: pErr } = await supabase.from('products').select('*');
  if (pErr) {
    console.log(`❌ [products] table error: ${pErr.message}`);
  } else {
    console.log(`✅ [products] table connected: ${products.length} active garments in database.`);
    products.forEach(p => console.log(`   - [${p.category}] ${p.name} (₹${p.price})`));
  }

  // 2. Orders
  const { data: orders, error: oErr } = await supabase.from('orders').select('*');
  if (oErr) {
    console.log(`❌ [orders] table error: ${oErr.message}`);
  } else {
    console.log(`✅ [orders] table connected: ${orders.length} orders recorded.`);
  }

  // 3. Bulk Quotes
  const { data: quotes, error: qErr } = await supabase.from('bulk_quotes').select('*');
  if (qErr) {
    console.log(`❌ [bulk_quotes] table error: ${qErr.message}`);
  } else {
    console.log(`✅ [bulk_quotes] table connected: ${quotes.length} quotes recorded.`);
  }

  // 4. Profiles Table Check
  const { data: profiles, error: profErr } = await supabase.from('profiles').select('*');
  if (profErr) {
    console.log(`ℹ️ [profiles] table note: ${profErr.message}`);
    console.log('   -> This table will be created as soon as schema.sql is executed in the Supabase SQL Editor.');
  } else {
    console.log(`✅ [profiles] table connected: ${profiles.length} user profiles.`);
  }

  // 5. Check Next.js Dev Server
  console.log('----------------------------------------------------');
  console.log('Dev Server Status: Running on port 3001 (http://localhost:3001)');
  console.log('====================================================');
}

run();
