import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { canTransitionStatus } from '@/lib/order-lifecycle';
import { getAuthenticatedUser } from '@/lib/auth-server';
import { recordAuditLog } from '@/lib/audit-logger';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;
    const id = decodeURIComponent(rawId || '').replace(/^#/, '').trim();
    const { searchParams } = new URL(request.url);

    // Cryptographic server-side user verification
    const { user, profile } = await getAuthenticatedUser(request);
    const isVerifiedAdmin = profile?.role === 'admin' || profile?.role === 'super_admin';

    if (!id) {
      return NextResponse.json({ success: false, error: 'Order ID is required' }, { status: 400 });
    }

    const baseQuery = supabase.from('orders').select('*');
    const { data: order, error } = await (UUID_RE.test(id)
      ? baseQuery.eq('id', id)
      : baseQuery.ilike('order_number', id)
    ).single();

    if (error || !order) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    // Security Check: Customer can only view their own order
    if (!isVerifiedAdmin) {
      const orderCustomerEmail = order.customer_email?.toLowerCase().trim();
      const userEmail = user?.email?.toLowerCase().trim();

      const isOwner = userEmail && userEmail === orderCustomerEmail;
      if (!isOwner) {
        return NextResponse.json({ success: false, error: 'Unauthorized to view this order' }, { status: 403 });
      }
    }

    // Extract metadata
    const shipping = order.shipping_address || {};
    const meta = {...(shipping._order_meta || {})};
    if (!isVerifiedAdmin) { delete meta.admin_notes; delete meta.proof_token_hash; }
    shipping._order_meta = meta;

    // For customers, strip out internal admin notes (ONLY verified admin can view admin notes)
    let filteredAdminNotes = meta.admin_notes || [];
    if (!isVerifiedAdmin) {
      filteredAdminNotes = undefined; // Never expose admin notes to customer
    }

    const sanitizedOrder = {
      ...order,
      order_type: meta.order_type || 'REGULAR',
      workflow_type: meta.workflow_type || 'approval_first',
      advance_percentage: meta.advance_percentage || 30,
      advance_amount: meta.advance_amount,
      cod_remaining_amount: meta.cod_remaining_amount,
      artwork_approval_status: meta.artwork_approval_status || 'AWAITING_REVIEW',
      artwork_history: meta.artwork_history || [],
      timeline: meta.timeline || [],
      admin_notes: filteredAdminNotes,
    };

    return NextResponse.json({ success: true, order: sanitizedOrder });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;
    const id = decodeURIComponent(rawId || '').replace(/^#/, '').trim();
    const body = await request.json();
    const {
      status,
      payment_status,
      admin_note,
      cancellation_reason,
    } = body;

    // Cryptographic server-side user verification
    const { user, profile } = await getAuthenticatedUser(request);
    const isVerifiedAdmin = profile?.role === 'admin' || profile?.role === 'super_admin';

    // Fetch existing order safely whether UUID or order_number
    const patchQuery = supabase.from('orders').select('*');
    const { data: existingOrder, error: fetchErr } = await (UUID_RE.test(id)
      ? patchQuery.eq('id', id)
      : patchQuery.ilike('order_number', id)
    ).single();

    if (fetchErr || !existingOrder) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    // If caller is NOT an admin:
    // They must be the order owner AND they can only request order cancellation.
    if (!isVerifiedAdmin) {
      const orderCustomerEmail = existingOrder.customer_email?.toLowerCase().trim();
      const userEmail = user?.email?.toLowerCase().trim();

      if (!userEmail || userEmail !== orderCustomerEmail) {
        return NextResponse.json({ success: false, error: 'Unauthorized: Access restricted to verified order owner or administrator.' }, { status: 403 });
      }

      if (payment_status || admin_note || (status && status !== 'CANCELLED')) {
        return NextResponse.json({ success: false, error: 'Forbidden: Customers cannot alter payment status, administrative notes, or advance production workflows.' }, { status: 403 });
      }
    }

    const shipping = { ...(existingOrder.shipping_address || {}) };
    const meta = { ...(shipping._order_meta || {}) };
    if (status && ['READY_FOR_PRODUCTION','IN_PRODUCTION','approved_for_printing','processing'].includes(status) &&
        (existingOrder.items || []).some((item: any) => item.customDetails || item.artwork_url) &&
        meta.customer_proof?.status !== 'APPROVED') {
      return NextResponse.json({success:false, error:'Customer approval of the latest proof is required before production.'}, {status:409});
    }
    const timeline = [...(meta.timeline || [])];
    const adminNotes = [...(meta.admin_notes || [])];

    const updates: any = {};

    // 1. Order Status Transition Validation
    if (status && status !== existingOrder.order_status) {
      // Validate transition
      const isValid = canTransitionStatus(existingOrder.order_status, status);
      if (!isValid) {
        return NextResponse.json(
          {
            success: false,
            error: `Invalid status transition from "${existingOrder.order_status}" to "${status}".`,
          },
          { status: 400 }
        );
      }

      updates.order_status = status;
      timeline.push({
        status,
        title: `Status Changed to ${status.replace(/_/g, ' ')}`,
        description: `Transitioned by ${isVerifiedAdmin ? (profile?.full_name || 'Admin') : 'Customer'}. ${body.status_reason || ''}`,
        timestamp: new Date().toISOString(),
      });

      // Audit log
      recordAuditLog({
        actor_id: user?.id,
        actor_email: user?.email,
        action_type: 'ORDER_STATUS_UPDATE',
        target_resource: 'orders',
        target_id: existingOrder.id,
        details: { previous_status: existingOrder.order_status, new_status: status },
      }).catch(() => {});

      // Best-effort notification to customer
      try {
        await supabase.from('customer_notifications').insert([
          {
            user_id: existingOrder.id, // Or customer uuid if available
            order_id: existingOrder.id,
            type: 'order',
            title: `Order Status Updated: ${status.replace(/_/g, ' ')}`,
            message: `Your order #${existingOrder.order_number} is now ${status.replace(/_/g, ' ')}.`,
            link_url: `/account/orders/${existingOrder.id}`,
          },
        ]);
      } catch (e) {
        // Non-blocking
      }
    }

    // 2. Payment Status Update
    if (payment_status) {
      updates.payment_status = payment_status;
      timeline.push({
        status: `PAYMENT_${payment_status.toUpperCase()}`,
        title: `Payment ${payment_status.replace(/_/g, ' ')}`,
        description: `Payment state updated to ${payment_status}.`,
        timestamp: new Date().toISOString(),
      });
    }

    // 3. Admin Private Note
    if (admin_note && typeof admin_note === 'string' && admin_note.trim().length > 0) {
      adminNotes.push({
        id: `note-${Date.now()}`,
        author: body.admin_name || 'Admin Specialist',
        note: admin_note.trim(),
        created_at: new Date().toISOString(),
      });
    }

    // 4. Cancellation by customer or admin
    if (status === 'CANCELLED' && cancellation_reason) {
      meta.cancellation_reason = cancellation_reason;
    }

    // Save metadata back
    meta.timeline = timeline;
    meta.admin_notes = adminNotes;
    shipping._order_meta = meta;
    updates.shipping_address = shipping;

    // Update in Supabase
    const { data: updatedOrder, error: updateErr } = await supabase
      .from('orders')
      .update(updates)
      .eq('id', existingOrder.id)
      .select()
      .single();

    if (updateErr) {
      return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Order updated successfully',
      order: updatedOrder,
    });
  } catch (err: any) {
    console.error('[Printreve API Error] /api/orders/[id] PATCH:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
