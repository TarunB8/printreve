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

async function testRpc() {
  const candidateRpcs = ['exec_sql', 'execute_sql', 'sql', 'run_sql', 'is_admin'];
  for (const rpc of candidateRpcs) {
    const { data, error } = await supabase.rpc(rpc, { query: 'SELECT 1;' });
    console.log(`RPC [${rpc}]:`, error ? error.message : data);
  }
}

testRpc();
