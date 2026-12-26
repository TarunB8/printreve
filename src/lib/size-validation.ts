import type { CartItem, Product, ProductVariant } from '../types';

export function validateSizeRows(item: CartItem, product: Product, variants: ProductVariant[]) {
  const qty = Number(item.quantity);
  if (!Number.isSafeInteger(qty) || qty < 1) throw new Error('Quantity must be a positive whole number.');
  if (qty < Math.max(1, Number(product.min_order_quantity) || 1)) throw new Error(`${product.name} requires at least ${product.min_order_quantity} pieces.`);
  const rows = item.bulkMatrixDetails?.rows?.length ? item.bulkMatrixDetails.rows : [{ size:item.selectedSize, color:item.selectedColor, quantity:qty }];
  const counts = new Map<string, number>();
  const productVariants = variants.filter(v => v.product_id === product.id);
  let sum = 0, adjustment = 0;
  for (const row of rows) {
    if (!Number.isSafeInteger(row.quantity) || row.quantity < 1) throw new Error('Size quantities must be positive whole numbers.');
    if (item.type !== 'bulk_batch' && row.color !== item.selectedColor) throw new Error('Size colour does not match the selected product colour.');
    const variant = productVariants.find(v => v.size.toLowerCase() === row.size.toLowerCase() && v.color_name.toLowerCase() === row.color.toLowerCase());
    if (productVariants.length && !variant) throw new Error(`Unavailable variant: ${row.color} / ${row.size}.`);
    if (!productVariants.length && ((product.sizes?.length && !product.sizes.some(s => s.toLowerCase() === row.size.toLowerCase())) ||
      (product.colors?.length && !product.colors.some(c => c.name.toLowerCase() === row.color.toLowerCase())))) {
      throw new Error(`Unavailable variant: ${row.color} / ${row.size}.`);
    }
    if (variant?.is_active === false) throw new Error(`Unavailable size: ${row.size}.`);
    const key = `${row.color.toLowerCase()}:${row.size.toLowerCase()}`;
    const count = (counts.get(key) || 0) + row.quantity;
    counts.set(key, count);
    if (product.inventory_tracking_enabled && variant?.stock_quantity != null && count > variant.stock_quantity) throw new Error(`Only ${variant.stock_quantity} pieces available in ${row.size}.`);
    sum += row.quantity;
    adjustment += (Number(variant?.price_adjustment) || 0) * row.quantity;
  }
  if (sum !== qty) throw new Error('Size quantities must match the total quantity.');
  return adjustment / qty;
}
