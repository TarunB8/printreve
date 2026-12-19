import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { Product } from '@/types';
import {
  getSuggestedAlternatives,
  rankCategories,
  rankProducts,
} from '@/lib/search';

// Lightweight 60s server-side catalog cache for instant autocomplete
let cachedCatalog: { products: Product[]; fetchedAt: number } | null = null;
const CACHE_TTL_MS = 60_000;

async function getPublishedCatalog(): Promise<Product[]> {
  if (cachedCatalog && Date.now() - cachedCatalog.fetchedAt < CACHE_TTL_MS) {
    return cachedCatalog.products;
  }

  const { data, error } = await supabase
    .from('products')
    .select('*, images:product_images(*), bulk_price_tiers(*)')
    .order('created_at', { ascending: false });

  if (error) {
    // Fallback without joins if schema relations differ
    const { data: fallback, error: fbErr } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });
    if (fbErr) throw fbErr;
    const published = (fallback || []).filter(
      (p: any) => p.is_published === true || String(p.status || '').toLowerCase() === 'published'
    );
    cachedCatalog = { products: published as Product[], fetchedAt: Date.now() };
    return cachedCatalog.products;
  }

  const published = (data || []).filter(
    (p: any) => p.is_published === true || String(p.status || '').toLowerCase() === 'published'
  );
  cachedCatalog = { products: published as Product[], fetchedAt: Date.now() };
  return cachedCatalog.products;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawQuery = (searchParams.get('q') || '').slice(0, 100).trim();
    const limit = Math.min(24, Math.max(1, Number(searchParams.get('limit')) || 8));

    const catalog = await getPublishedCatalog();

    if (!rawQuery) {
      return NextResponse.json({
        success: true,
        query: '',
        categories: rankCategories('t-shirt', 4),
        products: [],
        popularTerms: ['Round Neck T-Shirts', 'V-Neck T-Shirts', 'Oversized', 'Polo T-Shirts', 'Pullover Hoodies'],
        suggestions: [],
      });
    }

    const categories = rankCategories(rawQuery, 5);
    const products = rankProducts(catalog, rawQuery, limit);
    const suggestions = products.length === 0 && categories.length === 0 ? getSuggestedAlternatives(rawQuery) : [];

    return NextResponse.json(
      {
        success: true,
        query: rawQuery,
        categories,
        products,
        suggestions,
        totalProducts: products.length,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Search failed' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const term = String(body.term || '').slice(0, 100).trim().toLowerCase();
    const resultCount = Math.max(0, Math.floor(Number(body.resultCount) || 0));
    const clickedSlug = body.clickedSlug ? String(body.clickedSlug).slice(0, 120) : null;
    const clickedCategory = body.clickedCategory ? String(body.clickedCategory).slice(0, 80) : null;

    if (!term && !clickedSlug && !clickedCategory) {
      return NextResponse.json({ success: true });
    }

    // Best-effort privacy-conscious aggregate logging (no PII)
    await supabase
      .from('search_analytics')
      .insert([
        {
          query_term: term || null,
          result_count: resultCount,
          clicked_slug: clickedSlug,
          clicked_category: clickedCategory,
        },
      ])
      .then(() => undefined, () => undefined);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true });
  }
}
