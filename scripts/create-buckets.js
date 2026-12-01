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
  const buckets = ['customer-designs', 'product-images', 'website-assets', 'theme-assets', 'print-artworks'];
  for (const b of buckets) {
    const { data, error } = await supabase.storage.createBucket(b, { public: true });
    if (error) {
      console.log(`Failed to create bucket ${b}:`, error.message);
    } else {
      console.log(`Created bucket ${b}:`, data);
    }
  }
}

run();
