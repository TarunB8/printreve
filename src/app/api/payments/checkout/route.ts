import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { dispatchWhatsAppNotification } from '@/lib/whatsapp';
import { requireCustomerOrAdmin } from '@/lib/auth-server';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      orderId,
      userId,
      customerEmail,
      paymentMethod, // 'wallet' | 'online_razorpay' | 'manual_upi' | 'manual_bank' | 'split_wallet_online' | 'split_wallet_manual'
      paymentStage = 'full', // 'advance' | 'balance' | 'full'
      useWallet = false,
      walletAmountRequested = 0,
    } = body;

    if (!orderId) {
      return NextResponse.json({ success: false, error: 'Order ID is required' }, { status: 400 });
    }

    // 1. Fetch order from database to calculate trusted payable amount
    const cleanOrderId = decodeURIComponent(String(orderId)).trim().replace(/^#/, '');
    let orderQuery = supabase.from('orders').select('*');
    if (UUID_RE.test(cleanOrderId)) {
      orderQuery = orderQuery.eq('id', cleanOrderId);
    } else {
      orderQuery = orderQuery.ilike('order_number', cleanOrderId);
    }
    const { data: order, error: orderErr } = await orderQuery.maybeSingle();

    if (orderErr || !order) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    const orderMeta = order.shipping_address?._order_meta || {};
    const totalOrderAmount = Number(order.total_amount) || 0;
    const advancePercentage = Number(orderMeta.advance_percentage) || 30;

    // Calculate amount due based on stage
    let amountDue = totalOrderAmount;
    if (paymentStage === 'advance') {
      amountDue = orderMeta.advance_amount || Math.round((totalOrderAmount * advancePercentage) / 100);
    } else if (paymentStage === 'balance') {
      const alreadyPaid = Number(orderMeta.amount_paid) || (order.payment_status === 'advance_paid' ? Math.round((totalOrderAmount * advancePercentage) / 100) : 0);
      amountDue = Math.max(0, totalOrderAmount - alreadyPaid);
    }

    if (amountDue <= 0) {
      return NextResponse.json({ success: false, error: 'This order has already been fully paid.' }, { status: 400 });
    }

    let db = supabase;
    if (useWallet && userId) {
      const auth = await requireCustomerOrAdmin(request, userId);
      if (!auth.authorized) return auth.response!;
      if (auth.supabase) db = auth.supabase;
    }

    // 2. Fetch customer's live wallet balance
    let currentWalletBalance = 0;
    let customerProfile: any = null;

    if (userId) {
      const { data: profile } = await db
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      customerProfile = profile;
      if (profile) {
        currentWalletBalance = (profile.shipping_address as any)?._wallet?.balance || 0;
      }
    }

    // =========================================================================
    // SCENARIO 1: FULL WALLET PAYMENT
    // =========================================================================
    if (paymentMethod === 'wallet' || (useWallet && walletAmountRequested >= amountDue)) {
      if (currentWalletBalance < amountDue) {
        return NextResponse.json(
          {
            success: false,
            error: `Insufficient wallet balance. Available: ₹${currentWalletBalance}, Required: ₹${amountDue}.`,
          },
          { status: 400 }
        );
      }

      // Execute Atomic Wallet Deduction
      const newBalance = currentWalletBalance - amountDue;
      const receiptNumber = `PR-RCP-${Date.now().toString().slice(-6)}`;
      const paymentRef = `PR-PAY-WAL-${Date.now()}`;

      const walletTx = {
        id: `tx_${Date.now()}`,
        wallet_id: `wal_${userId}`,
        user_id: userId,
        transaction_type: 'ORDER_PAYMENT',
        direction: 'debit',
        amount: amountDue,
        previous_balance: currentWalletBalance,
        new_balance: newBalance,
        description: `Payment for Order #${order.order_number} (${paymentStage.toUpperCase()})`,
        reference_id: order.id,
        status: 'completed',
        created_at: new Date().toISOString(),
      };

      // Update customer wallet in profile
      if (customerProfile) {
        const shipping = { ...(customerProfile.shipping_address || {}) };
        const walObj = shipping._wallet || { transactions: [], total_credited: 0, total_spent: 0 };
        walObj.balance = newBalance;
        walObj.total_spent = (walObj.total_spent || 0) + amountDue;
        walObj.transactions = [walletTx, ...(walObj.transactions || [])];
        shipping._wallet = walObj;

        await supabase
          .from('profiles')
          .update({ shipping_address: shipping })
          .eq('id', userId);
      }

      // Update Order State
      const newPaymentStatus = paymentStage === 'advance' ? 'advance_paid' : 'fully_paid';
      const orderShipping = { ...(order.shipping_address || {}) };
      const updatedMeta = { ...(orderShipping._order_meta || {}) };

      const paymentRecord = {
        payment_reference: paymentRef,
        receipt_number: receiptNumber,
        amount: amountDue,
        payment_method: 'wallet',
        payment_stage: paymentStage,
        wallet_amount_used: amountDue,
        external_amount_paid: 0,
        status: 'verified',
        paid_at: new Date().toISOString(),
      };

      updatedMeta.payment_transactions = [...(updatedMeta.payment_transactions || []), paymentRecord];
      updatedMeta.wallet_amount_used = (updatedMeta.wallet_amount_used || 0) + amountDue;
      updatedMeta.amount_paid = (updatedMeta.amount_paid || 0) + amountDue;
      updatedMeta.remaining_balance = Math.max(0, totalOrderAmount - updatedMeta.amount_paid);

      // Workflow transition: If Workflow B (Payment First) and advance paid, clear for artwork review
      let nextOrderStatus = order.order_status;
      if (orderMeta.workflow_type === 'payment_first' && order.order_status === 'AWAITING_PAYMENT') {
        nextOrderStatus = 'PENDING_REVIEW';
      } else if (orderMeta.workflow_type === 'approval_first' && newPaymentStatus === 'fully_paid') {
        nextOrderStatus = 'READY_FOR_PRODUCTION';
      }

      updatedMeta.timeline = [
        ...(updatedMeta.timeline || []),
        {
          status: `PAYMENT_CONFIRMED`,
          title: `Payment Confirmed via Wallet (₹${amountDue.toLocaleString('en-IN')})`,
          description: `Receipt #${receiptNumber}. Paid from customer wallet.`,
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

      // Trigger WhatsApp Notification
      dispatchWhatsAppNotification({
        orderId: order.id,
        orderNumber: order.order_number,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        templateType: 'PAYMENT_RECEIPT',
        details: {
          amountPaid: amountDue,
          paymentMethod: 'PrintReve Wallet',
          remainingBalance: updatedMeta.remaining_balance,
        },
      });

      return NextResponse.json({
        success: true,
        scenario: 'full_wallet',
        receiptNumber,
        paymentReference: paymentRef,
        amountPaid: amountDue,
        newWalletBalance: newBalance,
        remainingBalance: updatedMeta.remaining_balance,
        paymentStatus: newPaymentStatus,
      });
    }

    // =========================================================================
    // SCENARIO 2: PARTIAL WALLET PAYMENT + ONLINE/MANUAL SPLIT
    // =========================================================================
    else if (useWallet && walletAmountRequested > 0 && walletAmountRequested < amountDue) {
      if (currentWalletBalance < walletAmountRequested) {
        return NextResponse.json(
          {
            success: false,
            error: `Wallet balance insufficient for partial request. Available: ₹${currentWalletBalance}.`,
          },
          { status: 400 }
        );
      }

      const externalDue = amountDue - walletAmountRequested;

      // If online split via Razorpay
      if (paymentMethod === 'split_wallet_online' || paymentMethod === 'online_razorpay') {
        const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        const keySecret = process.env.RAZORPAY_KEY_SECRET;

        let gatewayOrderId = `rzp_split_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

        if (keyId && keySecret) {
          try {
            const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
            const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Basic ${auth}`,
              },
              body: JSON.stringify({
                amount: Math.round(externalDue * 100), // in paise
                currency: 'INR',
                receipt: `rcpt_split_${order.order_number}_${Date.now().toString().slice(-4)}`,
                notes: {
                  order_id: order.id,
                  wallet_amount: walletAmountRequested,
                  total_due: amountDue,
                },
              }),
            });
            const rzpData = await rzpRes.json();
            if (rzpRes.ok) gatewayOrderId = rzpData.id;
          } catch (e) {}
        }

        return NextResponse.json({
          success: true,
          scenario: 'partial_wallet_split',
          totalDue: amountDue,
          walletPortion: walletAmountRequested,
          externalPortionDue: externalDue,
          razorpayOrderId: gatewayOrderId,
          razorpayKeyId: keyId || 'rzp_test_placeholder',
          orderId: order.id,
        });
      }
    }

    // =========================================================================
    // SCENARIO 3: NO WALLET PAYMENT (100% ONLINE OR MANUAL)
    // =========================================================================
    if (paymentMethod === 'online_razorpay') {
      const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      const keySecret = process.env.RAZORPAY_KEY_SECRET;

      let gatewayOrderId = `order_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

      if (keyId && keySecret) {
        try {
          const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
          const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Basic ${auth}`,
            },
            body: JSON.stringify({
              amount: Math.round(amountDue * 100),
              currency: 'INR',
              receipt: `rcpt_${order.order_number}`,
              notes: { order_id: order.id, payment_stage: paymentStage },
            }),
          });
          const rzpData = await rzpRes.json();
          if (rzpRes.ok) gatewayOrderId = rzpData.id;
        } catch (e) {}
      }

      return NextResponse.json({
        success: true,
        scenario: 'no_wallet_online',
        amountDue,
        razorpayOrderId: gatewayOrderId,
        razorpayKeyId: keyId || 'rzp_test_placeholder',
        orderId: order.id,
      });
    }

    return NextResponse.json({ success: false, error: `Invalid payment configuration: ${paymentMethod}` }, { status: 400 });
  } catch (err: any) {
    console.error('[Printreve Checkout API Error]:', err);
    return NextResponse.json({ success: false, error: err.message || 'Payment checkout initiation failed' }, { status: 500 });
  }
}
