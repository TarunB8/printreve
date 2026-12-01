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

async function testProductCRUD() {
  console.log('Testing Product CRUD against Supabase...');
  const slug = `test-tee-${Date.now()}`;
  const newProduct = {
    slug,
    name: 'Dynamic Test T-Shirt',
    category: 'round-neck-t-shirts',
    price: 599,
    original_price: 799,
    rating: 5.0,
    reviews_count: 10,
    badge: 'New Arrival',
    gsm: 220,
    fabric: '100% Organic Ring-Spun Cotton',
    description: 'A test product added dynamically to verify Supabase CRUD.',
    features: ['Pre-shrunk fabric', 'Double-needle stitching'],
    colors: [{ name: 'Black', hex: '#111111' }],
    sizes: ['S', 'M', 'L', 'XL'],
    in_stock: true
  };

  const { data, error } = await supabase.from('products').insert([newProduct]).select().single();
  if (error) {
    console.error('Product insert failed:', error);
  } else {
    console.log('Product inserted successfully into Supabase! ID:', data.id);

    // Update
    const { data: updated, error: updateErr } = await supabase
      .from('products')
      .update({ price: 649, badge: 'Best Seller' })
      .eq('id', data.id)
      .select()
      .single();

    if (updateErr) console.error('Product update failed:', updateErr);
    else console.log('Product updated successfully! New price:', updated.price, 'Badge:', updated.badge);

    // Delete
    const { error: delErr } = await supabase.from('products').delete().eq('id', data.id);
    if (delErr) console.error('Product delete failed:', delErr);
    else console.log('Product deleted successfully. Cleaned up.');
  }
}

testProductCRUD();
