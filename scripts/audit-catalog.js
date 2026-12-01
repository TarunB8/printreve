const fs = require('fs');
const path = require('path');

const env = {};
fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8')
  .split(/\r?\n/)
  .forEach((l) => {
    const m = l.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (m) {
      let v = m[2] || '';
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      env[m[1]] = v;
    }
  });

const { createClient } = require('@supabase/supabase-js');
const sb = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

(async () => {
  const { data: cats, error: cErr } = await sb.from('categories').select('*');
  console.log('CATEGORIES:', cErr || cats);

  const { data: prods, error: pErr } = await sb
    .from('products')
    .select('*');
  console.log('PRODUCTS COUNT:', prods?.length || 0, pErr || '');
  if (prods && prods.length > 0) {
    console.log('PRODUCT COLUMNS:', Object.keys(prods[0]));
    console.log(
      'PRODUCTS SUMMARY:',
      prods.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        category: p.category,
        category_id: p.category_id,
        style: p.style,
        fabric: p.fabric,
        gsm: p.gsm,
        base_price: p.base_price,
        price: p.price,
        status: p.status,
      }))
    );
  }

  const { data: imgs } = await sb.from('product_images').select('*');
  console.log('IMAGES COUNT:', imgs?.length || 0);
  if (imgs && imgs.length > 0) {
    console.log('SAMPLE IMAGE:', imgs[0]);
  }

  const { data: vars } = await sb.from('product_variants').select('*');
  console.log('VARIANTS COUNT:', vars?.length || 0);

  const { data: tiers } = await sb.from('bulk_price_tiers').select('*');
  console.log('BULK TIERS COUNT:', tiers?.length || 0);
})();
