import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth-server';
import { recordAuditLog } from '@/lib/audit-logger';
import { UNSUPPORTED_CATEGORY_KEYWORDS } from '@/lib/catalogScope';

// GET all categories (excluding unsupported categories unless includeUnsupported=true)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeUnsupported = searchParams.get('includeUnsupported') === 'true';

    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const categories = includeUnsupported
      ? (data || [])
      : (data || []).filter((c: any) => {
          const slug = String(c.slug || '').toLowerCase();
          const name = String(c.name || '').toLowerCase();
          return !UNSUPPORTED_CATEGORY_KEYWORDS.some((kw) => slug.includes(kw) || name.includes(kw));
        });

    return NextResponse.json({ success: true, categories });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST create category
export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ success: false, error: 'Category name is required' }, { status: 400 });
    }

    const cleanName = body.name.trim();
    const slug = (body.slug || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')).replace(/^-|-$/g, '');

    // Check for existing slug
    const { data: existing } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ success: false, error: `Category with slug "${slug}" already exists.` }, { status: 400 });
    }

    const payload = {
      name: cleanName,
      slug,
      description: body.description?.trim() || null,
      is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
      display_order: Number(body.display_order) || 0,
    };

    const { data, error } = await supabase.from('categories').insert([payload]).select().single();
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, category: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PUT / PATCH update category
export async function PUT(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Category ID is required' }, { status: 400 });
    }

    const payload: Record<string, any> = {};
    if (updates.name !== undefined) payload.name = updates.name.trim();
    if (updates.slug !== undefined) payload.slug = updates.slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (updates.description !== undefined) payload.description = updates.description ? updates.description.trim() : null;
    if (updates.is_active !== undefined) payload.is_active = Boolean(updates.is_active);
    if (updates.display_order !== undefined) payload.display_order = Number(updates.display_order);

    const { data, error } = await supabase
      .from('categories')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, category: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE category safely
export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Category ID is required' }, { status: 400 });
    }

    // Check if any product is linked to this category
    const { count, error: countErr } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', id);

    if (countErr) {
      return NextResponse.json({ success: false, error: countErr.message }, { status: 500 });
    }

    if (count && count > 0) {
      return NextResponse.json({
        success: false,
        error: `Cannot delete category: ${count} product(s) are actively linked to it. Please reassign or delete the products first, or deactivate this category instead.`
      }, { status: 400 });
    }

    const { error: delErr } = await supabase.from('categories').delete().eq('id', id);
    if (delErr) {
      return NextResponse.json({ success: false, error: delErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Category deleted successfully' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
