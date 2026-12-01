import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth-server';
import { recordAuditLog } from '@/lib/audit-logger';

// GET variants for a specific product or all variants
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    let query = supabase.from('product_variants').select('*');
    if (productId) {
      query = query.eq('product_id', productId);
    }
    query = query.order('color_name', { ascending: true }).order('size', { ascending: true });

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, variants: data || [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST create a single variant or batch create variants
export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();

    // Support single or multiple
    const items = Array.isArray(body) ? body : [body];

    if (items.length === 0) {
      return NextResponse.json({ success: false, error: 'No variant data provided' }, { status: 400 });
    }

    const payloads = [];
    for (const v of items) {
      if (!v.product_id) {
        return NextResponse.json({ success: false, error: 'product_id is required' }, { status: 400 });
      }
      if (!v.color_name || !v.color_name.trim()) {
        return NextResponse.json({ success: false, error: 'color_name is required' }, { status: 400 });
      }
      if (!v.size || !v.size.trim()) {
        return NextResponse.json({ success: false, error: 'size is required' }, { status: 400 });
      }

      const prodPrefix = v.product_id.slice(0, 4).toUpperCase();
      const colPrefix = v.color_name.trim().slice(0, 3).toUpperCase();
      const sizeClean = v.size.trim().toUpperCase();
      const generatedSku = `${prodPrefix}-${colPrefix}-${sizeClean}`;

      payloads.push({
        product_id: v.product_id,
        color_name: v.color_name.trim(),
        color_hex: v.color_hex || '#171717',
        size: v.size.trim(),
        sku: (v.sku && v.sku.trim()) ? v.sku.trim().toUpperCase() : generatedSku,
        price_adjustment: Number(v.price_adjustment) || 0,
        stock_quantity: v.stock_quantity === '' || v.stock_quantity === null || v.stock_quantity === undefined
          ? null
          : Number(v.stock_quantity),
        is_active: v.is_active !== undefined ? Boolean(v.is_active) : true,
      });
    }

    const { data, error } = await supabase.from('product_variants').insert(payloads).select();
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, variants: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PUT / PATCH update a variant
export async function PUT(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Variant ID is required' }, { status: 400 });
    }

    const payload: Record<string, any> = {};
    if (updates.color_name !== undefined) payload.color_name = updates.color_name.trim();
    if (updates.color_hex !== undefined) payload.color_hex = updates.color_hex;
    if (updates.size !== undefined) payload.size = updates.size.trim();
    if (updates.sku !== undefined) payload.sku = updates.sku.trim().toUpperCase();
    if (updates.price_adjustment !== undefined) payload.price_adjustment = Number(updates.price_adjustment) || 0;
    if (updates.stock_quantity !== undefined) {
      payload.stock_quantity = updates.stock_quantity === null || updates.stock_quantity === '' ? null : Number(updates.stock_quantity);
    }
    if (updates.is_active !== undefined) payload.is_active = Boolean(updates.is_active);

    const { data, error } = await supabase
      .from('product_variants')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, variant: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE a variant safely
export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Variant ID is required' }, { status: 400 });
    }

    const { error } = await supabase.from('product_variants').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Variant deleted successfully' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
