import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth-server';

export interface GoogleReviewsConfig {
  enabled: boolean;
  profile_confirmed: boolean;
  business_name: string;
  place_id: string;
  heading: string;
  supporting_text: string;
  max_reviews: number;
}

export interface NormalizedGoogleReview {
  authorName: string;
  authorUri: string | null;
  authorPhotoUri: string | null;
  rating: number;
  text: string;
  relativeTime: string;
  publishTime: string | null;
}

const DEFAULT_PLACE_ID = 'ChIJQ3YOKOjlNToRGJH0Sgf0-KE';

const DEFAULT_CONFIG: GoogleReviewsConfig = {
  enabled: true,
  profile_confirmed: false,
  business_name: 'Colorflu',
  place_id: DEFAULT_PLACE_ID,
  heading: 'Trusted by Our Customers',
  supporting_text: 'Real experiences from customers of our associated printing business, Colorflu.',
  max_reviews: 5,
};

// Short-lived in-memory cache (15 minutes) to avoid redundant Places API calls without permanently storing review content
const reviewCache = new Map<string, { payload: any; fetchedAt: number }>();
const CACHE_TTL_MS = 15 * 60 * 1000;

function buildMapsUrl(businessName: string, placeId: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(businessName)}&query_place_id=${encodeURIComponent(placeId)}`;
}

async function loadConfig(): Promise<GoogleReviewsConfig> {
  try {
    const { data } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'google_reviews_config')
      .maybeSingle();

    const val = (data?.value || {}) as Partial<GoogleReviewsConfig>;
    return {
      enabled: val.enabled !== undefined ? Boolean(val.enabled) : DEFAULT_CONFIG.enabled,
      profile_confirmed: Boolean(val.profile_confirmed),
      business_name: val.business_name?.trim() || DEFAULT_CONFIG.business_name,
      place_id: val.place_id?.trim() || process.env.GOOGLE_PLACE_ID || DEFAULT_PLACE_ID,
      heading: val.heading?.trim() || DEFAULT_CONFIG.heading,
      supporting_text: val.supporting_text?.trim() || DEFAULT_CONFIG.supporting_text,
      max_reviews: Math.min(5, Math.max(1, Number(val.max_reviews) || 5)),
    };
  } catch {
    return {
      ...DEFAULT_CONFIG,
      place_id: process.env.GOOGLE_PLACE_ID || DEFAULT_PLACE_ID,
    };
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const adminCheck = searchParams.get('admin') === '1';

  const config = await loadConfig();
  const googleMapsUrl = buildMapsUrl(config.business_name, config.place_id);
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;

  let isAdmin = false;
  if (adminCheck) {
    const auth = await requireAdmin(request);
    isAdmin = auth.authorized;
  }

  if (!config.enabled && !isAdmin) {
    return NextResponse.json({
      success: true,
      available: false,
      disabled: true,
      googleMapsUrl,
      config,
    });
  }

  if (!apiKey) {
    return NextResponse.json({
      success: true,
      available: false,
      reason: 'missing_api_key',
      googleMapsUrl,
      config,
      ...(isAdmin ? { hasApiKey: false } : {}),
    });
  }

  const cached = reviewCache.get(config.place_id);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    const slicedReviews = (cached.payload.reviews as NormalizedGoogleReview[]).slice(0, config.max_reviews);
    return NextResponse.json({
      ...cached.payload,
      reviews: slicedReviews,
      config,
      ...(isAdmin ? { hasApiKey: true } : {}),
    });
  }

  try {
    const endpoint = `https://places.googleapis.com/v1/places/${encodeURIComponent(config.place_id)}`;
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'displayName,rating,userRatingCount,reviews,googleMapsUri',
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      return NextResponse.json({
        success: true,
        available: false,
        reason: `places_api_${res.status}`,
        googleMapsUrl,
        config,
        ...(isAdmin ? { hasApiKey: true } : {}),
      });
    }

    const place = await res.json();
    const rawReviews = Array.isArray(place.reviews) ? place.reviews : [];

    const normalizedReviews: NormalizedGoogleReview[] = rawReviews.map((r: any) => ({
      authorName: r?.authorAttribution?.displayName || 'Google Reviewer',
      authorUri: r?.authorAttribution?.uri || null,
      authorPhotoUri: r?.authorAttribution?.photoUri || null,
      rating: Number(r?.rating) || 0,
      text: r?.originalText?.text || r?.text?.text || '',
      relativeTime: r?.relativePublishTimeDescription || '',
      publishTime: r?.publishTime || null,
    }));

    const payload = {
      success: true,
      available: true,
      businessName: place?.displayName?.text || config.business_name,
      rating: typeof place?.rating === 'number' ? place.rating : null,
      userRatingCount: typeof place?.userRatingCount === 'number' ? place.userRatingCount : null,
      googleMapsUrl: place?.googleMapsUri || googleMapsUrl,
      reviews: normalizedReviews,
    };

    reviewCache.set(config.place_id, { payload, fetchedAt: Date.now() });

    return NextResponse.json(
      {
        ...payload,
        reviews: normalizedReviews.slice(0, config.max_reviews),
        config,
        ...(isAdmin ? { hasApiKey: true } : {}),
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    );
  } catch {
    return NextResponse.json({
      success: true,
      available: false,
      reason: 'places_api_timeout_or_network',
      googleMapsUrl,
      config,
      ...(isAdmin ? { hasApiKey: true } : {}),
    });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();
    const current = await loadConfig();

    const nextConfig: GoogleReviewsConfig = {
      enabled: body.enabled !== undefined ? Boolean(body.enabled) : current.enabled,
      profile_confirmed:
        body.profile_confirmed !== undefined ? Boolean(body.profile_confirmed) : current.profile_confirmed,
      business_name:
        typeof body.business_name === 'string' && body.business_name.trim()
          ? body.business_name.trim().slice(0, 100)
          : current.business_name,
      place_id:
        typeof body.place_id === 'string' && body.place_id.trim()
          ? body.place_id.trim().slice(0, 120)
          : current.place_id,
      heading:
        typeof body.heading === 'string' && body.heading.trim()
          ? body.heading.trim().slice(0, 120)
          : current.heading,
      supporting_text:
        typeof body.supporting_text === 'string' && body.supporting_text.trim()
          ? body.supporting_text.trim().slice(0, 260)
          : current.supporting_text,
      max_reviews:
        body.max_reviews !== undefined
          ? Math.min(5, Math.max(1, Math.round(Number(body.max_reviews) || 5)))
          : current.max_reviews,
    };

    const { error } = await supabase
      .from('site_settings')
      .upsert([
        {
          key: 'google_reviews_config',
          value: nextConfig,
          updated_at: new Date().toISOString(),
        },
      ]);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    reviewCache.delete(nextConfig.place_id);

    return NextResponse.json({ success: true, config: nextConfig });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to update Google Reviews settings' },
      { status: 500 }
    );
  }
}
