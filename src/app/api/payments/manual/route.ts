import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { dispatchWhatsAppNotification } from '@/lib/whatsapp';
import { requireAdmin, getAuthenticatedUser } from '@/lib/auth-server';
import { recordAuditLog } from '@/lib/audit-logger';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('orderId');
    const status = searchParams.get('status');

    let query = supabase.from('orders').select('*');
    if (orderId) {
      const cleanId = decodeURIComponent(orderId).trim().replace(/^#/, '');
      query = UUID_RE.test(cleanId) ? query.eq('id', cleanId) : query.ilike('order_number', cleanId);
    }

    const { data: orders, error } = await query;
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // Extract manual submissions from order metadata
    const submissions: any[] = [];
    (orders || []).forEach((ord) => {
      const meta = ord.shipping_address?._order_meta || {};
      const subs = meta.manual_payment_submissions || [];
      subs.forEach((s: any) => {
        if (!status || status === 'all' || s.status === status) {
          submissions.push({
            ...s,
            order_id: ord.id,
            order_number: ord.order_number,
            customer_name: ord.customer_name,
            customer_email: ord.customer_email,
            customer_phone: ord.customer_phone,
            total_order_amount: ord.total_amount,
          });
        }
      });
    });

    return NextResponse.json({ success: true, submissions });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      orderId,
      transaction_reference,
      payment_method = 'upi_transfer',
      amount_transferred,
      payment_date,
      proof_url,
      customer_notes,
    } = body;

    if (!orderId || !transaction_reference || !amount_transferred) {
      return NextResponse.json(
        { success: false, error: 'Order ID, transaction reference, and amount transferred are required.' },
        { status: 400 }
      );
    }

    const cleanId = decodeURIComponent(String(orderId)).trim().replace(/^#/, '');
    let ordQuery = supabase.from('orders').select('*');
    ordQuery = UUID_RE.test(cleanId) ? ordQuery.eq('id', cleanId) : ordQuery.ilike('order_number', cleanId);
    const { data: order, error: ordErr } = await ordQuery.maybeSingle();

    if (ordErr || !order) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    const shipping = { ...(order.shipping_address || {}) };
    const meta = { ...(shipping._order_meta || {}) };
    const submissions = [...(meta.manual_payment_submissions || [])];
    const timeline = [...(meta.timeline || [])];

    const submissionId = `man_${Date.now()}`;
    const newSubmission = {
      id: submissionId,
      transaction_reference: transaction_reference.trim(),
      payment_method,
      amount: Number(amount_transferred),
      payment_date: payment_date || new Date().toISOString().split('T')[0],
      proof_url: proof_url || null,
      customer_notes: customer_notes || '',
      status: 'pending_verification',
      submitted_at: new Date().toISOString(),
    };

    submissions.push(newSubmission);
    timeline.push({
      status: 'PAYMENT_PENDING',
      title: `Manual ${payment_method === 'upi_transfer' ? 'UPI' : 'Bank'} Payment Submitted`,
      description: `Ref: ${transaction_reference} (₹${Number(amount_transferred).toLocaleString('en-IN')}). Awaiting admin audit.`,
      timestamp: new Date().toISOString(),
    });

    meta.manual_payment_submissions = submissions;
    meta.timeline = timeline;
    shipping._order_meta = meta;

    const { error: updateErr } = await supabase
      .from('orders')
      .update({
        payment_status: 'pending',
        shipping_address: shipping,
      })
      .eq('id', order.id);

    if (updateErr) {
      return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Payment submission received. Our finance desk will verify and approve your payment.',
      submissionId,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();
    const {
      orderId,
      submissionId,
      action, // 'verify' | 'reject'
      admin_notes,
      rejection_reason,
      verified_by = 'Administrator',
    } = body;

    if (!orderId || !submissionId || !action) {
      return NextResponse.json({ success: false, error: 'Order ID, submission ID, and action are required' }, { status: 400 });
    }

    const cleanId = decodeURIComponent(String(orderId)).trim().replace(/^#/, '');
    let ordQuery = supabase.from('orders').select('*');
    ordQuery = UUID_RE.test(cleanId) ? ordQuery.eq('id', cleanId) : ordQuery.ilike('order_number', cleanId);
    const { data: order, error: ordErr } = await ordQuery.maybeSingle();

    if (ordErr || !order) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    const shipping = { ...(order.shipping_address || {}) };
    const meta = { ...(shipping._order_meta || {}) };
    const submissions = [...(meta.manual_payment_submissions || [])];
    const timeline = [...(meta.timeline || [])];

    const targetSub = submissions.find((s) => s.id === submissionId);
    if (!targetSub) {
      return NextResponse.json({ success: false, error: 'Submission not found on order' }, { status: 404 });
    }

    const nowIso = new Date().toISOString();
    let newPaymentStatus = order.payment_status;
    let nextOrderStatus = order.order_status;

    if (action === 'verify') {
      const receiptNumber = `PR-RCP-MAN-${Date.now().toString().slice(-6)}`;
      const paymentRef = `PR-PAY-MAN-${targetSub.transaction_reference.slice(-6)}`;

      targetSub.status = 'verified';
      targetSub.verified_at = nowIso;
      targetSub.verified_by = verified_by;
      targetSub.receipt_number = receiptNumber;

      const totalOrderAmount = Number(order.total_amount) || 0;
      const amountVerified = Number(targetSub.amount) || 0;
      const totalAmountPaid = (Number(meta.amount_paid) || 0) + amountVerified;

      meta.amount_paid = totalAmountPaid;
      meta.remaining_balance = Math.max(0, totalOrderAmount - totalAmountPaid);

      newPaymentStatus = totalAmountPaid >= totalOrderAmount ? 'fully_paid' : 'advance_paid';

      // Record verified payment transaction
      meta.payment_transactions = [
        ...(meta.payment_transactions || []),
        {
          payment_reference: paymentRef,
          receipt_number: receiptNumber,
          amount: amountVerified,
          payment_method: targetSub.payment_method,
          status: 'verified',
          paid_at: nowIso,
          transaction_reference: targetSub.transaction_reference,
        },
      ];

      // Lifecycle updates
      if (meta.workflow_type === 'payment_first' && order.order_status === 'AWAITING_PAYMENT') {
        nextOrderStatus = 'PENDING_REVIEW';
      } else if (meta.workflow_type === 'approval_first' && newPaymentStatus === 'fully_paid') {
        nextOrderStatus = 'READY_FOR_PRODUCTION';
      }

      timeline.push({
        status: 'PAYMENT_CONFIRMED',
        title: `Manual Payment Verified by ${verified_by} (₹${amountVerified.toLocaleString('en-IN')})`,
        description: `Receipt #${receiptNumber}. Ref: ${targetSub.transaction_reference}`,
        timestamp: nowIso,
      });

      // Dispatch WhatsApp receipt
      dispatchWhatsAppNotification({
        orderId: order.id,
        orderNumber: order.order_number,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        templateType: 'PAYMENT_RECEIPT',
        details: {
          amountPaid: amountVerified,
          paymentMethod: targetSub.payment_method === 'upi_transfer' ? 'Manual UPI' : 'Bank NEFT/IMPS',
          remainingBalance: meta.remaining_balance,
        },
      });
    } else if (action === 'reject') {
      if (!rejection_reason) {
        return NextResponse.json({ success: false, error: 'Rejection reason is required.' }, { status: 400 });
      }

      targetSub.status = 'rejected';
      targetSub.rejection_reason = rejection_reason;
      targetSub.reviewed_at = nowIso;
      targetSub.admin_notes = admin_notes || '';

      timeline.push({
        status: 'PAYMENT_FAILED',
        title: `Manual Payment Rejected`,
        description: `Reason: ${rejection_reason}`,
        timestamp: nowIso,
      });
    }

    meta.manual_payment_submissions = submissions;
    meta.timeline = timeline;
    shipping._order_meta = meta;

    const { error: updateErr } = await supabase
      .from('orders')
      .update({
        payment_status: newPaymentStatus,
        order_status: nextOrderStatus,
        shipping_address: shipping,
      })
      .eq('id', order.id);

    if (updateErr) {
      return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
    }

    recordAuditLog({
      actor_id: auth.user?.id,
      actor_email: auth.user?.email,
      action_type: action === 'verify' ? 'MANUAL_PAYMENT_VERIFIED' : 'MANUAL_PAYMENT_REJECTED',
      target_resource: 'orders/manual_payments',
      target_id: order.id,
      details: { submissionId, action, rejection_reason, orderNumber: order.order_number },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      message: `Manual payment ${action === 'verify' ? 'verified' : 'rejected'} successfully`,
      paymentStatus: newPaymentStatus,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
