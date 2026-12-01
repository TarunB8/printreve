import { Product, CartItem, OrderSubmission, BulkQuoteSubmission, PricingSlab, ApparelCategory } from '@/types';
import { supabase, getSupabaseClient } from './supabase';

export interface ArtworkRevisionItem {
  version: number;
  artwork_url: string;
  preview_url?: string;
  thumbnail_url?: string;
  uploaded_at: string;
  uploaded_by?: string;
  customer_comments?: string;
  admin_feedback?: string;
  status: 'AWAITING_REVIEW' | 'REVISION_REQUIRED' | 'APPROVED' | 'REJECTED';
  reviewed_at?: string;
}

export interface OrderAdminNote {
  id: string;
  author: string;
  note: string;
  is_pinned?: boolean;
  created_at: string;
}

export interface OrderActivityLogItem {
  id: string;
  timestamp: string;
  action_type: string;
  from_status?: string;
  to_status?: string;
  actor: string;
  notes?: string;
}

export interface AdminOrder {
  id: string;
  order_number: string;
  customer_id?: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: any;
  items: CartItem[];
  subtotal: number;
  discount: number;
  shipping_fee: number;
  total_amount: number;
  payment_method: 'partial_cod' | 'complete_online';
  payment_details?: {
    advanceAmount?: number;
    codRemainingAmount?: number;
    fullAmountPaid?: number;
    onlineDiscountApplied?: number;
    razorpay_payment_id?: string;
    razorpay_order_id?: string;
  };
  payment_status: 'advance_paid' | 'fully_paid' | 'pending';
  order_status: string;
  order_type?: 'REGULAR' | 'BULK';
  approval_workflow?: 'approval_first' | 'payment_first';
  artwork_approval_status?: 'AWAITING_REVIEW' | 'REVISION_REQUIRED' | 'APPROVED' | 'REJECTED';
  advance_percentage?: number;
  whatsapp_status?: 'not_sent' | 'sent_preview' | 'confirmed_by_customer' | 'revision_needed';
  artwork_approval?: {
    approved_by_customer?: boolean;
    approval_timestamp?: string;
    approved_version_url?: string;
    revision_notes?: string;
    status?: 'AWAITING_REVIEW' | 'REVISION_REQUIRED' | 'APPROVED' | 'REJECTED';
    admin_feedback?: string;
    reviewed_at?: string;
  };
  artwork_history?: ArtworkRevisionItem[];
  admin_notes?: OrderAdminNote[];
  activity_logs?: OrderActivityLogItem[];
  created_at: string;
  updated_at?: string;
}

export interface AdminBulkQuote {
  id: string;
  quote_number: string;
  company_name: string;
  contact_name: string;
  email: string;
  phone: string;
  product_category: string;
  quantity: number;
  customization_type: string;
  target_delivery_date?: string;
  notes?: string;
  quoted_amount?: number;
  quote_validity?: string;
  admin_notes?: string;
  status: 'new' | 'reviewing' | 'quoted' | 'accepted' | 'rejected' | 'converted' | 'closed';
  converted_order_id?: string;
  converted_order_number?: string;
  created_at: string;
}

// Category-specific quantity-based pricing slabs
export const PRICING_SLABS: Record<ApparelCategory, PricingSlab[]> = {
  'round-neck-t-shirts': [
    { minQty: 1, maxQty: 4, pricePerPiece: 550, label: '1–4 pieces' },
    { minQty: 5, maxQty: 5, pricePerPiece: 500, label: '5 pieces' },
    { minQty: 6, maxQty: 10, pricePerPiece: 475, label: '6–10 pieces' },
    { minQty: 11, maxQty: 25, pricePerPiece: 450, label: '11–25 pieces' },
    { minQty: 26, maxQty: 50, pricePerPiece: 420, label: '26–50 pieces' },
    { minQty: 51, maxQty: 100, pricePerPiece: 390, label: '51–100 pieces' },
    { minQty: 101, maxQty: null, pricePerPiece: 350, label: '100+ pieces' },
  ],
  'polo-t-shirts': [
    { minQty: 1, maxQty: 4, pricePerPiece: 650, label: '1–4 pieces' },
    { minQty: 5, maxQty: 5, pricePerPiece: 600, label: '5 pieces' },
    { minQty: 6, maxQty: 10, pricePerPiece: 560, label: '6–10 pieces' },
    { minQty: 11, maxQty: 25, pricePerPiece: 520, label: '11–25 pieces' },
    { minQty: 26, maxQty: 50, pricePerPiece: 480, label: '26–50 pieces' },
    { minQty: 51, maxQty: 100, pricePerPiece: 440, label: '51–100 pieces' },
    { minQty: 101, maxQty: null, pricePerPiece: 399, label: '100+ pieces' },
  ],
  'hoodies': [
    { minQty: 1, maxQty: 4, pricePerPiece: 1399, label: '1–4 pieces' },
    { minQty: 5, maxQty: 5, pricePerPiece: 1299, label: '5 pieces' },
    { minQty: 6, maxQty: 10, pricePerPiece: 1220, label: '6–10 pieces' },
    { minQty: 11, maxQty: 25, pricePerPiece: 1150, label: '11–25 pieces' },
    { minQty: 26, maxQty: 50, pricePerPiece: 1080, label: '26–50 pieces' },
    { minQty: 51, maxQty: 100, pricePerPiece: 990, label: '51–100 pieces' },
    { minQty: 101, maxQty: null, pricePerPiece: 899, label: '100+ pieces' },
  ],
  'caps': [
    { minQty: 1, maxQty: 4, pricePerPiece: 399, label: '1–4 pieces' },
    { minQty: 5, maxQty: 5, pricePerPiece: 375, label: '5 pieces' },
    { minQty: 6, maxQty: 10, pricePerPiece: 350, label: '6–10 pieces' },
    { minQty: 11, maxQty: 25, pricePerPiece: 325, label: '11–25 pieces' },
    { minQty: 26, maxQty: 50, pricePerPiece: 299, label: '26–50 pieces' },
    { minQty: 51, maxQty: 100, pricePerPiece: 279, label: '51–100 pieces' },
    { minQty: 101, maxQty: null, pricePerPiece: 249, label: '100+ pieces' },
  ],
};

export const PRINTING_CHARGES = {
  front: { dtf: 100, screen: 60, embroidery: 140 },
  back: { dtf: 100, screen: 60, embroidery: 140 },
};

export const ONLINE_PAYMENT_DISCOUNT = 100; // ₹100 instant discount for 100% online payment

export function calculateApparelUnitPrice(category: ApparelCategory, totalQty: number): { pricePerPiece: number; slab: PricingSlab } {
  const slabs = PRICING_SLABS[category] || PRICING_SLABS['round-neck-t-shirts'];
  for (const slab of slabs) {
    if (totalQty >= slab.minQty && (slab.maxQty === null || totalQty <= slab.maxQty)) {
      return { pricePerPiece: slab.pricePerPiece, slab };
    }
  }
  return { pricePerPiece: slabs[0].pricePerPiece, slab: slabs[0] };
}

// ==========================================
// REAL SUPABASE DATABASE OPERATIONS
// ==========================================

export async function getStoreProducts(category?: string): Promise<Product[]> {
  try {
    let query = supabase.from('products').select('*').order('created_at', { ascending: false });
    if (category && category !== 'all') {
      query = query.eq('category', category);
    }
    const { data, error } = await query;
    if (error) {
      console.error('[Supabase Store] Error fetching products:', error);
      return [];
    }
    return data || [];
  } catch (err) {
    console.error('[Supabase Store] Exception fetching products:', err);
    return [];
  }
}

export async function getStoreProductBySlug(slug: string): Promise<Product | null> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .or(`slug.eq.${slug},id.eq.${slug}`)
      .single();

    if (error) return null;
    return data;
  } catch (err) {
    return null;
  }
}

export async function addStoreProduct(product: Partial<Product>): Promise<Product | null> {
  try {
    const payload = {
      slug: product.slug || `prod-${Date.now()}`,
      name: product.name || 'Untitled Garment',
      category: (product.category as ApparelCategory) || 'round-neck-t-shirts',
      category_id: product.category_id || null,
      style: product.style || 'Round Neck',
      base_price: product.base_price !== undefined ? Number(product.base_price) : (Number(product.price) || 550),
      price: Number(product.price) || (product.base_price ? Number(product.base_price) : 550),
      original_price: product.original_price ? Number(product.original_price) : null,
      rating: product.rating || 5.0,
      reviews_count: product.reviews_count || 1,
      badge: product.badge || 'New',
      gsm: product.gsm ? Number(product.gsm) : 240,
      fabric: product.fabric || '100% Cotton Bio-Washed',
      description: product.description || 'Premium custom apparel.',
      features: product.features || ['Combed cotton', 'Fade-resistant dye'],
      colors: product.colors || [{ name: 'Warm Ivory', hex: '#F7F5F0', image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=900&auto=format&fit=crop&q=85', isDark: false }],
      sizes: product.sizes || ['S', 'M', 'L', 'XL', 'XXL'],
      in_stock: product.in_stock !== undefined ? product.in_stock : true,
      status: product.status || 'Draft',
      inventory_tracking_enabled: product.inventory_tracking_enabled || false,
    };

    const { data, error } = await supabase.from('products').insert([payload]).select().single();
    if (error) {
      console.error('[Supabase Store] Error adding product:', error);
      return null;
    }
    return data;
  } catch (err) {
    console.error('[Supabase Store] Exception adding product:', err);
    return null;
  }
}

export async function getStoreCategories() {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

export async function getProductVariants(productId: string) {
  try {
    const { data, error } = await supabase
      .from('product_variants')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: true });
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

export async function updateStoreProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
  try {
    const { data, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[Supabase Store] Error updating product:', error);
      return null;
    }
    return data;
  } catch (err) {
    return null;
  }
}

export async function deleteStoreProduct(id: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) {
      console.error('[Supabase Store] Error deleting product:', error);
      return false;
    }
    return true;
  } catch (err) {
    return false;
  }
}

export async function getStoreOrders(userEmail?: string): Promise<AdminOrder[]> {
  try {
    let query = supabase.from('orders').select('*').order('created_at', { ascending: false });
    if (userEmail) {
      query = query.eq('customer_email', userEmail);
    }
    const { data, error } = await query;
    if (error) {
      console.error('[Supabase Store] Error fetching orders:', error);
      return [];
    }
    return data || [];
  } catch (err) {
    console.error('[Supabase Store] Exception fetching orders:', err);
    return [];
  }
}

export async function getStoreOrderByNumber(orderNumber: string): Promise<AdminOrder | null> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .or(`order_number.eq.${orderNumber},id.eq.${orderNumber}`)
      .single();

    if (error) return null;
    return data;
  } catch (err) {
    return null;
  }
}

export async function addStoreOrder(orderData: Partial<AdminOrder>): Promise<AdminOrder | null> {
  try {
    const totalAmount = Number(orderData.total_amount) || 0;
    const isOnline = orderData.payment_method === 'complete_online';
    const advance = isOnline ? 0 : Math.round(totalAmount * 0.3);
    const codRemaining = isOnline ? 0 : totalAmount - advance;

    const payload = {
      order_number: orderData.order_number || `PR-${Date.now().toString().slice(-4)}-${Math.floor(1000 + Math.random() * 9000)}`,
      customer_name: orderData.customer_name || 'Customer',
      customer_email: orderData.customer_email || 'customer@example.com',
      customer_phone: orderData.customer_phone || '',
      shipping_address: orderData.shipping_address || {},
      items: orderData.items || [],
      subtotal: Number(orderData.subtotal) || totalAmount,
      discount: Number(orderData.discount) || 0,
      shipping_fee: Number(orderData.shipping_fee) || 0,
      total_amount: totalAmount,
      payment_method: orderData.payment_method || 'partial_cod',
      payment_status: isOnline ? 'fully_paid' : 'advance_paid',
      order_status: orderData.order_status || 'awaiting_design_confirmation',
    };

    const { data, error } = await supabase.from('orders').insert([payload]).select().single();
    if (error) {
      console.error('[Supabase Store] Error inserting order:', error);
      return null;
    }
    return data;
  } catch (err) {
    console.error('[Supabase Store] Exception inserting order:', err);
    return null;
  }
}

export async function updateStoreOrderStatus(
  id: string,
  updates: Partial<AdminOrder>
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('orders')
      .update(updates)
      .or(`id.eq.${id},order_number.eq.${id}`);

    if (error) {
      console.error('[Supabase Store] Error updating order status:', error);
      return false;
    }
    return true;
  } catch (err) {
    return false;
  }
}

export async function getStoreQuotes(): Promise<AdminBulkQuote[]> {
  try {
    const { data, error } = await supabase
      .from('bulk_quotes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[Supabase Store] Error fetching quotes:', error);
      return [];
    }
    return data || [];
  } catch (err) {
    return [];
  }
}

export async function addStoreQuote(quote: Partial<AdminBulkQuote>): Promise<AdminBulkQuote | null> {
  try {
    const payload = {
      quote_number: quote.quote_number || `PR-BQ-${Math.floor(1000 + Math.random() * 9000)}`,
      company_name: quote.company_name || 'Organization',
      contact_name: quote.contact_name || 'Contact',
      email: quote.email || '',
      phone: quote.phone || '',
      product_category: quote.product_category || 'Round Neck T-Shirts',
      quantity: Number(quote.quantity) || 50,
      customization_type: quote.customization_type || 'DTF Print',
      notes: quote.notes || '',
      status: 'new',
    };

    const { data, error } = await supabase.from('bulk_quotes').insert([payload]).select().single();
    if (error) {
      console.error('[Supabase Store] Error inserting bulk quote:', error);
      return null;
    }
    return data;
  } catch (err) {
    return null;
  }
}

export async function updateStoreQuoteStatus(
  id: string,
  status: AdminBulkQuote['status']
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('bulk_quotes')
      .update({ status })
      .or(`id.eq.${id},quote_number.eq.${id}`);

    if (error) {
      console.error('[Supabase Store] Error updating quote status:', error);
      return false;
    }
    return true;
  } catch (err) {
    return false;
  }
}
