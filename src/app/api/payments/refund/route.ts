import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth-server';
import { recordAuditLog } from '@/lib/audit-logger';

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) return auth.response!;

    const body = await request.json();
    const {
      orderId,
      amount,
      refundType = 'wallet', // 'wallet' | 'gateway_reversal'
      reason,
      actor = 'Administrator',
    } = body;

    const refundAmount = Number(amount);
    if (!orderId || !refundAmount || refundAmount <= 0 || !reason) {
      return NextResponse.json(
        { success: false, error: 'Order ID, positive refund amount, and a clear reason are required.' },
        { status: 400 }
      );
    }

    const { data: order, error: ordErr } = await supabase
      .from('orders')
      .select('*')
      .or(`id.eq.${orderId},order_number.eq.${orderId}`)
      .single();

    if (ordErr || !order) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    const shipping = { ...(order.shipping_address || {}) };
    const meta = { ...(shipping._order_meta || {}) };
    const totalPaid = Number(meta.amount_paid) || (order.payment_status === 'fully_paid' ? Number(order.total_amount) : 0);
    const alreadyRefunded = Number(meta.total_refunded) || 0;
    const maxRefundable = Math.max(0, totalPaid - alreadyRefunded);

    if (refundAmount > maxRefundable) {
      return NextResponse.json(
        {
          success: false,
          error: `Refund amount (₹${refundAmount}) exceeds maximum eligible refundable amount (₹${maxRefundable}).`,
        },
        { status: 400 }
      );
    }

    const refundRef = `PR-REF-${Date.now().toString().slice(-6)}`;
    const nowIso = new Date().toISOString();

    // 1. Process Wallet Refund (Credit Customer Wallet)
    if (refundType === 'wallet') {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', order.customer_email.toLowerCase().trim())
        .limit(1);

      if (profiles && profiles.length > 0) {
        const profile = profiles[0];
        const profShipping = { ...(profile.shipping_address || {}) };
        const walObj = profShipping._wallet || { balance: 0, transactions: [] };
        const curBal = Number(walObj.balance) || 0;
        const newBal = curBal + refundAmount;

        walObj.balance = newBal;
        walObj.total_credited = (walObj.total_credited || 0) + refundAmount;
        walObj.transactions = [
          {
            id: `tx_ref_${Date.now()}`,
            wallet_id: `wal_${profile.id}`,
            user_id: profile.id,
            transaction_type: 'ORDER_REFUND',
            direction: 'credit',
            amount: refundAmount,
            previous_balance: curBal,
            new_balance: newBal,
            description: `Refund for Order #${order.order_number}: ${reason}`,
            reference_id: order.id,
            status: 'completed',
            created_at: nowIso,
          },
          ...(walObj.transactions || []),
        ];

        profShipping._wallet = walObj;
        await supabase.from('profiles').update({ shipping_address: profShipping }).eq('id', profile.id);
      }
    }

    // 2. Process Gateway Reversal (if Razorpay credentials configured)
    let gatewayRefundId: string | null = null;
    if (refundType === 'gateway_reversal') {
      const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      const paymentTx = (meta.payment_transactions || []).find((t: any) => t.gateway_payment_id);

      if (keyId && keySecret && paymentTx?.gateway_payment_id) {
        try {
          const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
          const rzpRes = await fetch(`https://api.razorpay.com/v1/payments/${paymentTx.gateway_payment_id}/refund`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Basic ${auth}`,
            },
            body: JSON.stringify({
              amount: Math.round(refundAmount * 100),
              notes: { reason, order_id: order.id },
            }),
          });
          const rzpData = await rzpRes.json();
          if (rzpRes.ok) gatewayRefundId = rzpData.id;
        } catch (e) {}
      }
    }

    // 3. Update Order Records
    const newTotalRefunded = alreadyRefunded + refundAmount;
    meta.total_refunded = newTotalRefunded;

    const newPaymentStatus = newTotalRefunded >= totalPaid ? 'refunded' : 'partially_refunded';

    const refundRecord = {
      refund_reference: refundRef,
      amount: refundAmount,
      refund_type: refundType,
      reason,
      actor,
      gateway_refund_id: gatewayRefundId,
      status: 'processed',
      created_at: nowIso,
    };

    meta.refunds = [...(meta.refunds || []), refundRecord];
    meta.timeline = [
      ...(meta.timeline || []),
      {
        status: `REFUND_${refundType.toUpperCase()}`,
        title: `Refund Processed (${refundType === 'wallet' ? 'Wallet Credit' : 'Payment Gateway'}) — ₹${refundAmount.toLocaleString('en-IN')}`,
        description: `Ref: ${refundRef}. Reason: ${reason}`,
        timestamp: nowIso,
      },
    ];

    shipping._order_meta = meta;

    const { error: updateErr } = await supabase
      .from('orders')
      .update({
        payment_status: newPaymentStatus,
        shipping_address: shipping,
      })
      .eq('id', order.id);

    if (updateErr) {
      return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
    }

    recordAuditLog({
      actor_id: auth.user?.id,
      actor_email: auth.user?.email,
      action_type: 'REFUND_EXECUTED',
      target_resource: 'orders/refunds',
      target_id: order.id,
      details: { refundReference: refundRef, refundAmount, refundType, reason, orderNumber: order.order_number },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      refundReference: refundRef,
      refundAmount,
      refundType,
      newPaymentStatus,
      totalRefunded: newTotalRefunded,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
