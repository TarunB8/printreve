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
  console.log('--- SUPABASE VERIFICATION ---');
  console.log('URL:', env.NEXT_PUBLIC_SUPABASE_URL);

  const { data: prods, error: pErr } = await supabase.from('products').select('*');
  if (pErr) console.error('Products query error:', pErr);
  else {
    console.log(`Products in database: ${prods.length}`);
    prods.forEach(p => console.log(`  - [${p.category}] ${p.name} (₹${p.price})`));
  }

  const { data: ords, error: oErr } = await supabase.from('orders').select('*');
  if (oErr) console.error('Orders query error:', oErr);
  else console.log(`Orders in database: ${ords.length}`);

  const { data: quotes, error: qErr } = await supabase.from('bulk_quotes').select('*');
  if (qErr) console.error('Bulk quotes in database:', qErr);
  else console.log(`Bulk quotes in database: ${quotes.length}`);

  const { data: buckets, error: bErr } = await supabase.storage.listBuckets();
  if (bErr) console.error('Storage buckets query error:', bErr);
  else {
    console.log(`Storage buckets (${buckets.length}):`);
    buckets.forEach(b => console.log(`  - ${b.name} (public: ${b.public})`));
  }
}

run();
