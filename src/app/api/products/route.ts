import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth-server';
import { recordAuditLog } from '@/lib/audit-logger';
import { isSupportedApparelProduct } from '@/lib/catalogScope';

// GET products with optional filtering and variant counts
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const categoryId = searchParams.get('categoryId');
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const includeDetails = searchParams.get('includeDetails') === 'true';
    const includeUnsupported = searchParams.get('includeUnsupported') === 'true';

    let query = supabase.from('products').select(
      includeDetails
        ? '*, category_rel:categories(*), variants:product_variants(*), images:product_images(*), bulk_price_tiers(*)'
        : '*, category_rel:categories(*), variants:product_variants(id)'
    );

    if (categoryId && categoryId !== 'all') {
      query = query.eq('category_id', categoryId);
    } else if (category && category !== 'all' && category !== 't-shirts') {
      query = query.eq('category', category);
    }

    if (status && status !== 'all') {
      if (status.toLowerCase() === 'published') {
        query = query.or('status.ilike.published,status.is.null').neq('is_published', false);
      } else {
        query = query.eq('status', status);
      }
    }

    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      query = query.or(`name.ilike.${q},style.ilike.${q},fabric.ilike.${q},slug.ilike.${q}`);
    }

    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    let products = data || [];
    if (!includeUnsupported) {
      products = products.filter((p: any) => isSupportedApparelProduct(p));
    }
    if (category === 't-shirts') {
      products = products.filter(
        (p: any) =>
          p.category === 't-shirts' ||
          p.category === 'round-neck-t-shirts' ||
          p.category === 'polo-t-shirts' ||
          p.category_rel?.slug === 't-shirts'
      );
    }

    return NextResponse.json({ success: true, products });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST create product with validation
export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();

    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ success: false, error: 'Product name is required' }, { status: 400 });
    }
    if (body.base_price === undefined && body.price === undefined) {
      return NextResponse.json({ success: false, error: 'Base price is required' }, { status: 400 });
    }

    const price = Number(body.base_price ?? body.price);
    if (isNaN(price) || price <= 0) {
      return NextResponse.json({ success: false, error: 'Base price must be a positive number' }, { status: 400 });
    }

    const cleanName = body.name.trim();
    const rawSlug = body.slug ? body.slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const slug = `${rawSlug}-${Math.floor(1000 + Math.random() * 9000)}`;

    const payload = {
      name: cleanName,
      slug,
      category_id: body.category_id || null,
      category: body.category || 't-shirts',
      style: body.style?.trim() || 'Regular Fit',
      fabric: body.fabric?.trim() || '100% Cotton',
      gsm: body.gsm ? Number(body.gsm) : null,
      base_price: price,
      price: price,
      original_price: body.original_price ? Number(body.original_price) : null,
      description: body.description?.trim() || '',
      status: body.status || 'Draft',
      inventory_tracking_enabled: Boolean(body.inventory_tracking_enabled),
      badge: (body.quality_level || body.badge)?.trim() || null,
      in_stock: body.in_stock !== undefined ? Boolean(body.in_stock) : true,
      features: Array.isArray(body.features) ? body.features : ['Premium fabric', 'Fade resistant'],
      colors: Array.isArray(body.colors) && body.colors.length > 0 ? body.colors : [
        { name: 'Standard Black', hex: '#171717', image: body.image || 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=900&auto=format&fit=crop&q=85', isDark: true },
        { name: 'Clean White', hex: '#FFFFFF', image: body.image || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&auto=format&fit=crop&q=85', isDark: false }
      ],
      sizes: Array.isArray(body.sizes) && body.sizes.length > 0 ? body.sizes : ['S', 'M', 'L', 'XL', '2XL'],
    };

    const { data: created, error } = await supabase.from('products').insert([payload]).select().single();
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // If an initial image is provided, register it in product_images
    if (body.image) {
      await supabase.from('product_images').insert([{
        product_id: created.id,
        storage_path: body.image,
        image_source: 'Professionally Created',
        view_type: 'Front',
        approval_status: 'Approved',
        is_primary: true,
        display_order: 1,
        alt_text: `${created.name} front view`
      }]);
    }

    recordAuditLog({
      actor_id: auth.user?.id,
      actor_email: auth.user?.email,
      action_type: 'PRODUCT_CREATE',
      target_resource: 'products',
      target_id: created.id,
      details: { name: created.name, price: created.base_price, category: created.category },
    }).catch(() => {});

    return NextResponse.json({ success: true, product: created });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
