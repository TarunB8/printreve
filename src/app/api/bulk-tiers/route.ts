import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth-server';
import { recordAuditLog } from '@/lib/audit-logger';

// GET tiers for a product
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    let query = supabase.from('bulk_price_tiers').select('*, product:products(name, slug, base_price)');
    if (productId) {
      query = query.eq('product_id', productId);
    }
    query = query.order('min_quantity', { ascending: true });

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, tiers: data || [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST create bulk price tier
export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();

    if (!body.product_id) {
      return NextResponse.json({ success: false, error: 'Product ID is required' }, { status: 400 });
    }

    const minQty = Number(body.min_quantity);
    const maxQty = body.max_quantity ? Number(body.max_quantity) : null;
    const unitPrice = Number(body.unit_price);

    if (isNaN(minQty) || minQty < 1) {
      return NextResponse.json({ success: false, error: 'Minimum quantity must be at least 1' }, { status: 400 });
    }
    if (maxQty !== null && (isNaN(maxQty) || maxQty < minQty)) {
      return NextResponse.json({ success: false, error: 'Maximum quantity must be greater than or equal to minimum quantity' }, { status: 400 });
    }
    if (isNaN(unitPrice) || unitPrice <= 0) {
      return NextResponse.json({ success: false, error: 'Unit price must be greater than zero' }, { status: 400 });
    }

    // Check for overlapping quantity ranges for this product
    const { data: existingTiers, error: fetchErr } = await supabase
      .from('bulk_price_tiers')
      .select('*')
      .eq('product_id', body.product_id);

    if (!fetchErr && existingTiers) {
      for (const t of existingTiers) {
        const tMin = t.min_quantity;
        const tMax = t.max_quantity ?? Infinity;
        const newMax = maxQty ?? Infinity;

        // Overlap condition: Math.max(minQty, tMin) <= Math.min(newMax, tMax)
        if (Math.max(minQty, tMin) <= Math.min(newMax, tMax)) {
          return NextResponse.json({
            success: false,
            error: `Range conflict: ${minQty}–${maxQty ?? '∞'} overlaps with existing tier ${tMin}–${t.max_quantity ?? '∞'}. Please adjust the quantities.`
          }, { status: 400 });
        }
      }
    }

    const payload = {
      product_id: body.product_id,
      min_quantity: minQty,
      max_quantity: maxQty,
      unit_price: unitPrice,
      is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
    };

    const { data, error } = await supabase.from('bulk_price_tiers').insert([payload]).select().single();
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, tier: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PUT / PATCH update bulk price tier
export async function PUT(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Tier ID is required' }, { status: 400 });
    }

    const payload: Record<string, any> = {};
    if (updates.min_quantity !== undefined) payload.min_quantity = Number(updates.min_quantity);
    if (updates.max_quantity !== undefined) payload.max_quantity = updates.max_quantity === null || updates.max_quantity === '' ? null : Number(updates.max_quantity);
    if (updates.unit_price !== undefined) payload.unit_price = Number(updates.unit_price);
    if (updates.is_active !== undefined) payload.is_active = Boolean(updates.is_active);

    const { data, error } = await supabase
      .from('bulk_price_tiers')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, tier: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE bulk price tier
export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Tier ID is required' }, { status: 400 });
    }

    const { error } = await supabase.from('bulk_price_tiers').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Pricing tier deleted successfully' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
