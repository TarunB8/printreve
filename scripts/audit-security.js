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
const anonClient = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function audit() {
  console.log('=================================================================');
  console.log('PRINTREVE PHASE 8: COMPREHENSIVE SECURITY AUDIT SCRIPT');
  console.log('=================================================================\n');

  // 1. Audit categories
  const { data: cats } = await anonClient.from('categories').select('*');
  console.log('1. Categories in DB:', cats.map(c => ({ id: c.id, name: c.name, slug: c.slug })));
  
  // Clean up hacker category if present
  const hackerCat = cats.find(c => c.slug === 'hacker-cat');
  if (hackerCat) {
    console.log('--> Cleaning up unauthorized "hacker-cat" test row...');
    await anonClient.from('categories').delete().eq('id', hackerCat.id);
  }

  // 2. Audit Table Permissions for Anonymous / Public Client
  const tables = [
    'categories',
    'products',
    'product_variants',
    'product_images',
    'bulk_price_tiers',
    'orders',
    'bulk_quotes',
    'profiles',
    'customer_wallets',
    'wallet_transactions',
    'saved_customizations',
    'payments',
    'refunds',
    'whatsapp_logs'
  ];

  console.log('\n2. Auditing Table Permissions for Anonymous Public Key:');
  for (const table of tables) {
    // Test Select
    const { data: selData, error: selErr } = await anonClient.from(table).select('*').limit(1);
    const canRead = !selErr;
    
    // Test Insert
    const dummyId = '00000000-0000-0000-0000-000000000000';
    const { error: insErr } = await anonClient.from(table).insert([{ id: dummyId, name: '__audit_test__' }]);
    const canInsert = !insErr || (!insErr.message.includes('violates row-level security') && !insErr.message.includes('permission denied'));

    // Test Delete dummy
    if (!insErr) {
      await anonClient.from(table).delete().eq('id', dummyId);
    }

    console.log(`  Table [${table}]: Read=${canRead ? 'ALLOW' : 'DENY (' + selErr?.code + ')'}, Insert=${canInsert ? 'ALLOW (VULNERABLE)' : 'BLOCKED (RLS ACTIVE)'} (${insErr?.message || 'allowed'})`);
  }

  // 3. Storage Buckets
  console.log('\n3. Auditing Storage Buckets:');
  const { data: buckets, error: bErr } = await anonClient.storage.listBuckets();
  if (bErr) {
    console.log('  Failed to list buckets:', bErr.message);
  } else {
    buckets.forEach(b => {
      console.log(`  Bucket [${b.name}]: Public=${b.public}, Created=${b.created_at}`);
    });
  }

  // 4. Check Profiles and Roles
  console.log('\n4. Auditing Existing Profiles & Roles:');
  const { data: profiles, error: pErr } = await anonClient.from('profiles').select('id, email, full_name, role');
  if (pErr) {
    console.log('  Failed to read profiles:', pErr.message);
  } else {
    console.log(`  Found ${profiles.length} profiles:`);
    profiles.forEach(p => console.log(`   - [${p.role}] ${p.email} (${p.full_name})`));
  }
}

audit().catch(console.error);
