import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth-server';
import { recordAuditLog } from '@/lib/audit-logger';

// GET single product with all details, variants, images, and bulk pricing tiers
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const cleanId = decodeURIComponent(id).trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanId);

    // Fetch product with joined category, variants, images, and tiers
    let { data: product, error } = await supabase
      .from('products')
      .select('*, category_rel:categories(*), variants:product_variants(*), images:product_images(*), bulk_price_tiers(*)')
      .eq(isUuid ? 'id' : 'slug', cleanId)
      .maybeSingle();

    if (error) {
      const fallbackRes = await supabase
        .from('products')
        .select('*, category_rel:categories(*), variants:product_variants(*), images:product_images(*)')
        .eq(isUuid ? 'id' : 'slug', cleanId)
        .maybeSingle();
      product = fallbackRes.data;
      error = fallbackRes.error;
    }

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    if (!product) {
      return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, product });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PATCH update product fields
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const { id } = await params;
    const body = await request.json();

    const updates: Record<string, any> = {};
    if (body.name !== undefined) updates.name = body.name.trim();
    if (body.slug !== undefined) updates.slug = body.slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (body.category_id !== undefined) updates.category_id = body.category_id;
    if (body.category !== undefined) updates.category = body.category;
    if (body.style !== undefined) updates.style = body.style.trim();
    if (body.fit !== undefined && !body.style) updates.style = body.fit.trim();
    if (body.fabric !== undefined) updates.fabric = body.fabric.trim();
    if (body.gsm !== undefined) updates.gsm = body.gsm ? Number(body.gsm) : null;
    if (body.features !== undefined && Array.isArray(body.features)) updates.features = body.features;
    if (body.colors !== undefined && Array.isArray(body.colors)) updates.colors = body.colors;
    if (body.sizes !== undefined && Array.isArray(body.sizes)) updates.sizes = body.sizes;
    if (body.quality_level !== undefined && !body.badge) updates.badge = body.quality_level.trim();
    if (body.base_price !== undefined) {
      const p = Number(body.base_price);
      updates.base_price = p;
      updates.price = p;
    }
    if (body.original_price !== undefined) updates.original_price = body.original_price ? Number(body.original_price) : null;
    if (body.description !== undefined) updates.description = body.description.trim();
    if (body.status !== undefined) updates.status = body.status;
    if (body.inventory_tracking_enabled !== undefined) updates.inventory_tracking_enabled = Boolean(body.inventory_tracking_enabled);
    if (body.badge !== undefined) updates.badge = body.badge ? body.badge.trim() : null;
    if (body.in_stock !== undefined) updates.in_stock = Boolean(body.in_stock);
    if (body.featured !== undefined) updates.featured = Boolean(body.featured);

    const { data: updated, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select('*, category_rel:categories(*)')
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, product: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE product safely (checks for orders or archival preference)
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';

    // Verify product exists
    const { data: product, error: findErr } = await supabase
      .from('products')
      .select('id, name')
      .eq('id', id)
      .single();

    if (findErr || !product) {
      return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
    }

    // Check if dependent orders reference this product
    // Because orders store cart items JSONB, let's query orders that might contain this product id
    const { data: relatedOrders } = await supabase
      .from('orders')
      .select('id, order_number');

    const hasOrderLink = (relatedOrders || []).some(o => 
      JSON.stringify(o).includes(id)
    );

    if (hasOrderLink && !force) {
      // Safe archival recommendation as per development rules
      const { data: archived, error: archErr } = await supabase
        .from('products')
        .update({ status: 'Archived' })
        .eq('id', id)
        .select()
        .single();

      if (archErr) {
        return NextResponse.json({ success: false, error: archErr.message }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        archived: true,
        message: `Product "${product.name}" has historical order records and has been safely set to "Archived" instead of being permanently removed.`
      });
    }

    // If safe to delete, clean up child records (variants, images, tiers) then product
    await Promise.all([
      supabase.from('product_variants').delete().eq('product_id', id),
      supabase.from('product_images').delete().eq('product_id', id),
      supabase.from('bulk_price_tiers').delete().eq('product_id', id),
      supabase.from('product_pricing').delete().eq('product_id', id),
    ]);

    const { error: delErr } = await supabase.from('products').delete().eq('id', id);
    if (delErr) {
      return NextResponse.json({ success: false, error: delErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `Product "${product.name}" and its variants were safely deleted.`
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
