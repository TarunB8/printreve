import { supabase } from './supabase';
import { validateSizeRows } from './size-validation';
import { calculateCatalogLine, placementFromZones } from './pricing';
import { calculateApparelUnitPrice } from './store';
import type { CartItem, ApparelCategory, Product, ProductVariant } from '../types';

export function itemPlacement(item: CartItem): string {
  if (item.customDetails?.placementMode) return item.customDetails.placementMode;
  if (item.customDetails?.layers) {
    const { artworks, textItems } = item.customDetails.layers;
    return placementFromZones([...artworks.filter(a => a.visible !== false).map(a => a.zone),
      ...textItems.filter(t => t.visible !== false && t.text.trim()).map(t => t.zone)]);
  }
  const zones = [item.customDetails?.frontDesign?.zone, item.customDetails?.backDesign?.zone].filter((z): z is string => !!z);
  if (zones.length) return placementFromZones(zones);
  return item.artwork_url || item.customDetails?.artworkAfterOrder ? 'front' : 'none';
}

export async function priceCatalogItems(items: CartItem[]) {
  if (!Array.isArray(items) || !items.length) throw new Error('Cart is empty.');
  const [p, v, t] = await Promise.all([
    supabase.from('products').select('*'), supabase.from('product_variants').select('*'),
    supabase.from('bulk_price_tiers').select('*').eq('is_active', true),
  ]);
  if (p.error || v.error || t.error) throw new Error('Catalog pricing is temporarily unavailable. Please retry.');
  const products = (p.data || []) as Product[], variants = (v.data || []) as ProductVariant[];
  const validatedItems = items.map(item => {
    if (!['standard','custom_apparel','custom_tshirt','bulk_batch'].includes(item.type)) throw new Error('Unsupported cart item.');
    const placement = itemPlacement(item);
    if (!['none','front','back','left_chest','front_back'].includes(placement)) throw new Error('Unsupported print placement.');
    const details = item.customDetails;
    if (placement === 'none' && (item.artwork_url || details?.artworkAfterOrder || details?.frontDesign?.artworkUrl || details?.frontDesign?.text || details?.backDesign?.artworkUrl || details?.backDesign?.text || details?.layers?.artworks.some(a => a.visible !== false) || details?.layers?.textItems.some(t => t.visible !== false && t.text.trim()))) {
      throw new Error('Choose a print placement for the attached artwork.');
    }
    if (item.productId) {
      const product = products.find(p => p.id === item.productId);
      if (!product || product.is_published === false || (product.status && product.status.toLowerCase() !== 'published') || product.in_stock === false) throw new Error(`Product ${item.name} is unavailable.`);
      const adjustment = validateSizeRows(item, product, variants);
      const tiers = (t.data || []).filter(tier => tier.product_id === product.id);
      const rawMethod = item.type === 'bulk_batch' ? item.bulkMatrixDetails?.printingType : undefined;
      const method = !rawMethod || rawMethod === 'none' ? 'dtf' : rawMethod;
      if (!['dtf','screen','embroidery'].includes(method)) throw new Error('Unsupported printing method.');
      const line = calculateCatalogLine(Number(product.base_price ?? product.price), tiers, item.quantity, placement, adjustment, method);
      const unit = Math.round(line.unitPrice * 100) / 100;
      return {...item, name:product.name, price:unit, pricingSnapshot:{basePrice: Number(product.base_price ?? product.price), tiers, placement, adjustment, method}};
    }
    if (item.type === 'standard' || item.type === 'bulk_batch') throw new Error('This item needs an available catalog product.');
    const qty = Number(item.quantity);
    if (!Number.isSafeInteger(qty) || qty < 1) throw new Error('Invalid quantity.');
    const category = item.category as ApparelCategory;
    if (!['round-neck-t-shirts','polo-t-shirts','hoodies','caps','t-shirts'].includes(category)) throw new Error('Unsupported garment.');
    const base = calculateApparelUnitPrice((category as string) === 't-shirts' ? 'round-neck-t-shirts' : category, qty).pricePerPiece;
    const line = calculateCatalogLine(base, [], qty, placement);
    return {...item, price:line.unitPrice};
  });
  const subtotal = Math.round(validatedItems.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;
  return { validatedItems, subtotal, discount:0, totalAmount:subtotal, totalCount:validatedItems.reduce((s,i) => s+i.quantity,0) };
}
