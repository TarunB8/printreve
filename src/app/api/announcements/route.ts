import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth-server';

export interface AnnouncementRecord {
  id: string;
  message: string;
  link_url: string | null;
  cta_label?: string | null;
  discount_percent?: number | null;
  campaign_code?: string | null;
  announcement_type: string;
  display_order: number;
  priority: number;
  is_active: boolean;
  starts_at: string | null;
  expires_at: string | null;
  created_at?: string;
  updated_at?: string;
}

const DEFAULT_FALLBACK: AnnouncementRecord[] = [
  {
    id: 'fallback-default',
    message: 'Custom T-Shirts & Hoodies for Teams, Events & Brands.',
    link_url: '/shop',
    cta_label: 'Explore',
    announcement_type: 'General',
    display_order: 1,
    priority: 1,
    is_active: true,
    starts_at: null,
    expires_at: null,
  },
];

const ALLOWED_TYPES = new Set([
  'General',
  'Promotion',
  'Bulk Order',
  'Quotation',
  'Product Launch',
  'Seasonal Campaign',
]);

function sanitizeDestinationUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed.slice(0, 300);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 300);
    }
  } catch {
    return null;
  }
  return null;
}

function isWithinSchedule(row: AnnouncementRecord, nowMs: number): boolean {
  if (!row.is_active) return false;
  if (row.starts_at) {
    const startMs = new Date(row.starts_at).getTime();
    if (!Number.isNaN(startMs) && startMs > nowMs) return false;
  }
  if (row.expires_at) {
    const expMs = new Date(row.expires_at).getTime();
    if (!Number.isNaN(expMs) && expMs <= nowMs) return false;
  }
  return true;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeAll = searchParams.get('all') === '1';

    if (includeAll) {
      const auth = await requireAdmin(request);
      if (!auth.authorized) return auth.response!;
    }

    const [{ data: rows, error }, { data: cfgRow }] = await Promise.all([
      supabase
        .from('announcements')
        .select('*')
        .order('priority', { ascending: false })
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'announcement_config')
        .maybeSingle(),
    ]);

    const rotationSeconds = Math.min(
      30,
      Math.max(3, Number((cfgRow?.value as any)?.rotation_seconds) || 5)
    );

    if (error) {
      return NextResponse.json({
        success: true,
        announcements: DEFAULT_FALLBACK,
        rotationSeconds,
        fallback: true,
      });
    }

    const allRows = (rows || []) as AnnouncementRecord[];
    if (includeAll) {
      return NextResponse.json({
        success: true,
        announcements: allRows,
        rotationSeconds,
      });
    }

    const nowMs = Date.now();
    const active = allRows.filter((r) => isWithinSchedule(r, nowMs));

    return NextResponse.json(
      {
        success: true,
        announcements: active.length > 0 ? active : DEFAULT_FALLBACK,
        rotationSeconds,
        fallback: active.length === 0,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
        },
      }
    );
  } catch {
    return NextResponse.json({
      success: true,
      announcements: DEFAULT_FALLBACK,
      rotationSeconds: 5,
      fallback: true,
    });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();

    // Optional rotation-only config update
    if (body.rotation_seconds !== undefined && !body.message) {
      const sec = Math.min(30, Math.max(3, Math.round(Number(body.rotation_seconds) || 5)));
      const { error } = await supabase
        .from('site_settings')
        .upsert([{ key: 'announcement_config', value: { rotation_seconds: sec }, updated_at: new Date().toISOString() }]);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, rotationSeconds: sec });
    }

    const message = String(body.message || '').trim().slice(0, 220);
    if (!message) {
      return NextResponse.json({ success: false, error: 'Announcement message is required.' }, { status: 400 });
    }

    const rawLink = typeof body.link_url === 'string' ? body.link_url.trim() : '';
    const linkUrl = rawLink ? sanitizeDestinationUrl(rawLink) : null;
    if (rawLink && !linkUrl) {
      return NextResponse.json(
        { success: false, error: 'Destination URL must be a relative path (e.g. /bulk-orders) or https:// URL.' },
        { status: 400 }
      );
    }

    const type = ALLOWED_TYPES.has(body.announcement_type) ? body.announcement_type : 'General';

    const payload = {
      message,
      link_url: linkUrl,
      cta_label: body.cta_label ? String(body.cta_label).trim().slice(0, 40) : null,
      discount_percent:
        body.discount_percent !== undefined && body.discount_percent !== '' && body.discount_percent !== null
          ? Math.min(90, Math.max(0, Number(body.discount_percent) || 0))
          : null,
      campaign_code: body.campaign_code ? String(body.campaign_code).trim().slice(0, 60) : null,
      announcement_type: type,
      display_order: Math.max(0, Math.round(Number(body.display_order) || 100)),
      priority: Math.round(Number(body.priority) || 0),
      is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
      starts_at: body.starts_at ? new Date(body.starts_at).toISOString() : null,
      expires_at: body.expires_at ? new Date(body.expires_at).toISOString() : null,
    };

    const { data, error } = await supabase.from('announcements').insert([payload]).select().single();
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, announcement: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Failed to create announcement' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ success: false, error: 'Announcement ID is required.' }, { status: 400 });
    }

    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (body.message !== undefined) {
      const msg = String(body.message || '').trim().slice(0, 220);
      if (!msg) return NextResponse.json({ success: false, error: 'Message cannot be empty.' }, { status: 400 });
      updates.message = msg;
    }
    if (body.link_url !== undefined) {
      const rawLink = typeof body.link_url === 'string' ? body.link_url.trim() : '';
      const linkUrl = rawLink ? sanitizeDestinationUrl(rawLink) : null;
      if (rawLink && !linkUrl) {
        return NextResponse.json({ success: false, error: 'Invalid destination URL.' }, { status: 400 });
      }
      updates.link_url = linkUrl;
    }
    if (body.announcement_type !== undefined) {
      updates.announcement_type = ALLOWED_TYPES.has(body.announcement_type) ? body.announcement_type : 'General';
    }
    if (body.cta_label !== undefined) {
      updates.cta_label = body.cta_label ? String(body.cta_label).trim().slice(0, 40) : null;
    }
    if (body.discount_percent !== undefined) {
      updates.discount_percent =
        body.discount_percent !== '' && body.discount_percent !== null
          ? Math.min(90, Math.max(0, Number(body.discount_percent) || 0))
          : null;
    }
    if (body.campaign_code !== undefined) {
      updates.campaign_code = body.campaign_code ? String(body.campaign_code).trim().slice(0, 60) : null;
    }
    if (body.display_order !== undefined) updates.display_order = Math.max(0, Math.round(Number(body.display_order) || 100));
    if (body.priority !== undefined) updates.priority = Math.round(Number(body.priority) || 0);
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);
    if (body.starts_at !== undefined) updates.starts_at = body.starts_at ? new Date(body.starts_at).toISOString() : null;
    if (body.expires_at !== undefined) updates.expires_at = body.expires_at ? new Date(body.expires_at).toISOString() : null;

    const { data, error } = await supabase
      .from('announcements')
      .update(updates)
      .eq('id', body.id)
      .select()
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, announcement: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Failed to update announcement' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, error: 'ID is required.' }, { status: 400 });

    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Failed to delete announcement' }, { status: 500 });
  }
}
