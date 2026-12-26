import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getAuthenticatedUser } from '@/lib/auth-server';
import { recordAuditLog } from '@/lib/audit-logger';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const {
      action, // 'approve' | 'reject' | 'request_revision' | 'upload_revision'
      reason,
      comments,
      artwork_url,
      preview_url,
      print_zone = 'front_chest',
    } = body;

    // Cryptographic server-side identity verification
    const { user, profile } = await getAuthenticatedUser(request);
    const isVerifiedAdmin = profile?.role === 'admin' || profile?.role === 'super_admin';

    if (!id || !action) {
      return NextResponse.json({ success: false, error: 'Order ID and action are required' }, { status: 400 });
    }

    // 1. Strict Security Check: Only verified administrators can approve, reject, or request revisions
    if (action === 'approve' || action === 'reject' || action === 'request_revision') {
      if (!isVerifiedAdmin) {
        return NextResponse.json(
          {
            success: false,
            error: 'Forbidden: Insufficient privileges. Only verified PrintReve Studio administrators can approve or reject artwork.',
          },
          { status: 403 }
        );
      }
    }

    // 2. Fetch existing order
    const { data: order, error: fetchErr } = await supabase
      .from('orders')
      .select('*')
      .or(`id.eq.${id},order_number.eq.${id}`)
      .single();

    if (fetchErr || !order) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    if (action === 'upload_revision') {
      // If customer uploads revision, verify ownership
      if (!isVerifiedAdmin) {
        const orderEmail = order.customer_email?.toLowerCase().trim();
        const userEmail = user?.email?.toLowerCase().trim();
        if (!userEmail || userEmail !== orderEmail) {
          return NextResponse.json(
            { success: false, error: 'Forbidden: You can only upload artwork revisions for your own orders.' },
            { status: 403 }
          );
        }
      }
    }

    const shipping = { ...(order.shipping_address || {}) };
    const meta = { ...(shipping._order_meta || {}) };
    const history: any[] = [...(meta.artwork_history || [])];
    const timeline: any[] = [...(meta.timeline || [])];
    const nowIso = new Date().toISOString();

    if (action === 'approve' && (order.items || []).some((i: any) => i.customDetails || i.artwork_url) && meta.customer_proof?.status !== 'APPROVED') {
      return NextResponse.json({success:false, error:'Publish a proof and wait for customer approval before releasing custom work.'}, {status:409});
    }

    let newOrderStatus = order.order_status;
    let newArtworkStatus = meta.artwork_approval_status || 'AWAITING_REVIEW';

    // 3. Admin: Approve Artwork
    if (action === 'approve') {
      newArtworkStatus = 'APPROVED';

      // Update the latest revision or add approval stamp
      if (history.length > 0) {
        history[history.length - 1].status = 'APPROVED';
        history[history.length - 1].admin_feedback = comments || 'Approved for print production';
        history[history.length - 1].reviewed_at = nowIso;
      }

      // Workflow transition:
      // In Workflow A (approval_first), artwork approval makes order eligible for payment / quotation confirmation
      // In Workflow B (payment_first), artwork approval makes order eligible for production
      const isPaymentConfirmed = order.payment_status === 'fully_paid' || order.payment_status === 'advance_paid';
      if (isPaymentConfirmed) {
        newOrderStatus = 'READY_FOR_PRODUCTION';
      } else {
        newOrderStatus = 'ARTWORK_APPROVED';
      }

      timeline.push({
        status: newOrderStatus,
        title: 'Artwork Approved',
        description: comments ? `Approved by Studio: ${comments}` : 'Artwork verified and approved for garment printing.',
        timestamp: nowIso,
      });

      // Notification
      try {
        await supabase.from('customer_notifications').insert([
          {
            user_id: order.id,
            order_id: order.id,
            type: 'artwork',
            title: 'Artwork Approved!',
            message: `The artwork for order #${order.order_number} has been approved by our studio team.`,
            link_url: `/account/orders/${order.id}`,
          },
        ]);
      } catch (e) {}
    }

    // 4. Admin: Reject Artwork
    else if (action === 'reject') {
      if (!reason || reason.trim().length === 0) {
        return NextResponse.json({ success: false, error: 'A rejection reason is required.' }, { status: 400 });
      }

      newArtworkStatus = 'REJECTED';
      if (history.length > 0) {
        history[history.length - 1].status = 'REJECTED';
        history[history.length - 1].admin_feedback = reason.trim();
        history[history.length - 1].reviewed_at = nowIso;
      }

      newOrderStatus = 'ARTWORK_REVISION_REQUIRED';

      timeline.push({
        status: newOrderStatus,
        title: 'Artwork Rejected',
        description: `Studio Reason: ${reason.trim()}`,
        timestamp: nowIso,
      });

      try {
        await supabase.from('customer_notifications').insert([
          {
            user_id: order.id,
            order_id: order.id,
            type: 'artwork',
            title: 'Artwork Rejected',
            message: `Artwork for order #${order.order_number} was rejected: ${reason.trim()}`,
            link_url: `/account/orders/${order.id}`,
          },
        ]);
      } catch (e) {}
    }

    // 5. Admin: Request Modifications
    else if (action === 'request_revision') {
      if (!comments || comments.trim().length === 0) {
        return NextResponse.json(
          { success: false, error: 'Please provide detailed comments on what modifications are needed.' },
          { status: 400 }
        );
      }

      newArtworkStatus = 'REVISION_REQUIRED';
      if (history.length > 0) {
        history[history.length - 1].status = 'REVISION_REQUIRED';
        history[history.length - 1].admin_feedback = comments.trim();
        history[history.length - 1].reviewed_at = nowIso;
      }

      newOrderStatus = 'ARTWORK_REVISION_REQUIRED';

      timeline.push({
        status: newOrderStatus,
        title: 'Artwork Revision Requested',
        description: `Feedback: ${comments.trim()}`,
        timestamp: nowIso,
      });

      try {
        await supabase.from('customer_notifications').insert([
          {
            user_id: order.id,
            order_id: order.id,
            type: 'artwork',
            title: 'Artwork Modifications Requested',
            message: `Our print studio requested changes on order #${order.order_number}: ${comments.trim()}`,
            link_url: `/account/orders/${order.id}`,
          },
        ]);
      } catch (e) {}
    }

    // 6. Customer: Upload Revised Artwork Version
    else if (action === 'upload_revision') {
      if (!artwork_url) {
        return NextResponse.json({ success: false, error: 'Artwork URL is required for revision upload.' }, { status: 400 });
      }

      const nextVersion = history.length + 1;
      const revisionRecord = {
        version: nextVersion,
        artwork_url,
        preview_url: preview_url || artwork_url,
        print_zone,
        uploaded_at: nowIso,
        uploaded_by: user?.email || order.customer_email,
        customer_comments: comments || `Uploaded revision v${nextVersion}`,
        status: 'AWAITING_REVIEW',
      };

      history.push(revisionRecord);
      newArtworkStatus = 'AWAITING_REVIEW';
      newOrderStatus = 'PENDING_REVIEW';

      timeline.push({
        status: 'AWAITING_ARTWORK_REVIEW',
        title: `Artwork Revision (v${nextVersion}) Submitted`,
        description: comments ? `Customer notes: ${comments}` : `Version ${nextVersion} submitted for review.`,
        timestamp: nowIso,
      });

      try {
        await supabase.from('customer_notifications').insert([
          {
            user_id: order.id,
            order_id: order.id,
            type: 'artwork',
            title: `Revision v${nextVersion} Submitted`,
            message: `New artwork version received for order #${order.order_number}.`,
            link_url: `/account/orders/${order.id}`,
          },
        ]);
      } catch (e) {}
    } else {
      return NextResponse.json({ success: false, error: `Unsupported action: ${action}` }, { status: 400 });
    }

    // Save updates
    meta.artwork_approval_status = newArtworkStatus;
    meta.artwork_history = history;
    meta.timeline = timeline;
    shipping._order_meta = meta;

    const { data: updatedOrder, error: updateErr } = await supabase
      .from('orders')
      .update({
        order_status: newOrderStatus,
        shipping_address: shipping,
      })
      .eq('id', order.id)
      .select()
      .single();

    if (updateErr) {
      return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
    }

    if (action === 'approve' || action === 'reject' || action === 'request_revision') {
      recordAuditLog({
        actor_id: user?.id,
        actor_email: user?.email,
        action_type: action === 'approve' ? 'ARTWORK_APPROVAL' : action === 'reject' ? 'ARTWORK_REJECTION' : 'ARTWORK_REVISION_REQUEST',
        target_resource: 'orders/artwork',
        target_id: order.id,
        details: { action, comments, reason, orderNumber: order.order_number },
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      message: `Artwork action '${action}' processed successfully`,
      orderStatus: newOrderStatus,
      artworkStatus: newArtworkStatus,
      revisions: history,
      order: updatedOrder,
    });
  } catch (err: any) {
    console.error('[Printreve API Error] /api/orders/[id]/artwork POST:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
