import { BulkPriceTier } from '@/types';

export interface QuantityPricingResult {
  totalQuantity: number;
  baseUnitPrice: number;
  unitPrice: number;
  activeTier: BulkPriceTier | null;
  nextTier: BulkPriceTier | null;
  unitsToNextTier: number;
  subtotal: number;
  bulkSavings: number;
}

export const PLACEMENT_SURCHARGE: Record<string, number> = {
  none: 0,
  front: 60,
  back: 60,
  left_chest: 45,
  front_back: 110,
};

/**
 * Authoritative client & server quantity-based pricing calculator.
 * Uses product-specific bulk_price_tiers from Supabase when configured.
 */
export function calculateQuantityTierPricing(
  basePrice: number,
  tiers: BulkPriceTier[] | undefined,
  totalQuantity: number,
  priceAdjustment = 0
): QuantityPricingResult {
  const qty = Math.max(0, Math.floor(Number(totalQuantity) || 0));
  const cleanBase = Math.max(0, Number(basePrice) || 0) + Number(priceAdjustment || 0);

  const activeTiers = (tiers || [])
    .filter((t) => t.is_active !== false && Number(t.unit_price) > 0)
    .sort((a, b) => a.min_quantity - b.min_quantity);

  let activeTier: BulkPriceTier | null = null;
  for (const t of activeTiers) {
    const maxQ = t.max_quantity ?? Infinity;
    if (qty >= t.min_quantity && qty <= maxQ) {
      activeTier = t;
      break;
    }
  }

  // If qty exceeds all finite max_quantity ranges, pick the highest min_quantity tier
  if (!activeTier && activeTiers.length > 0 && qty > 0) {
    const highest = activeTiers[activeTiers.length - 1];
    if (qty >= highest.min_quantity) {
      activeTier = highest;
    }
  }

  const nextTier =
    activeTiers.find((t) => t.min_quantity > Math.max(1, qty) && Number(t.unit_price) < (activeTier ? Number(activeTier.unit_price) : cleanBase)) ||
    null;

  const unitPrice = activeTier
    ? Math.max(0, Number(activeTier.unit_price) + Number(priceAdjustment || 0))
    : cleanBase;

  const subtotal = unitPrice * qty;
  const baseTotal = cleanBase * qty;
  const bulkSavings = Math.max(0, baseTotal - subtotal);
  const unitsToNextTier = nextTier ? Math.max(0, nextTier.min_quantity - qty) : 0;

  return {
    totalQuantity: qty,
    baseUnitPrice: cleanBase,
    unitPrice,
    activeTier,
    nextTier,
    unitsToNextTier,
    subtotal,
    bulkSavings,
  };
}
