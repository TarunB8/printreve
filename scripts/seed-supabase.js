const { createClient } = require('@supabase/supabase-js');

const url = 'https://jaicsrdzgehdqtxatovs.supabase.co';
const key = 'sb_publishable_Z4SED-q-RABJKNX9baDsRw_8fX0qVqX';
const supabase = createClient(url, key);

const initialProducts = [
  {
    slug: 'architect-240-gsm-round-neck',
    name: 'Architect 240 GSM Round Neck T-Shirt',
    category: 'round-neck-t-shirts',
    price: 550,
    original_price: 799,
    rating: 4.9,
    reviews_count: 142,
    badge: 'Best Seller',
    gsm: 240,
    fabric: '100% Supercombed Ring-Spun Cotton, Bio-Washed',
    description: 'Heavyweight drop-shoulder silhouette with 1.25" structured ribbed crewneck. Engineered for precision DTF and high-density screen graphics with zero fabric distortion.',
    features: ['240 GSM heavy knit', 'Double-needle reinforced collar', 'Pre-shrunk against hot washes', 'Deep pigment dyed fabric'],
    colors: [
      { name: 'Warm Ivory', hex: '#F7F5F0', image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=900&auto=format&fit=crop&q=85', isDark: false },
      { name: 'Obsidian Charcoal', hex: '#171717', image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=900&auto=format&fit=crop&q=85', isDark: true },
      { name: 'Vintage Coral', hex: '#D97745', image: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?w=900&auto=format&fit=crop&q=85', isDark: false }
    ],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    in_stock: true
  },
  {
    slug: 'essential-180-gsm-crewneck',
    name: 'Essential 180 GSM Round Neck T-Shirt',
    category: 'round-neck-t-shirts',
    price: 499,
    original_price: 699,
    rating: 4.8,
    reviews_count: 89,
    badge: 'Popular',
    gsm: 180,
    fabric: '100% Combed Cotton Single Jersey',
    description: 'Lightweight, ultra-breathable tailored crewneck designed for large team orders, college fests, and promotional uniforms.',
    features: ['180 GSM combed cotton', 'Smooth print surface', 'Taped neck and shoulders', 'Side-seamed construction'],
    colors: [
      { name: 'Charcoal Black', hex: '#171717', image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=900&auto=format&fit=crop&q=85', isDark: true },
      { name: 'Alabaster White', hex: '#FFFFFF', image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=900&auto=format&fit=crop&q=85', isDark: false }
    ],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    in_stock: true
  },
  {
    slug: 'executive-pique-polo',
    name: 'Executive 230 GSM Pique Knit Polo',
    category: 'polo-t-shirts',
    price: 650,
    original_price: 999,
    rating: 4.9,
    reviews_count: 98,
    badge: 'Corporate Standard',
    gsm: 230,
    fabric: 'Combed Honeycomb Pique Cotton',
    description: 'Sophisticated corporate polo featuring a structured rib-knit collar, 3-button reinforced placket, and subtle side-vents.',
    features: ['230 GSM honeycomb pique', 'Anti-curl structured collar', 'Color-matched horn buttons', 'Reinforced side slits'],
    colors: [
      { name: 'Charcoal Stealth', hex: '#1E1E1E', image: 'https://images.unsplash.com/photo-1625910513413-7e10e6a142e8?w=900&auto=format&fit=crop&q=85', isDark: true },
      { name: 'Classic Navy', hex: '#1E2A3A', image: 'https://images.unsplash.com/photo-1618354691792-d1d42acfd860?w=900&auto=format&fit=crop&q=85', isDark: true }
    ],
    sizes: ['M', 'L', 'XL', 'XXL'],
    in_stock: true
  },
  {
    slug: 'tactile-tipped-collar-polo',
    name: 'Signature Tipped Rib Polo T-Shirt',
    category: 'polo-t-shirts',
    price: 699,
    original_price: 1099,
    rating: 4.8,
    reviews_count: 65,
    badge: 'New Arrival',
    gsm: 240,
    fabric: 'Fine Pique Cotton with Contrast Tipping',
    description: 'Contemporary streetwear polo styled with dual-toned tipped collar and sleeve cuffs.',
    features: ['Contrast tipped jacquard collar', 'Double pre-wash finish', 'Breathable knit structure'],
    colors: [
      { name: 'Jet Black', hex: '#111827', image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=900&auto=format&fit=crop&q=85', isDark: true },
      { name: 'Burnt Coral', hex: '#D97745', image: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?w=900&auto=format&fit=crop&q=85', isDark: false }
    ],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    in_stock: true
  },
  {
    slug: 'monolith-380-gsm-heavy-hoodie',
    name: 'Monolith 380 GSM Heavy Pullover Hoodie',
    category: 'hoodies',
    price: 1399,
    original_price: 1999,
    rating: 5.0,
    reviews_count: 178,
    badge: 'Luxury Heavyweight',
    gsm: 380,
    fabric: 'Supercombed Heavy Fleece with Poly-Shield Core',
    description: 'Plush architectural fleece engineered with crossover double-layered hood and zero-pill brushed inner lining.',
    features: ['380 GSM brushed fleece', 'Structured double hood without drawstrings', 'Seamless kangaroo pocket'],
    colors: [
      { name: 'Obsidian Slate', hex: '#171717', image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=900&auto=format&fit=crop&q=85', isDark: true },
      { name: 'Warm Cream', hex: '#F7F5F0', image: 'https://images.unsplash.com/photo-1578768079052-aa76e520028b?w=900&auto=format&fit=crop&q=85', isDark: false }
    ],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    in_stock: true
  },
  {
    slug: 'spatial-340-gsm-zip-hoodie',
    name: 'Spatial 340 GSM Full-Zip Fleece Hoodie',
    category: 'hoodies',
    price: 1499,
    original_price: 2199,
    rating: 4.9,
    reviews_count: 82,
    badge: 'Top Deal',
    gsm: 340,
    fabric: 'French Terry Cotton with Matte YKK Zipper',
    description: 'Clean streetwear full-zip hoodie with concealed metal hardware and looped terry interior.',
    features: ['Matte black antique YKK zipper', '340 GSM looped French terry', 'Split kangaroo pockets'],
    colors: [
      { name: 'Charcoal Black', hex: '#171717', image: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=900&auto=format&fit=crop&q=85', isDark: true },
      { name: 'Muted Sand', hex: '#E9E4DA', image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=900&auto=format&fit=crop&q=85', isDark: false }
    ],
    sizes: ['M', 'L', 'XL', 'XXL'],
    in_stock: true
  }
];

async function seed() {
  console.log('Seeding initial apparel products into Supabase products table...');
  const { data: existing, error: selErr } = await supabase.from('products').select('slug');
  if (selErr) {
    console.error('Error fetching existing products:', selErr);
    return;
  }
  const existingSlugs = new Set((existing || []).map(p => p.slug));
  const toInsert = initialProducts.filter(p => !existingSlugs.has(p.slug));
  if (toInsert.length > 0) {
    const { data, error } = await supabase.from('products').insert(toInsert).select();
    if (error) {
      console.error('Error inserting products:', error);
    } else {
      console.log(`Successfully seeded ${data.length} real products to Supabase!`);
    }
  } else {
    console.log(`All ${initialProducts.length} products already exist in Supabase products table.`);
  }
}

seed();
