import { Product } from '@/types';
import {
  HOODIE_VARIETIES,
  TSHIRT_VARIETIES,
  VarietyItem,
  isSupportedApparelProduct,
  resolveMainCategory,
} from '@/lib/catalogScope';

export interface SearchCategorySuggestion {
  id: string;
  label: string;
  href: string;
  mainCategory: 't-shirts' | 'hoodies';
  gsmHint?: string;
  score: number;
}

export interface SearchProductResult {
  id: string;
  name: string;
  slug: string;
  image: string;
  categoryLabel: string;
  fabricLabel: string;
  basePrice: number;
  lowestBulkPrice: number | null;
  minBulkQty: number | null;
  score: number;
  matchedVia: string;
}

export const SEARCH_SYNONYMS: Record<string, string[]> = {
  // T-shirt general
  tshirt: ['t-shirt', 'tee', 'tees', 'tshirts', 't-shirts'],
  't-shirt': ['tshirt', 'tee', 'tees', 'tshirts', 't-shirts'],
  tee: ['t-shirt', 'tshirt', 'tees', 'tshirts'],
  // V-neck
  v: ['v-neck', 'vneck', 'v neck', 'v collar', 'v shaped'],
  vneck: ['v-neck', 'v neck', 'v collar', 'v shaped'],
  'v-neck': ['vneck', 'v neck', 'v collar', 'v shaped'],
  'v collar': ['v-neck', 'vneck'],
  'v shape': ['v-neck', 'vneck'],
  'v shaped': ['v-neck', 'vneck'],
  // Round neck
  round: ['round-neck', 'round neck', 'crewneck', 'crew neck'],
  'round neck': ['round-neck', 'crewneck', 'crew neck', 'round collar'],
  'round-neck': ['round neck', 'crewneck', 'crew neck'],
  crew: ['crewneck', 'round-neck', 'round neck'],
  crewneck: ['round-neck', 'round neck', 'crew neck'],
  'crew neck': ['round-neck', 'round neck', 'crewneck'],
  // Cotton / fabric
  cot: ['cotton', 'combed cotton', 'bio-washed'],
  cotton: ['combed cotton', 'bio-washed', 'round neck'],
  combed: ['cotton', 'premium cotton'],
  // Oversized
  over: ['oversized', 'drop shoulder', 'streetwear', 'relaxed fit'],
  oversized: ['drop shoulder', 'heavyweight', 'relaxed fit', 'streetwear'],
  'drop shoulder': ['oversized', 'relaxed fit'],
  // Polo
  polo: ['pique', 'collared', 'corporate polo'],
  collar: ['polo', 'pique', 'v-neck'],
  pique: ['polo', 'corporate polo'],
  // Full sleeve
  full: ['full-sleeve', 'full sleeve', 'long sleeve'],
  'full sleeve': ['full-sleeve', 'long sleeve'],
  'long sleeve': ['full-sleeve', 'full sleeve'],
  // Sports / Dry-fit
  sports: ['dry-fit', 'dryfit', 'polyester', 'athletic', 'training', 'jersey'],
  dry: ['dry-fit', 'dryfit', 'sports'],
  dryfit: ['dry-fit', 'sports', 'polyester'],
  'dry-fit': ['dryfit', 'sports', 'polyester'],
  jersey: ['sports', 'dry-fit', 'team jersey'],
  // Hoodies
  hoodie: ['hoodies', 'hoody', 'fleece', 'pullover', 'zip-up', 'sweatshirt'],
  hoodies: ['hoodie', 'hoody', 'fleece', 'pullover', 'zip-up'],
  hoody: ['hoodie', 'hoodies', 'fleece', 'pullover', 'zip-up'],
  sweatshirt: ['hoodie', 'hoodies', 'pullover', 'fleece'],
  zip: ['zip-up', 'full-zip', 'hoodie'],
  'zip-up': ['zip', 'full-zip', 'hoodie'],
  fleece: ['hoodie', 'pullover', 'heavyweight'],
};

export function normalizeSearchText(input: string): string {
  return (input || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[-_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function compactAlnum(input: string): string {
  return normalizeSearchText(input).replace(/\s+/g, '');
}

function singularizeToken(token: string): string {
  if (token.length <= 3) return token;
  if (token.endsWith('ies')) return token.slice(0, -3) + 'y';
  if (token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

export function expandQueryTerms(rawQuery: string): {
  normalized: string;
  compact: string;
  tokens: string[];
  expandedTerms: string[];
  isSingleChar: boolean;
} {
  const normalized = normalizeSearchText(rawQuery);
  const compact = compactAlnum(rawQuery);
  const rawTokens = normalized.split(' ').filter(Boolean);
  // Keep single-char tokens only if the entire query is 1 char; for multi-word queries like "v neck", keep phrase/prefix matching exact
  const tokens = Array.from(
    new Set(
      rawTokens
        .filter((t) => rawTokens.length === 1 || t.length > 1)
        .flatMap((t) => [t, singularizeToken(t)])
    )
  );

  const expandedSet = new Set<string>();
  if (normalized) expandedSet.add(normalized);
  if (compact) expandedSet.add(compact);
  tokens.forEach((t) => expandedSet.add(t));

  // Direct phrase synonyms
  const phraseSyns = SEARCH_SYNONYMS[normalized] || SEARCH_SYNONYMS[compact] || [];
  phraseSyns.forEach((s) => {
    expandedSet.add(normalizeSearchText(s));
    expandedSet.add(compactAlnum(s));
  });

  // Token-level synonyms
  tokens.forEach((t) => {
    const syns = SEARCH_SYNONYMS[t] || [];
    syns.forEach((s) => expandedSet.add(normalizeSearchText(s)));
  });

  return {
    normalized,
    compact,
    tokens,
    expandedTerms: Array.from(expandedSet).filter(Boolean),
    isSingleChar: normalized.length === 1,
  };
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

function hasFuzzyTokenMatch(queryToken: string, targetWords: string[]): boolean {
  if (queryToken.length < 3) return false;
  const maxDist = queryToken.length >= 7 ? 2 : 1;
  return targetWords.some((w) => {
    if (Math.abs(w.length - queryToken.length) > maxDist) return false;
    return levenshtein(queryToken, w) <= maxDist;
  });
}

export function getAllCatalogCategories(): SearchCategorySuggestion[] {
  const tees: SearchCategorySuggestion[] = [
    {
      id: 't-shirts',
      label: 'All T-Shirts',
      href: '/shop/t-shirts',
      mainCategory: 't-shirts',
      score: 0,
    },
    ...TSHIRT_VARIETIES.map((v: VarietyItem) => ({
      id: v.id,
      label: v.label,
      href: v.href,
      mainCategory: 't-shirts' as const,
      gsmHint: v.gsmHint,
      score: 0,
    })),
  ];

  const hoodies: SearchCategorySuggestion[] = [
    {
      id: 'hoodies',
      label: 'All Hoodies',
      href: '/shop/hoodies',
      mainCategory: 'hoodies',
      score: 0,
    },
    ...HOODIE_VARIETIES.map((v: VarietyItem) => ({
      id: v.id,
      label: v.label,
      href: v.href,
      mainCategory: 'hoodies' as const,
      gsmHint: v.gsmHint,
      score: 0,
    })),
  ];

  return [...tees, ...hoodies];
}

export function rankCategories(rawQuery: string, limit = 5): SearchCategorySuggestion[] {
  const { normalized, compact, tokens, expandedTerms, isSingleChar } = expandQueryTerms(rawQuery);
  if (!normalized) return [];

  const all = getAllCatalogCategories();
  const scored: SearchCategorySuggestion[] = [];

  for (const cat of all) {
    const labelNorm = normalizeSearchText(cat.label);
    const labelCompact = compactAlnum(cat.label);
    const labelWords = labelNorm.split(' ').filter(Boolean);
    const idNorm = normalizeSearchText(cat.id);

    let score = 0;

    if (labelNorm === normalized || labelCompact === compact) {
      score = 950;
    } else if (labelNorm.startsWith(normalized) || labelCompact.startsWith(compact)) {
      score = 820;
    } else if (labelWords.some((w) => w.startsWith(normalized)) || idNorm.startsWith(normalized)) {
      score = 720;
    } else if (isSingleChar) {
      // Single-char synonym prefix check (e.g. "v" -> v-neck)
      const synMatched = expandedTerms.some(
        (syn) => syn.length > 1 && (labelNorm.includes(syn) || idNorm.includes(syn))
      );
      if (synMatched) score = 620;
    } else {
      if (labelNorm.includes(normalized) || labelCompact.includes(compact)) {
        score = 560;
      } else if (tokens.length > 0 && tokens.every((t) => labelNorm.includes(t) || labelCompact.includes(t))) {
        score = 520;
      } else if (expandedTerms.some((syn) => syn.length > 1 && (labelNorm.includes(syn) || idNorm.includes(syn)))) {
        score = 440;
      } else if (tokens.some((t) => hasFuzzyTokenMatch(t, labelWords))) {
        score = 240;
      }
    }

    if (score > 0) {
      scored.push({ ...cat, score });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

const FALLBACK_IMAGE_MAP: Record<string, string> = {
  vneck: '/images/apparel/tee-vneck-charcoal.jpg',
  polo: '/images/apparel/tee-polo-navy.jpg',
  fullsleeve: '/images/apparel/tee-fullsleeve-olive.jpg',
  sports: '/images/apparel/tee-sports-cobalt.jpg',
  oversizedTee: '/images/apparel/tee-oversized-black.jpg',
  oversizedHoodie: '/images/apparel/hoodie-oversized-sand.jpg',
  zipHoodie: '/images/apparel/hoodie-zipup-navy.jpg',
  hoodie: '/images/apparel/hoodie-pullover-charcoal.jpg',
  tee: '/images/apparel/tee-combed-ivory.jpg',
};

export function resolveProductThumbnail(product: Product): string {
  const rawImg =
    product.images?.find((i) => i.is_primary)?.storage_path ||
    product.images?.[0]?.storage_path ||
    product.colors?.find((c) => c.image)?.image;

  if (rawImg && !rawImg.includes('images.unsplash.com')) {
    return rawImg;
  }

  const hay = normalizeSearchText(`${product.slug} ${product.name} ${product.category || ''}`);
  const mainCat = resolveMainCategory(product);

  if (mainCat === 'hoodies') {
    if (hay.includes('zip')) return FALLBACK_IMAGE_MAP.zipHoodie;
    if (hay.includes('oversized')) return FALLBACK_IMAGE_MAP.oversizedHoodie;
    return FALLBACK_IMAGE_MAP.hoodie;
  }

  if (hay.includes('v neck') || hay.includes('vneck')) return FALLBACK_IMAGE_MAP.vneck;
  if (hay.includes('polo') || hay.includes('pique')) return FALLBACK_IMAGE_MAP.polo;
  if (hay.includes('full sleeve')) return FALLBACK_IMAGE_MAP.fullsleeve;
  if (hay.includes('sport') || hay.includes('dry fit') || hay.includes('jersey')) return FALLBACK_IMAGE_MAP.sports;
  if (hay.includes('oversized')) return FALLBACK_IMAGE_MAP.oversizedTee;
  return FALLBACK_IMAGE_MAP.tee;
}

export function rankProducts(products: Product[], rawQuery: string, limit = 12): SearchProductResult[] {
  const { normalized, compact, tokens, expandedTerms, isSingleChar } = expandQueryTerms(rawQuery);
  if (!normalized) return [];

  const supported = products.filter((p) => isSupportedApparelProduct(p));
  const results: SearchProductResult[] = [];

  for (const p of supported) {
    const nameNorm = normalizeSearchText(p.name);
    const nameCompact = compactAlnum(p.name);
    const nameWords = nameNorm.split(' ').filter(Boolean);
    const catNorm = normalizeSearchText(`${p.category || ''} ${p.subcategory || ''} ${p.collection_name || ''} ${p.style || ''} ${p.slug || ''}`);
    const fabricNorm = normalizeSearchText(`${p.gsm ? `${p.gsm} gsm ${p.gsm}` : ''} ${p.fabric || ''} ${p.fabric_composition || ''} ${p.fabric_finish || ''} ${p.fit || ''} ${p.intended_usage || ''}`);
    const descNorm = normalizeSearchText(p.description || '');
    const allWords = Array.from(new Set([...nameWords, ...catNorm.split(' '), ...fabricNorm.split(' ')])).filter(Boolean);

    let score = 0;
    let matchedVia = '';

    if (nameNorm === normalized || nameCompact === compact) {
      score = 1000;
      matchedVia = 'Exact name';
    } else if (catNorm === normalized) {
      score = 900;
      matchedVia = 'Exact category';
    } else if (nameNorm.startsWith(normalized) || nameCompact.startsWith(compact)) {
      score = 820;
      matchedVia = 'Name prefix';
    } else if (nameWords.some((w) => w.startsWith(normalized))) {
      score = 740;
      matchedVia = 'Word prefix';
    } else if (catNorm.split(' ').some((w) => w.startsWith(normalized))) {
      score = 660;
      matchedVia = 'Category prefix';
    } else if (isSingleChar) {
      // For 1-character queries (like "v"), only match configured synonym prefixes, never arbitrary descriptions
      const synHit = expandedTerms.some(
        (syn) => syn.length > 1 && (nameNorm.includes(syn) || catNorm.includes(syn))
      );
      if (synHit) {
        score = 520;
        matchedVia = 'Prefix alias';
      }
    } else {
      if (nameNorm.includes(normalized) || nameCompact.includes(compact)) {
        score = 600;
        matchedVia = 'Product name';
      } else if (tokens.length > 0 && tokens.every((t) => nameNorm.includes(t) || catNorm.includes(t) || fabricNorm.includes(t))) {
        score = 540;
        matchedVia = 'Keyword match';
      } else if (
        expandedTerms.some(
          (syn) => syn.length > 1 && (nameNorm.includes(syn) || catNorm.includes(syn) || fabricNorm.includes(syn))
        )
      ) {
        score = 440;
        matchedVia = 'Synonym match';
      } else if (descNorm.includes(normalized) || (tokens.length > 0 && tokens.every((t) => descNorm.includes(t)))) {
        score = 260;
        matchedVia = 'Description';
      } else if (tokens.some((t) => hasFuzzyTokenMatch(t, allWords))) {
        score = 160;
        matchedVia = 'Fuzzy match';
      }
    }

    if (score > 0) {
      const basePrice = Number(p.base_price || p.price || 0);
      const activeTiers = (p.bulk_price_tiers || []).filter((t) => t.is_active !== false);
      const sortedTiers = activeTiers.slice().sort((a, b) => Number(a.unit_price) - Number(b.unit_price));
      const bestTier = sortedTiers[0];

      results.push({
        id: p.id,
        name: p.name,
        slug: p.slug,
        image: resolveProductThumbnail(p),
        categoryLabel: resolveMainCategory(p) === 'hoodies' ? 'Hoodies' : 'T-Shirts',
        fabricLabel: [p.gsm ? `${p.gsm} GSM` : '', p.fabric || ''].filter(Boolean).join(' · '),
        basePrice,
        lowestBulkPrice: bestTier ? Number(bestTier.unit_price) : null,
        minBulkQty: bestTier ? Number(bestTier.min_quantity) : null,
        score,
        matchedVia,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score || a.basePrice - b.basePrice).slice(0, limit);
}

export function getSuggestedAlternatives(rawQuery: string): string[] {
  const { normalized } = expandQueryTerms(rawQuery);
  const candidates = ['Round Neck T-Shirts', 'V-Neck T-Shirts', 'Oversized T-Shirts', 'Polo T-Shirts', 'Full Sleeve', 'Sports Dry-Fit', 'Pullover Hoodies', 'Zip-Up Hoodies'];
  if (!normalized) return candidates.slice(0, 4);
  return candidates
    .map((c) => ({ c, dist: levenshtein(normalized, normalizeSearchText(c)) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 4)
    .map((x) => x.c);
}
