import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { CartItem } from '@/types';
import { priceCatalogItems } from '@/lib/catalog-order';
import { requireCustomerOrAdmin } from '@/lib/auth-server';


async function recalculateCartItems(items: CartItem[]) {
  if (!items.length) return { validatedItems: [], subtotal:0, discount:0, totalAmount:0, totalCount:0 };
  return priceCatalogItems(items);
}

// GET cart for authenticated user
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID is required' }, { status: 400 });
    }
    const auth = await requireCustomerOrAdmin(request, userId);
    if (!auth.authorized) return auth.response!;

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
    const auth = await requireCustomerOrAdmin(request, userId);
    if (!auth.authorized) return auth.response!;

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
    const auth = await requireCustomerOrAdmin(request, userId);
    if (!auth.authorized) return auth.response!;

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
