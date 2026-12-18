import { Product } from '@/types';

export interface VarietyItem {
  id: string;
  label: string;
  href: string;
  gsmHint?: string;
}

export const TSHIRT_VARIETIES: VarietyItem[] = [
  { id: 'regular', label: 'Regular Round-Neck Cotton', href: '/shop/t-shirts?type=regular', gsmHint: '180 GSM' },
  { id: 'lightweight', label: 'Lightweight Promotional', href: '/shop/t-shirts?type=lightweight', gsmHint: '160 GSM' },
  { id: 'combed', label: 'Premium Combed Cotton', href: '/shop/t-shirts?type=combed', gsmHint: '200 GSM' },
  { id: 'heavyweight', label: 'Heavyweight T-Shirts', href: '/shop/t-shirts?type=heavyweight', gsmHint: '240 GSM' },
  { id: 'oversized', label: 'Oversized Streetwear', href: '/shop/t-shirts?type=oversized', gsmHint: '240+ GSM' },
  { id: 'polo', label: 'Polo T-Shirts', href: '/shop/t-shirts?type=polo', gsmHint: '220 GSM Pique' },
  { id: 'full-sleeve', label: 'Full-Sleeve T-Shirts', href: '/shop/t-shirts?type=full-sleeve', gsmHint: '190 GSM' },
  { id: 'sports', label: 'Sports & Polyester', href: '/shop/t-shirts?type=sports', gsmHint: 'Dry-Fit' },
];

export const HOODIE_VARIETIES: VarietyItem[] = [
  { id: 'lightweight', label: 'Lightweight Hoodies', href: '/shop/hoodies?type=lightweight', gsmHint: '280 GSM' },
  { id: 'pullover', label: 'Classic Pullover Hoodies', href: '/shop/hoodies?type=pullover', gsmHint: '320 GSM' },
  { id: 'fleece', label: 'Premium Fleece Hoodies', href: '/shop/hoodies?type=fleece', gsmHint: '350 GSM' },
  { id: 'heavyweight', label: 'Heavyweight Hoodies', href: '/shop/hoodies?type=heavyweight', gsmHint: '400 GSM' },
  { id: 'oversized', label: 'Oversized Hoodies', href: '/shop/hoodies?type=oversized', gsmHint: '380+ GSM' },
  { id: 'zip-up', label: 'Zip-Up Hoodies', href: '/shop/hoodies?type=zip-up', gsmHint: '340 GSM' },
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
