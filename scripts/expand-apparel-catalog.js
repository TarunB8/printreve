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
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

const CAT = {
  TSHIRTS: 'b72e2d60-c8e0-4d11-9b1b-d0cfb9912041',
  HOODIES: '5bb57ad8-c20c-407f-b484-4e2f52e6c270',
  CAPS: '5d8066a7-c0d3-4608-a3a1-72d82e3fb30c',
};

const CATALOG_SPEC = [
  // ================= T-SHIRTS =================
  {
    slug: 'everyday-165-gsm-cotton-tshirt',
    name: 'Everyday Cotton T-Shirt',
    category: 'round-neck-t-shirts',
    category_id: CAT.TSHIRTS,
    style: 'Regular Fit',
    badge: 'Lightweight',
    gsm: 165,
    fabric: '100% Cotton Single Jersey',
    base_price: 399,
    original_price: 549,
    description:
      'Lightweight and breathable 165 GSM cotton t-shirt designed for everyday wear, events and promotional apparel.',
    features: ['165 GSM lightweight knit', 'Regular Fit', 'Soft breathable feel', 'Great for DTF and Screen Print'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    colors: [
      { name: 'Clean White', hex: '#FFFFFF', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85', isDark: false },
      { name: 'Charcoal Black', hex: '#171717', image: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=900&q=85', isDark: true },
      { name: 'Classic Navy', hex: '#1E2A3A', image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85', isDark: true },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Everyday Cotton T-Shirt front view' },
      { url: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=900&q=85', view: 'Model', alt: 'Everyday Cotton T-Shirt model fit' },
      { url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85', view: 'Detail', alt: 'Everyday Cotton T-Shirt fabric close-up' },
    ],
  },
  {
    slug: 'essential-180-gsm-crewneck',
    name: 'Premium Cotton T-Shirt',
    category: 'round-neck-t-shirts',
    category_id: CAT.TSHIRTS,
    style: 'Regular Fit',
    badge: 'Regular',
    gsm: 185,
    fabric: '100% Combed Cotton, Bio-Washed',
    base_price: 499,
    original_price: 699,
    description:
      'Balanced 185 GSM combed cotton t-shirt with a soft, smooth surface built for casual wear and custom printing.',
    features: ['185 GSM combed cotton', 'Regular Fit', 'Pre-shrunk & bio-washed', 'Smooth print surface'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    colors: [
      { name: 'Off White', hex: '#F7F5F0', image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85', isDark: false },
      { name: 'Jet Black', hex: '#171717', image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=85', isDark: true },
      { name: 'Muted Beige', hex: '#E9E4DA', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85', isDark: false },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Premium Cotton T-Shirt front view' },
      { url: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=85', view: 'Model', alt: 'Premium Cotton T-Shirt model view' },
      { url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85', view: 'Detail', alt: 'Premium Cotton T-Shirt cotton weave' },
    ],
  },
  {
    slug: 'heavyweight-220-gsm-tshirt',
    name: 'Heavyweight T-Shirt',
    category: 'round-neck-t-shirts',
    category_id: CAT.TSHIRTS,
    style: 'Structured Fit',
    badge: 'Heavyweight',
    gsm: 220,
    fabric: '100% Supercombed Ring-Spun Cotton',
    base_price: 649,
    original_price: 899,
    description:
      'Thicker, structured 220 GSM cotton t-shirt that holds its shape all day. Ideal for premium custom apparel and brand merch.',
    features: ['220 GSM thick cotton', 'Structured Regular Fit', 'Reinforced ribbed collar', 'Ideal for DTF & Embroidery'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    colors: [
      { name: 'Warm Coral', hex: '#D97745', image: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=900&q=85', isDark: false },
      { name: 'Obsidian Black', hex: '#171717', image: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=85', isDark: true },
      { name: 'Forest Moss', hex: '#23382B', image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=85', isDark: true },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Heavyweight T-Shirt front view' },
      { url: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=85', view: 'Back', alt: 'Heavyweight T-Shirt dark colorway' },
      { url: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=85', view: 'Detail', alt: 'Heavyweight T-Shirt collar & knit' },
    ],
  },
  {
    slug: 'architect-240-gsm-round-neck',
    name: 'Oversized Streetwear T-Shirt',
    category: 'round-neck-t-shirts',
    category_id: CAT.TSHIRTS,
    style: 'Oversized Fit',
    badge: 'Oversized',
    gsm: 240,
    fabric: '100% Supercombed Heavyweight Cotton, Bio-Washed',
    base_price: 749,
    original_price: 999,
    description:
      'Thick, relaxed 240 GSM drop-shoulder t-shirt built for streetwear collections and bold back prints.',
    features: ['240 GSM heavyweight jersey', 'Oversized Drop-Shoulder Fit', 'Thick 1.25" ribbed collar', 'Zero print distortion'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    colors: [
      { name: 'Warm Ivory', hex: '#F7F5F0', image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=85', isDark: false },
      { name: 'Obsidian Charcoal', hex: '#171717', image: 'https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=900&q=85', isDark: true },
      { name: 'Burnt Coral', hex: '#D97745', image: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=900&q=85', isDark: false },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Oversized Streetwear T-Shirt front' },
      { url: 'https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=900&q=85', view: 'Model', alt: 'Oversized Streetwear T-Shirt fit' },
      { url: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=900&q=85', view: 'Detail', alt: 'Oversized Streetwear T-Shirt drape' },
    ],
  },

  // ================= HOODIES =================
  {
    slug: 'everyday-260-gsm-lightweight-hoodie',
    name: 'Everyday Lightweight Hoodie',
    category: 'hoodies',
    category_id: CAT.HOODIES,
    style: 'Regular Fit',
    badge: 'Lightweight',
    gsm: 260,
    fabric: '80% Cotton, 20% Polyester French Terry',
    base_price: 999,
    original_price: 1299,
    description:
      'Comfortable 260 GSM French terry pullover hoodie suited for mild weather, teamwear and all-season layering.',
    features: ['260 GSM French terry', 'Pullover style', 'Kangaroo front pocket', 'Matching drawstrings & ribbed cuffs'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    colors: [
      { name: 'Heather Grey', hex: '#9CA3AF', image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85', isDark: false },
      { name: 'Obsidian Black', hex: '#171717', image: 'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?auto=format&fit=crop&w=900&q=85', isDark: true },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Everyday Lightweight Hoodie front' },
      { url: 'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?auto=format&fit=crop&w=900&q=85', view: 'Model', alt: 'Everyday Lightweight Hoodie model' },
    ],
  },
  {
    slug: 'classic-300-gsm-fleece-hoodie',
    name: 'Classic Fleece Hoodie',
    category: 'hoodies',
    category_id: CAT.HOODIES,
    style: 'Regular Fit',
    badge: 'Regular Fleece',
    gsm: 300,
    fabric: '80% Combed Cotton, 20% Polyester Brushed Fleece',
    base_price: 1199,
    original_price: 1599,
    description:
      'Soft brushed inner fleece 300 GSM hoodie with kangaroo pocket, lined hood and ribbed waistband.',
    features: ['300 GSM brushed fleece interior', 'Pullover with double-lined hood', 'Kangaroo pocket & drawstrings', 'Ribbed cuffs & waistband'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    colors: [
      { name: 'Obsidian Slate', hex: '#171717', image: 'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?auto=format&fit=crop&w=900&q=85', isDark: true },
      { name: 'Heather Grey', hex: '#9CA3AF', image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85', isDark: false },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Classic Fleece Hoodie front' },
      { url: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85', view: 'Back', alt: 'Classic Fleece Hoodie back' },
    ],
  },
  {
    slug: 'monolith-380-gsm-heavy-hoodie',
    name: 'Heavyweight Premium Hoodie',
    category: 'hoodies',
    category_id: CAT.HOODIES,
    style: 'Structured Fit',
    badge: 'Heavyweight',
    gsm: 380,
    fabric: '100% Supercombed Cotton Heavy Fleece',
    base_price: 1399,
    original_price: 1899,
    description:
      'Thick and warm 380 GSM heavyweight pullover hoodie with double-fleece hood, kangaroo pocket and ribbed cuffs.',
    features: ['380 GSM heavy fleece', 'Double-fleece structured hood', 'Kangaroo pocket', 'Ribbed cuffs & hem'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    colors: [
      { name: 'Obsidian Slate', hex: '#171717', image: 'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=900&q=85', isDark: true },
      { name: 'Burnt Ochre', hex: '#D97745', image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85', isDark: false },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Heavyweight Premium Hoodie front' },
      { url: 'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?auto=format&fit=crop&w=900&q=85', view: 'Model', alt: 'Heavyweight Premium Hoodie model' },
    ],
  },
  {
    slug: 'oversized-420-gsm-streetwear-hoodie',
    name: 'Oversized Streetwear Hoodie',
    category: 'hoodies',
    category_id: CAT.HOODIES,
    style: 'Oversized Fit',
    badge: 'Oversized',
    gsm: 420,
    fabric: '100% Heavyweight Combed Cotton Fleece',
    base_price: 1699,
    original_price: 2199,
    description:
      'Ultra-thick 420 GSM boxy oversized hoodie with drop shoulders, double-layered hood and heavy ribbed trim.',
    features: ['420 GSM ultra-heavy fleece', 'Oversized Boxy Fit', 'Double-layered hood (no drawstring)', 'Kangaroo pocket & wide ribbed cuffs'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    colors: [
      { name: 'Pitch Black', hex: '#171717', image: 'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=900&q=85', isDark: true },
      { name: 'Warm Cream', hex: '#F7F5F0', image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85', isDark: false },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Oversized Streetwear Hoodie front' },
      { url: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85', view: 'Side', alt: 'Oversized Streetwear Hoodie side' },
    ],
  },

  // ================= CAPS =================
  {
    slug: 'classic-baseball-cap',
    name: 'Classic Baseball Cap',
    category: 'caps',
    category_id: CAT.CAPS,
    style: 'Baseball Cap · Adjustable Fit',
    badge: 'Classic',
    gsm: null,
    fabric: '100% Cotton Twill · Metal Buckle Strap',
    base_price: 399,
    original_price: 549,
    description:
      '6-panel curved-brim baseball cap in durable cotton twill with embroidered eyelets and an adjustable metal buckle strap.',
    features: ['6-panel curved brim', '100% cotton twill', 'Adjustable metal buckle closure', 'Ideal for embroidery & DTF patches'],
    sizes: ['One Size'],
    colors: [
      { name: 'Pitch Black', hex: '#171717', image: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=85', isDark: true },
      { name: 'Off White', hex: '#F4F2EC', image: 'https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=900&q=85', isDark: false },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Classic Baseball Cap front' },
      { url: 'https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=900&q=85', view: 'Side', alt: 'Classic Baseball Cap side angle' },
    ],
  },
  {
    slug: 'adjustable-dad-cap',
    name: 'Adjustable Dad Cap',
    category: 'caps',
    category_id: CAT.CAPS,
    style: 'Dad Cap · Unstructured',
    badge: 'Relaxed Fit',
    gsm: null,
    fabric: 'Washed Chino Cotton · Brass Strap Closure',
    base_price: 429,
    original_price: 599,
    description:
      'Low-profile unstructured dad cap made from soft enzyme-washed chino cotton with an antique brass slide buckle.',
    features: ['Unstructured low-profile crown', 'Washed chino cotton', 'Antique brass strap closure', 'One size fits most (54–60 cm)'],
    sizes: ['One Size'],
    colors: [
      { name: 'Vintage Khaki', hex: '#C2B69D', image: 'https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=900&q=85', isDark: false },
      { name: 'Deep Navy', hex: '#1B2432', image: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=85', isDark: true },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Adjustable Dad Cap front' },
    ],
  },
  {
    slug: 'structured-snapback-cap',
    name: 'Structured Snapback Cap',
    category: 'caps',
    category_id: CAT.CAPS,
    style: 'Snapback · Flat Visor',
    badge: 'Structured',
    gsm: null,
    fabric: 'Heavy Acrylic-Wool Blend · Plastic Snap Closure',
    base_price: 499,
    original_price: 699,
    description:
      'High-crown structured snapback cap with a crisp flat visor and classic 7-position plastic snap closure.',
    features: ['High-profile structured crown', 'Flat visor brim', 'Plastic snapback closure', 'Built for 3D puff embroidery'],
    sizes: ['One Size'],
    colors: [
      { name: 'Pitch Black', hex: '#171717', image: 'https://images.unsplash.com/photo-1575428652377-a2d80e2277fc?auto=format&fit=crop&w=900&q=85', isDark: true },
      { name: 'Forest Pine', hex: '#1F3325', image: 'https://images.unsplash.com/photo-1556306535-0f09a537f0a3?auto=format&fit=crop&w=900&q=85', isDark: true },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1575428652377-a2d80e2277fc?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Structured Snapback Cap' },
    ],
  },
  {
    slug: 'mesh-trucker-cap',
    name: 'Mesh Trucker Cap',
    category: 'caps',
    category_id: CAT.CAPS,
    style: 'Trucker Cap · Breathable Mesh',
    badge: 'Breathable',
    gsm: null,
    fabric: 'Cotton Front Panel & Poly Mesh Back · Snap Closure',
    base_price: 449,
    original_price: 599,
    description:
      'Structured front-panel trucker cap with breathable mesh back panels and adjustable snap closure for outdoor teams.',
    features: ['Seamless front print panel', 'Breathable mesh back', 'Adjustable snap closure', 'One size adjustable'],
    sizes: ['One Size'],
    colors: [
      { name: 'Charcoal & White', hex: '#171717', image: 'https://images.unsplash.com/photo-1534215754734-18e55d13e346?auto=format&fit=crop&w=900&q=85', isDark: true },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1534215754734-18e55d13e346?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Mesh Trucker Cap' },
    ],
  },
  {
    slug: 'premium-cotton-cap',
    name: 'Premium Cotton Cap',
    category: 'caps',
    category_id: CAT.CAPS,
    style: 'Structured 6-Panel · Tuck Strap',
    badge: 'Premium',
    gsm: null,
    fabric: '100% Heavy Brushed Cotton · Tuck-Strap Buckle',
    base_price: 549,
    original_price: 749,
    description:
      'Boutique-grade brushed cotton 6-panel cap with soft sweatband, reinforced front buckram and hidden tuck-strap closure.',
    features: ['Heavy brushed cotton twill', 'Structured front crown', 'Hidden tuck-strap buckle', 'Cotton twill sweatband'],
    sizes: ['One Size'],
    colors: [
      { name: 'Deep Navy', hex: '#1B2432', image: 'https://images.unsplash.com/photo-1556306535-0f09a537f0a3?auto=format&fit=crop&w=900&q=85', isDark: true },
      { name: 'Vintage Khaki', hex: '#C2B69D', image: 'https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=900&q=85', isDark: false },
    ],
    gallery: [
      { url: 'https://images.unsplash.com/photo-1556306535-0f09a537f0a3?auto=format&fit=crop&w=900&q=85', view: 'Front', alt: 'Premium Cotton Cap' },
    ],
  },
];

async function run() {
  console.log('Signing in as Admin...');
  const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
    email: 'admin@printreve.com',
    password: 'PrintReve@Admin2026!',
  });

  if (authErr || !authData.session) {
    console.error('Admin sign-in failed:', authErr?.message);
    process.exit(1);
  }
  console.log('Authenticated as Admin:', authData.user.email);

  for (const item of CATALOG_SPEC) {
    // Check if slug already exists
    const { data: existing } = await supabase
      .from('products')
      .select('id, name')
      .eq('slug', item.slug)
      .maybeSingle();

    let productId;
    if (existing) {
      productId = existing.id;
      console.log(`Updating existing product: ${existing.name} -> ${item.name} (${item.slug})`);
      const { error: updErr } = await supabase
        .from('products')
        .update({
          name: item.name,
          category: item.category,
          category_id: item.category_id,
          style: item.style,
          badge: item.badge,
          gsm: item.gsm,
          fabric: item.fabric,
          base_price: item.base_price,
          price: item.base_price,
          original_price: item.original_price,
          description: item.description,
          features: item.features,
          colors: item.colors,
          sizes: item.sizes,
          status: 'Published',
          in_stock: true,
        })
        .eq('id', productId);

      if (updErr) console.error('Update error:', updErr.message);
    } else {
      console.log(`Inserting new product: ${item.name} (${item.slug})`);
      const { data: created, error: insErr } = await supabase
        .from('products')
        .insert([
          {
            slug: item.slug,
            name: item.name,
            category: item.category,
            category_id: item.category_id,
            style: item.style,
            badge: item.badge,
            gsm: item.gsm,
            fabric: item.fabric,
            base_price: item.base_price,
            price: item.base_price,
            original_price: item.original_price,
            description: item.description,
            features: item.features,
            colors: item.colors,
            sizes: item.sizes,
            status: 'Published',
            in_stock: true,
          },
        ])
        .select('id')
        .single();

      if (insErr) {
        console.error('Insert error for', item.slug, ':', insErr.message);
        continue;
      }
      productId = created.id;
    }

    // Ensure product_images exist for this product
    const { data: existingImgs } = await supabase
      .from('product_images')
      .select('id')
      .eq('product_id', productId);

    if (!existingImgs || existingImgs.length === 0) {
      const imgRows = item.gallery.map((g, idx) => ({
        product_id: productId,
        storage_path: g.url,
        image_source: 'Professionally Created',
        view_type: g.view,
        approval_status: 'Approved',
        is_primary: idx === 0,
        display_order: idx + 1,
        alt_text: g.alt,
      }));
      const { error: imgErr } = await supabase.from('product_images').insert(imgRows);
      if (imgErr) console.error('Images insert error:', imgErr.message);
    }

    // Ensure product_variants exist
    const { data: existingVars } = await supabase
      .from('product_variants')
      .select('id')
      .eq('product_id', productId);

    if (!existingVars || existingVars.length === 0) {
      const varRows = [];
      for (const c of item.colors) {
        for (const s of item.sizes) {
          varRows.push({
            product_id: productId,
            color_name: c.name,
            color_hex: c.hex,
            size: s,
            sku: `${item.slug.slice(0, 8).toUpperCase()}-${c.name.slice(0, 3).toUpperCase()}-${s.replace(/\s+/g, '')}`,
            price_adjustment: 0,
            stock_quantity: 100,
            is_active: true,
          });
        }
      }
      const { error: varErr } = await supabase.from('product_variants').insert(varRows);
      if (varErr) console.error('Variants insert error:', varErr.message);
    }

    // Ensure bulk_price_tiers exist per product
    const { data: existingTiers } = await supabase
      .from('bulk_price_tiers')
      .select('id')
      .eq('product_id', productId);

    if (!existingTiers || existingTiers.length === 0) {
      const bp = item.base_price;
      const tierRows = [
        { product_id: productId, min_quantity: 10, max_quantity: 24, unit_price: Math.round(bp * 0.90), is_active: true },
        { product_id: productId, min_quantity: 25, max_quantity: 49, unit_price: Math.round(bp * 0.85), is_active: true },
        { product_id: productId, min_quantity: 50, max_quantity: 99, unit_price: Math.round(bp * 0.80), is_active: true },
        { product_id: productId, min_quantity: 100, max_quantity: null, unit_price: Math.round(bp * 0.72), is_active: true },
      ];
      const { error: tierErr } = await supabase.from('bulk_price_tiers').insert(tierRows);
      if (tierErr) console.error('Bulk tiers insert error:', tierErr.message);
    }
  }

  console.log('Apparel collection expansion complete!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
