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
// Anon client simulating public customer
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function verifyPublicRls() {
  console.log('--- Public Storefront Read Access Verification ---');

  // 1. Categories
  const { data: cats, error: cErr } = await supabase.from('categories').select('id, name, slug, is_active');
  console.log(`Public categories read: ${cats ? cats.length : 0} categories (Error: ${cErr?.message || 'None'})`);

  // 2. Published Products
  const { data: prods, error: pErr } = await supabase.from('products').select('id, name, status, base_price');
  console.log(`Public products read: ${prods ? prods.length : 0} published products (Error: ${pErr?.message || 'None'})`);

  // 3. Active Variants
  const { data: vars, error: vErr } = await supabase.from('product_variants').select('id, color_name, size, is_active');
  console.log(`Public variants read: ${vars ? vars.length : 0} variants (Error: ${vErr?.message || 'None'})`);

  // 4. Test unauthorized insert attempt into categories (should fail)
  const { data: insCat, error: insCatErr } = await supabase.from('categories').insert([{
    name: 'Hacker Category',
    slug: 'hacker-cat'
  }]);
  console.log(`Unauthorized customer insert into categories blocked: ${insCatErr ? 'YES (' + insCatErr.message + ')' : 'NO (SECURITY RISK)'}`);

  // 5. Test unauthorized price update attempt on products (should fail or affect 0 rows)
  const { data: updProd, error: updProdErr } = await supabase.from('products').update({ base_price: 1.00 }).eq('slug', 'architect-240-gsm-round-neck').select();
  console.log(`Unauthorized customer price tamper blocked: ${updProdErr || (updProd && updProd.length === 0) ? 'YES' : 'NO (SECURITY RISK)'}`);
}

verifyPublicRls();
