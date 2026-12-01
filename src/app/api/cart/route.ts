import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { CartItem } from '@/types';
import { calculateApparelUnitPrice, PRINTING_CHARGES } from '@/lib/store';

// Helper: Revalidate and recalculate item pricing against Supabase database
async function recalculateCartItems(items: CartItem[]): Promise<{
  validatedItems: CartItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  totalCount: number;
}> {
  if (!Array.isArray(items) || items.length === 0) {
    return { validatedItems: [], subtotal: 0, discount: 0, totalAmount: 0, totalCount: 0 };
  }

  // Fetch all published products to cross-reference
  const { data: dbProducts } = await supabase
    .from('products')
    .select('id, name, slug, base_price, is_published, status');

  const productMap = new Map<string, any>();
  if (dbProducts) {
    dbProducts.forEach((p) => productMap.set(p.id, p));
  }

  // Fetch variants for price adjustments
  const { data: dbVariants } = await supabase
    .from('product_variants')
    .select('id, product_id, color_name, size, price_adjustment, is_active');

  const variantMap = new Map<string, any>();
  if (dbVariants) {
    dbVariants.forEach((v) => variantMap.set(v.id, v));
  }

  const validatedItems: CartItem[] = [];

  for (const item of items) {
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));

    // 1. STANDARD CATALOG PRODUCT
    if (item.type === 'standard' && item.productId) {
      const dbProd = productMap.get(item.productId);
      // Skip if product not published or archived
      if (!dbProd || dbProd.is_published === false || dbProd.status === 'archived') {
        continue;
      }

      let priceAdjustment = 0;
      if (item.variantId && variantMap.has(item.variantId)) {
        const dbVar = variantMap.get(item.variantId);
        if (dbVar.is_active !== false) {
          priceAdjustment = Number(dbVar.price_adjustment) || 0;
        }
      }

      const verifiedUnitPrice = Number(dbProd.base_price) + priceAdjustment;

      validatedItems.push({
        ...item,
        name: dbProd.name || item.name,
        price: verifiedUnitPrice,
        quantity: qty,
      });
    }

    // 2. CUSTOM APPAREL DESIGN (Phase 4 3D Customizer)
    else if (item.type === 'custom_apparel' || item.type === 'custom_tshirt') {
      const cat = item.category || 'round-neck-t-shirts';
      const baseCategory =
        cat.includes('hoodie') ? 'hoodies' : cat.includes('polo') ? 'polo-t-shirts' : 'round-neck-t-shirts';

      // Slabs from store
      const { pricePerPiece } = calculateApparelUnitPrice(baseCategory as any, qty);
      const printTech = (item.customDetails?.frontDesign?.printTechnique || 'dtf') as 'dtf' | 'screen' | 'embroidery';
      const printSurcharge = PRINTING_CHARGES.front[printTech] || 60;
      const verifiedUnitPrice = pricePerPiece + printSurcharge;

      validatedItems.push({
        ...item,
        price: verifiedUnitPrice,
        quantity: qty,
      });
    }

    // 3. BULK MATRIX BATCH (Volume manufacturing)
    else if (item.type === 'bulk_batch') {
      const cat = item.category || 'round-neck-t-shirts';
      const baseCategory =
        cat.includes('hoodie') ? 'hoodies' : cat.includes('polo') ? 'polo-t-shirts' : 'round-neck-t-shirts';

      const totalBatchUnits = item.bulkMatrixDetails?.totalUnits || qty;
      const { pricePerPiece, slab } = calculateApparelUnitPrice(baseCategory as any, totalBatchUnits);

      const printTech = (item.customDetails?.frontDesign?.printTechnique || 'dtf') as 'dtf' | 'screen' | 'embroidery';
      const printSurcharge = PRINTING_CHARGES.front[printTech] || 60;
      const effectiveUnitCost = pricePerPiece + printSurcharge;

      validatedItems.push({
        ...item,
        price: effectiveUnitCost,
        quantity: totalBatchUnits,
        bulkMatrixDetails: {
          ...item.bulkMatrixDetails,
          rows: item.bulkMatrixDetails?.rows || [],
          totalUnits: totalBatchUnits,
          slabApplied: slab,
        },
      });
    }

    // Fallback for generic or uncategorized items
    else {
      validatedItems.push({
        ...item,
        quantity: qty,
        price: Math.max(0, Number(item.price) || 0),
      });
    }
  }

  const totalCount = validatedItems.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = validatedItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // Bulk tier volume discount on total cart
  let discount = 0;
  if (totalCount >= 50) {
    discount = Math.round(subtotal * 0.20);
  } else if (totalCount >= 25) {
    discount = Math.round(subtotal * 0.15);
  } else if (totalCount >= 10) {
    discount = Math.round(subtotal * 0.10);
  }

  const totalAmount = Math.max(0, subtotal - discount);

  return {
    validatedItems,
    subtotal,
    discount,
    totalAmount,
    totalCount,
  };
}

// GET cart for authenticated user
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID is required' }, { status: 400 });
    }

    // 1. Try reading from public.customer_carts table
    const { data: cartData, error: cartErr } = await supabase
      .from('customer_carts')
      .select('items')
      .eq('user_id', userId)
      .maybeSingle();

    let rawItems: CartItem[] = [];

    if (!cartErr && cartData && Array.isArray(cartData.items)) {
      rawItems = cartData.items;
    } else {
      // 2. Resilient Fallback: read from profiles.shipping_address._cart
      const { data: profile } = await supabase
        .from('profiles')
        .select('shipping_address')
        .eq('id', userId)
        .single();

      rawItems = (profile?.shipping_address as any)?._cart || [];
    }

    // Revalidate pricing on server against Supabase catalog
    const summary = await recalculateCartItems(rawItems);

    return NextResponse.json({
      success: true,
      items: summary.validatedItems,
      subtotal: summary.subtotal,
      discount: summary.discount,
      totalAmount: summary.totalAmount,
      totalCount: summary.totalCount,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST sync / save cart
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, items } = body;

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID is required' }, { status: 400 });
    }

    // Server-side recalculation & validation
    const summary = await recalculateCartItems(items || []);

    const now = new Date().toISOString();

    // 1. Try upserting into public.customer_carts
    const { error: dbErr } = await supabase
      .from('customer_carts')
      .upsert({
        user_id: userId,
        items: summary.validatedItems,
        updated_at: now,
      });

    // 2. Resilient Fallback: update profile shipping_address._cart
    if (dbErr) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('shipping_address')
        .eq('id', userId)
        .single();

      const currentAddr = (profile?.shipping_address as any) || {};
      await supabase
        .from('profiles')
        .update({
          shipping_address: {
            ...currentAddr,
            _cart: summary.validatedItems,
          },
        })
        .eq('id', userId);
    }

    return NextResponse.json({
      success: true,
      items: summary.validatedItems,
      subtotal: summary.subtotal,
      discount: summary.discount,
      totalAmount: summary.totalAmount,
      totalCount: summary.totalCount,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE clear cart
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID is required' }, { status: 400 });
    }

    await supabase.from('customer_carts').delete().eq('user_id', userId);

    // Also clear profile fallback
    const { data: profile } = await supabase
      .from('profiles')
      .select('shipping_address')
      .eq('id', userId)
      .single();

    const currentAddr = (profile?.shipping_address as any) || {};
    if (currentAddr._cart) {
      delete currentAddr._cart;
      await supabase.from('profiles').update({ shipping_address: currentAddr }).eq('id', userId);
    }

    return NextResponse.json({ success: true, message: 'Cart cleared' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
