import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth-server';
import { recordAuditLog } from '@/lib/audit-logger';

// GET images for a product or variant
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    if (!productId) {
      return NextResponse.json({ success: false, error: 'productId is required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('product_images')
      .select('*')
      .eq('product_id', productId)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, images: data || [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST register product image
export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();

    if (!body.product_id) {
      return NextResponse.json({ success: false, error: 'product_id is required' }, { status: 400 });
    }
    if (!body.storage_path) {
      return NextResponse.json({ success: false, error: 'storage_path is required' }, { status: 400 });
    }

    const isPrimary = Boolean(body.is_primary);

    // If setting as primary, unset other primaries for this product
    if (isPrimary) {
      await supabase
        .from('product_images')
        .update({ is_primary: false })
        .eq('product_id', body.product_id);
    }

    const payload = {
      product_id: body.product_id,
      variant_id: body.variant_id || null,
      storage_path: body.storage_path,
      image_source: body.image_source || 'Professionally Created',
      view_type: body.view_type || 'Front',
      approval_status: body.approval_status || 'Approved',
      is_primary: isPrimary,
      display_order: Number(body.display_order) || 1,
      alt_text: body.alt_text?.trim() || null,
    };

    const { data, error } = await supabase.from('product_images').insert([payload]).select().single();
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, image: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PUT / PATCH update image (view_type, is_primary, alt_text, display_order)
export async function PUT(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();
    const { id, product_id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Image ID is required' }, { status: 400 });
    }

    if (updates.is_primary && product_id) {
      // Unset other primaries
      await supabase
        .from('product_images')
        .update({ is_primary: false })
        .eq('product_id', product_id);
    }

    const payload: Record<string, any> = {};
    if (updates.view_type !== undefined) payload.view_type = updates.view_type;
    if (updates.image_source !== undefined) payload.image_source = updates.image_source;
    if (updates.approval_status !== undefined) payload.approval_status = updates.approval_status;
    if (updates.is_primary !== undefined) payload.is_primary = Boolean(updates.is_primary);
    if (updates.display_order !== undefined) payload.display_order = Number(updates.display_order);
    if (updates.alt_text !== undefined) payload.alt_text = updates.alt_text?.trim() || null;

    const { data, error } = await supabase
      .from('product_images')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, image: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE product image record (and optionally storage object if applicable)
export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Image ID is required' }, { status: 400 });
    }

    const { error } = await supabase.from('product_images').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Image deleted successfully' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
