import type { CartItem } from '../types';

export function cartEditHref(item: CartItem): string | null {
  const id = encodeURIComponent(item.id);
  if (item.bulkMatrixDetails?.source === 'bulk_desk' || /^\d+ Mixed Colorways$/.test(item.selectedColor)) return `/bulk-orders?cartItem=${id}`;
  if (item.customDetails?.layers) return `/studio?cartItem=${id}`;
  if (item.productId) return `/products/${encodeURIComponent(item.productId)}?cartItem=${id}`;
  return null;
}
