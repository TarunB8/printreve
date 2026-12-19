import { Product } from '@/types';

export interface VarietyItem {
  id: string;
  label: string;
  href: string;
  gsmHint?: string;
}

export const TSHIRT_VARIETIES: VarietyItem[] = [
  { id: 'round-neck', label: 'Classic Round Neck T-Shirts', href: '/shop/t-shirts?type=round-neck', gsmHint: '180 GSM' },
  { id: 'combed', label: 'Premium Cotton T-Shirts', href: '/shop/t-shirts?type=combed', gsmHint: '200–220 GSM' },
  { id: 'oversized', label: 'Oversized T-Shirts', href: '/shop/t-shirts?type=oversized', gsmHint: '240+ GSM' },
  { id: 'polo', label: 'Polo T-Shirts', href: '/shop/t-shirts?type=polo', gsmHint: '220 GSM Pique' },
  { id: 'full-sleeve', label: 'Full Sleeve T-Shirts', href: '/shop/t-shirts?type=full-sleeve', gsmHint: '190 GSM' },
  { id: 'v-neck', label: 'V-Neck T-Shirts', href: '/shop/t-shirts?type=v-neck', gsmHint: '180 GSM' },
  { id: 'sports', label: 'Sports & Dry-Fit T-Shirts', href: '/shop/t-shirts?type=sports', gsmHint: 'Dry-Fit' },
  { id: 'corporate', label: 'Corporate T-Shirts', href: '/shop/t-shirts?type=corporate', gsmHint: 'Logo Ready' },
  { id: 'event', label: 'Event T-Shirts', href: '/shop/t-shirts?type=event', gsmHint: 'Bulk Packs' },
  { id: 'promotional', label: 'Budget Promotional T-Shirts', href: '/shop/t-shirts?type=promotional', gsmHint: '160 GSM' },
];

export const HOODIE_VARIETIES: VarietyItem[] = [
  { id: 'pullover', label: 'Classic Pullover Hoodies', href: '/shop/hoodies?type=pullover', gsmHint: '320 GSM' },
  { id: 'premium', label: 'Premium Hoodies', href: '/shop/hoodies?type=premium', gsmHint: '350–400 GSM' },
  { id: 'oversized', label: 'Oversized Hoodies', href: '/shop/hoodies?type=oversized', gsmHint: '380+ GSM' },
  { id: 'zip-up', label: 'Zip-Up Hoodies', href: '/shop/hoodies?type=zip-up', gsmHint: '340 GSM' },
];

export const PURPOSE_SEGMENTS = [
  { id: 'college-events', label: 'College Events', desc: 'Fest tees, hoodies & society merch', href: '/shop?q=event' },
  { id: 'corporate-teams', label: 'Corporate Teams', desc: 'Onboarding kits & branded polos', href: '/shop?q=corporate' },
  { id: 'sports-teams', label: 'Sports Teams', desc: 'Breathable dry-fit & team jerseys', href: '/shop/t-shirts?type=sports' },
  { id: 'startups', label: 'Startups', desc: 'Founder & team launch apparel', href: '/shop' },
  { id: 'employee-uniforms', label: 'Employee Uniforms', desc: 'Durable everyday workwear', href: '/shop/t-shirts?type=polo' },
  { id: 'clubs-communities', label: 'Clubs & Communities', desc: 'Small-batch custom drops', href: '/shop' },
  { id: 'promotional', label: 'Promotional Campaigns', desc: 'Budget-friendly event giveaways', href: '/shop/t-shirts?type=promotional' },
  { id: 'personal', label: 'Personal Customisation', desc: 'Single-piece custom prints', href: '/studio' },
];

export const UNSUPPORTED_CATEGORY_KEYWORDS = ['cap', 'caps', 'mug', 'mugs', 'tote', 'bag', 'jacket', 'accessor'];

export function resolveMainCategory(product: Pick<Product, 'category' | 'category_rel' | 'slug' | 'name'>): 't-shirts' | 'hoodies' | 'other' {
  const catRaw = (product.category_rel?.slug || product.category || '').toLowerCase();
  const slugRaw = (product.slug || '').toLowerCase();
  const nameRaw = (product.name || '').toLowerCase();

  if (UNSUPPORTED_CATEGORY_KEYWORDS.some((kw) => catRaw.includes(kw) || slugRaw.includes(kw))) {
    return 'other';
  }
  if (catRaw.includes('hoodie') || slugRaw.includes('hoodie') || nameRaw.includes('hoodie')) {
    return 'hoodies';
  }
  if (
    catRaw.includes('shirt') ||
    catRaw.includes('tee') ||
    catRaw.includes('polo') ||
    slugRaw.includes('tee') ||
    slugRaw.includes('shirt') ||
    slugRaw.includes('polo') ||
    nameRaw.includes('t-shirt') ||
    nameRaw.includes('tee') ||
    nameRaw.includes('polo')
  ) {
    return 't-shirts';
  }
  return 'other';
}

export function isSupportedApparelProduct(product: Pick<Product, 'category' | 'category_rel' | 'slug' | 'name'>): boolean {
  const resolved = resolveMainCategory(product);
  return resolved === 't-shirts' || resolved === 'hoodies';
}
