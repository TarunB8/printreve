import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireCustomerOrAdmin } from '@/lib/auth-server';

export interface SavedDesignItem {
  id: string;
  user_id: string;
  product_id?: string | null;
  variant_id?: string | null;
  name: string;
  garment_category: string;
  color_name: string;
  color_hex: string;
  size?: string;
  artwork_url?: string | null;
  artwork_name?: string | null;
  artwork_placement?: any;
  text_elements?: any[];
  print_technique?: string;
  customization_config?: any;
  preview_image_url?: string | null;
  unit_price?: number;
  created_at: string;
  updated_at: string;
}

// GET saved customizations for a user, or a single design by ID
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const requestedUserId = searchParams.get('userId') || undefined;
    const designId = searchParams.get('id');

    const auth = await requireCustomerOrAdmin(request, requestedUserId);
    if (!auth.authorized) return auth.response!;

    const userId = (auth.profile?.role === 'admin' || auth.profile?.role === 'super_admin') && requestedUserId
      ? requestedUserId
      : auth.user.id;
    const db = auth.supabase || supabase;

    // Try fetching from public.customer_customizations table
    let query = db.from('customer_customizations').select('*');
    if (designId) {
      query = query.eq('id', designId);
      if (auth.profile?.role !== 'admin' && auth.profile?.role !== 'super_admin') {
        query = query.eq('user_id', userId);
      }
      const { data, error } = await query.maybeSingle();
      if (!error && data) {
        return NextResponse.json({ success: true, design: data });
      }
    } else {
      query = query.eq('user_id', userId).order('created_at', { ascending: false });
      const { data, error } = await query;
      if (!error && data) {
        return NextResponse.json({ success: true, designs: data });
      }
    }

    // Fallback: Read from profiles table metadata if table DDL is not yet run
    const { data: profile } = await db
      .from('profiles')
      .select('shipping_address')
      .eq('id', userId)
      .single();

    const savedList: SavedDesignItem[] = (profile?.shipping_address as any)?._saved_designs || [];

    if (designId) {
      const found = savedList.find(d => d.id === designId);
      return NextResponse.json({ success: true, design: found || null });
    }

    return NextResponse.json({ success: true, designs: savedList });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST save or update a customization
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      id,
      userId,
      productId,
      variantId,
      name = 'Custom Garment Design',
      garmentCategory = 't-shirts',
      colorName = 'Warm Ivory',
      colorHex = '#F7F5F0',
      size = 'L',
      artworkUrl = null,
      artworkName = null,
      artworkPlacement = {},
      textElements = [],
      printTechnique = 'dtf',
      customizationConfig = {},
      previewImageUrl = null,
      unitPrice = 0,
    } = body;

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User must be authenticated to save a design.' }, { status: 401 });
    }

    const auth = await requireCustomerOrAdmin(request, userId);
    if (!auth.authorized) return auth.response!;

    const designId = id || `dsgn_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const designPayload: SavedDesignItem = {
      id: designId,
      user_id: userId,
      product_id: productId || null,
      variant_id: variantId || null,
      name: name.trim() || 'Custom Garment Design',
      garment_category: garmentCategory,
      color_name: colorName,
      color_hex: colorHex,
      size,
      artwork_url: artworkUrl,
      artwork_name: artworkName,
      artwork_placement: artworkPlacement,
      text_elements: textElements,
      print_technique: printTechnique,
      customization_config: customizationConfig,
      preview_image_url: previewImageUrl,
      unit_price: Number(unitPrice) || 0,
      created_at: now,
      updated_at: now,
    };

    const db = auth.supabase || supabase;

    // Try inserting/updating customer_customizations table
    const { data: inserted, error: dbErr } = await db
      .from('customer_customizations')
      .upsert([designPayload])
      .select()
      .maybeSingle();

    if (!dbErr && inserted) {
      return NextResponse.json({ success: true, design: inserted });
    }

    // Resilient Fallback: Persist in profiles._saved_designs
    const { data: profile } = await db
      .from('profiles')
      .select('shipping_address')
      .eq('id', userId)
      .single();

    const currentAddr = (profile?.shipping_address as any) || {};
    let savedList: SavedDesignItem[] = currentAddr._saved_designs || [];

    const existingIndex = savedList.findIndex(d => d.id === designId);
    if (existingIndex >= 0) {
      savedList[existingIndex] = { ...savedList[existingIndex], ...designPayload, updated_at: now };
    } else {
      savedList.unshift(designPayload);
    }

    await db
      .from('profiles')
      .update({
        shipping_address: {
          ...currentAddr,
          _saved_designs: savedList,
        },
      })
      .eq('id', userId);

    return NextResponse.json({ success: true, design: designPayload });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE a saved design
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const userId = searchParams.get('userId');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Design ID is required' }, { status: 400 });
    }

    const auth = await requireCustomerOrAdmin(request, userId || undefined);
    if (!auth.authorized) return auth.response!;

    const targetUserId = (auth.profile?.role === 'admin' || auth.profile?.role === 'super_admin') && userId
      ? userId
      : auth.user.id;
    const db = auth.supabase || supabase;

    // Try deleting from database table
    await db.from('customer_customizations').delete().eq('id', id).eq('user_id', targetUserId);

    // Fallback: Delete from profiles._saved_designs
    const { data: profile } = await db
      .from('profiles')
      .select('shipping_address')
      .eq('id', targetUserId)
      .single();

    const currentAddr = (profile?.shipping_address as any) || {};
    if (Array.isArray(currentAddr._saved_designs)) {
      const filtered = currentAddr._saved_designs.filter((d: any) => d.id !== id);
      await db
        .from('profiles')
        .update({
          shipping_address: {
            ...currentAddr,
            _saved_designs: filtered,
          },
        })
        .eq('id', targetUserId);
    }

    return NextResponse.json({ success: true, message: 'Design removed successfully' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
