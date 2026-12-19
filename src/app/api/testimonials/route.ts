import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth-server';

export interface TestimonialRecord {
  id: string;
  customer_name: string | null;
  customer_type: string | null;
  review_title: string;
  review_text: string;
  original_feedback_reference?: string | null;
  source_business: string;
  rating: number;
  review_date: string | null;
  is_featured: boolean;
  is_published: boolean;
  approval_status: 'Draft' | 'Approved' | 'Rejected' | string;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

const ALLOWED_TYPES = new Set([
  'College Event Customer',
  'Corporate Customer',
  'Bulk Order Customer',
  'Individual Customer',
  'Custom Printing Customer',
]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeAll = searchParams.get('all') === '1';

    if (includeAll) {
      const auth = await requireAdmin(request);
      if (!auth.authorized) return auth.response!;
    }

    const { data, error } = await supabase
      .from('testimonials')
      .select('*')
      .order('is_featured', { ascending: false })
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({
        success: true,
        testimonials: [],
        aggregateRating: null,
        totalCount: 0,
      });
    }

    const allRows = (data || []) as TestimonialRecord[];
    if (includeAll) {
      return NextResponse.json({
        success: true,
        testimonials: allRows,
      });
    }

    const approved = allRows
      .filter((t) => t.is_published && t.approval_status === 'Approved')
      .map(({ original_feedback_reference: _ref, ...pub }) => pub);

    const totalCount = approved.length;
    const aggregateRating =
      totalCount > 0
        ? Number(
            (approved.reduce((sum, t) => sum + Number(t.rating || 0), 0) / totalCount).toFixed(1)
          )
        : null;

    return NextResponse.json(
      {
        success: true,
        testimonials: approved,
        aggregateRating,
        totalCount,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        },
      }
    );
  } catch {
    return NextResponse.json({
      success: true,
      testimonials: [],
      aggregateRating: null,
      totalCount: 0,
    });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();
    const reviewTitle = String(body.review_title || '').trim().slice(0, 120);
    const reviewText = String(body.review_text || '').trim().slice(0, 600);
    const rating = Number(body.rating);

    if (!reviewTitle || !reviewText) {
      return NextResponse.json(
        { success: false, error: 'Review title and review text are required.' },
        { status: 400 }
      );
    }
    if (Number.isNaN(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { success: false, error: 'Rating must be between 1.0 and 5.0.' },
        { status: 400 }
      );
    }

    const approvalStatus = ['Draft', 'Approved', 'Rejected'].includes(body.approval_status)
      ? body.approval_status
      : 'Draft';

    const payload = {
      customer_name: body.customer_name ? String(body.customer_name).trim().slice(0, 80) : null,
      customer_type: ALLOWED_TYPES.has(body.customer_type) ? body.customer_type : null,
      review_title: reviewTitle,
      review_text: reviewText,
      original_feedback_reference: body.original_feedback_reference
        ? String(body.original_feedback_reference).trim().slice(0, 300)
        : null,
      source_business: body.source_business ? String(body.source_business).trim().slice(0, 80) : 'Colorflu',
      rating: Number(rating.toFixed(1)),
      review_date: body.review_date ? String(body.review_date).trim().slice(0, 40) : null,
      is_featured: Boolean(body.is_featured),
      is_published: approvalStatus === 'Approved' ? Boolean(body.is_published) : false,
      approval_status: approvalStatus,
      display_order: Math.max(0, Math.round(Number(body.display_order) || 100)),
    };

    const { data, error } = await supabase.from('testimonials').insert([payload]).select().single();
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, testimonial: data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to create testimonial' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ success: false, error: 'Testimonial ID is required.' }, { status: 400 });
    }

    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (body.customer_name !== undefined) {
      updates.customer_name = body.customer_name ? String(body.customer_name).trim().slice(0, 80) : null;
    }
    if (body.customer_type !== undefined) {
      updates.customer_type = ALLOWED_TYPES.has(body.customer_type) ? body.customer_type : null;
    }
    if (body.review_title !== undefined) {
      const t = String(body.review_title || '').trim().slice(0, 120);
      if (!t) return NextResponse.json({ success: false, error: 'Title cannot be empty.' }, { status: 400 });
      updates.review_title = t;
    }
    if (body.review_text !== undefined) {
      const txt = String(body.review_text || '').trim().slice(0, 600);
      if (!txt) return NextResponse.json({ success: false, error: 'Text cannot be empty.' }, { status: 400 });
      updates.review_text = txt;
    }
    if (body.original_feedback_reference !== undefined) {
      updates.original_feedback_reference = body.original_feedback_reference
        ? String(body.original_feedback_reference).trim().slice(0, 300)
        : null;
    }
    if (body.source_business !== undefined) {
      updates.source_business = body.source_business ? String(body.source_business).trim().slice(0, 80) : 'Colorflu';
    }
    if (body.rating !== undefined) {
      const r = Number(body.rating);
      if (Number.isNaN(r) || r < 1 || r > 5) {
        return NextResponse.json({ success: false, error: 'Rating must be between 1.0 and 5.0.' }, { status: 400 });
      }
      updates.rating = Number(r.toFixed(1));
    }
    if (body.review_date !== undefined) {
      updates.review_date = body.review_date ? String(body.review_date).trim().slice(0, 40) : null;
    }
    if (body.is_featured !== undefined) updates.is_featured = Boolean(body.is_featured);
    if (body.approval_status !== undefined && ['Draft', 'Approved', 'Rejected'].includes(body.approval_status)) {
      updates.approval_status = body.approval_status;
      if (body.approval_status !== 'Approved') updates.is_published = false;
    }
    if (body.is_published !== undefined) updates.is_published = Boolean(body.is_published);
    if (body.display_order !== undefined) {
      updates.display_order = Math.max(0, Math.round(Number(body.display_order) || 100));
    }

    const { data, error } = await supabase
      .from('testimonials')
      .update(updates)
      .eq('id', body.id)
      .select()
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, testimonial: data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to update testimonial' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, error: 'ID is required.' }, { status: 400 });

    const { error } = await supabase.from('testimonials').delete().eq('id', id);
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to delete testimonial' },
      { status: 500 }
    );
  }
}
