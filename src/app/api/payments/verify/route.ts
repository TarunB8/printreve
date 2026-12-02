import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabase } from '@/lib/supabase';
import { dispatchWhatsAppNotification } from '@/lib/whatsapp';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      order_id,
      wallet_amount_used = 0,
      payment_stage = 'full',
      userId,
    } = body;

    if (!order_id || !razorpay_payment_id) {
      return NextResponse.json({ success: false, error: 'Order ID and payment ID are required' }, { status: 400 });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;

    // 1. Verify HMAC SHA256 Signature if live credentials configured
    let verified = true;
    if (secret && razorpay_order_id && razorpay_signature) {
      const generated = crypto
        .createHmac('sha256', secret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      verified = generated === razorpay_signature;
      if (!verified) {
        return NextResponse.json({ success: false, error: 'Cryptographic signature verification failed.' }, { status: 400 });
      }
    }

    // 2. Fetch order to verify state and calculate payments
    const cleanOrderId = decodeURIComponent(String(order_id)).trim().replace(/^#/, '');
    let ordQuery = supabase.from('orders').select('*');
    if (UUID_RE.test(cleanOrderId)) {
      ordQuery = ordQuery.eq('id', cleanOrderId);
    } else {
      ordQuery = ordQuery.ilike('order_number', cleanOrderId);
    }
    const { data: order, error: ordErr } = await ordQuery.maybeSingle();

    if (ordErr || !order) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    const orderMeta = order.shipping_address?._order_meta || {};
    const totalOrderAmount = Number(order.total_amount) || 0;
    const advancePercentage = Number(orderMeta.advance_percentage) || 30;

    let targetDue = totalOrderAmount;
    if (payment_stage === 'advance') {
      targetDue = orderMeta.advance_amount || Math.round((totalOrderAmount * advancePercentage) / 100);
    } else if (payment_stage === 'balance') {
      const alreadyPaid = Number(orderMeta.amount_paid) || 0;
      targetDue = Math.max(0, totalOrderAmount - alreadyPaid);
    }

    const externalPaid = Math.max(0, targetDue - wallet_amount_used);
    const receiptNumber = `PR-RCP-${Date.now().toString().slice(-6)}`;
    const paymentRef = `PR-PAY-RZP-${razorpay_payment_id.slice(-8)}`;

    // 3. If partial wallet split was used, finalize wallet deduction atomically now
    if (wallet_amount_used > 0 && userId) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profile) {
        const shipping = { ...(profile.shipping_address || {}) };
        const walObj = shipping._wallet || { balance: 0, transactions: [] };
        const curBal = Number(walObj.balance) || 0;

        if (curBal >= wallet_amount_used) {
          const newBal = curBal - wallet_amount_used;
          walObj.balance = newBal;
          walObj.total_spent = (walObj.total_spent || 0) + wallet_amount_used;
          walObj.transactions = [
            {
              id: `tx_${Date.now()}`,
              wallet_id: `wal_${userId}`,
              user_id: userId,
              transaction_type: 'ORDER_PAYMENT',
              direction: 'debit',
              amount: wallet_amount_used,
              previous_balance: curBal,
              new_balance: newBal,
              description: `Split wallet payment for Order #${order.order_number}`,
              reference_id: order.id,
              status: 'completed',
              created_at: new Date().toISOString(),
            },
            ...(walObj.transactions || []),
          ];

          shipping._wallet = walObj;
          await supabase.from('profiles').update({ shipping_address: shipping }).eq('id', userId);
        }
      }
    }

    // 4. Update order payment records
    const newPaymentStatus = payment_stage === 'advance' ? 'advance_paid' : 'fully_paid';
    const orderShipping = { ...(order.shipping_address || {}) };
    const updatedMeta = { ...(orderShipping._order_meta || {}) };

    const paymentRecord = {
      payment_reference: paymentRef,
      receipt_number: receiptNumber,
      amount: targetDue,
      payment_method: wallet_amount_used > 0 ? 'split_wallet_online' : 'online_razorpay',
      payment_stage,
      wallet_amount_used,
      external_amount_paid: externalPaid,
      gateway_payment_id: razorpay_payment_id,
      gateway_order_id: razorpay_order_id,
      status: 'verified',
      paid_at: new Date().toISOString(),
    };

    updatedMeta.payment_transactions = [...(updatedMeta.payment_transactions || []), paymentRecord];
    updatedMeta.wallet_amount_used = (updatedMeta.wallet_amount_used || 0) + wallet_amount_used;
    updatedMeta.amount_paid = (updatedMeta.amount_paid || 0) + targetDue;
    updatedMeta.remaining_balance = Math.max(0, totalOrderAmount - updatedMeta.amount_paid);

    // Lifecycle transitions
    let nextOrderStatus = order.order_status;
    if (orderMeta.workflow_type === 'payment_first' && order.order_status === 'AWAITING_PAYMENT') {
      nextOrderStatus = 'PENDING_REVIEW'; // Unlocks studio artwork review
    } else if (orderMeta.workflow_type === 'approval_first' && newPaymentStatus === 'fully_paid') {
      nextOrderStatus = 'READY_FOR_PRODUCTION';
    }

    updatedMeta.timeline = [
      ...(updatedMeta.timeline || []),
      {
        status: 'PAYMENT_CONFIRMED',
        title: `Payment Verified (${payment_stage.toUpperCase()}) — ₹${targetDue.toLocaleString('en-IN')}`,
        description: `Receipt #${receiptNumber}. Gateway Ref: ${razorpay_payment_id}`,
        timestamp: new Date().toISOString(),
      },
    ];

    orderShipping._order_meta = updatedMeta;

    await supabase
      .from('orders')
      .update({
        payment_status: newPaymentStatus,
        order_status: nextOrderStatus,
        shipping_address: orderShipping,
      })
      .eq('id', order.id);

    // 5. Automated WhatsApp Notification
    dispatchWhatsAppNotification({
      orderId: order.id,
      orderNumber: order.order_number,
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      templateType: 'PAYMENT_RECEIPT',
      details: {
        amountPaid: targetDue,
        paymentMethod: wallet_amount_used > 0 ? `Online (₹${externalPaid}) + Wallet (₹${wallet_amount_used})` : 'Razorpay Online',
        remainingBalance: updatedMeta.remaining_balance,
      },
    });

    return NextResponse.json({
      success: true,
      verified: true,
      receiptNumber,
      paymentReference: paymentRef,
      transactionId: razorpay_payment_id,
      amountPaid: targetDue,
      remainingBalance: updatedMeta.remaining_balance,
      paymentStatus: newPaymentStatus,
      orderStatus: nextOrderStatus,
    });
  } catch (err: any) {
    console.error('[Printreve Payment Verification Error]:', err);
    return NextResponse.json({ success: false, error: err.message || 'Payment verification failed' }, { status: 500 });
  }
}
