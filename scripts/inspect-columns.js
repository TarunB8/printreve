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

async function inspectColumns() {
  const { data: orders, error: oErr } = await supabase.from('orders').select('*').limit(1);
  if (orders && orders[0]) {
    console.log('Orders columns:', Object.keys(orders[0]));
  } else {
    console.log('No order rows, querying schema:', oErr);
  }

  const { data: quotes, error: qErr } = await supabase.from('bulk_quotes').select('*').limit(1);
  if (quotes && quotes[0]) {
    console.log('Bulk quotes columns:', Object.keys(quotes[0]));
  }
}

inspectColumns();
