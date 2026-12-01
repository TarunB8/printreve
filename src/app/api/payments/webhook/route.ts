import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabase } from '@/lib/supabase';
import { dispatchWhatsAppNotification } from '@/lib/whatsapp';

// Set to avoid duplicate webhook execution within 2 minutes
const processedEvents = new Set<string>();

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature');
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;

    // Verify signature if secret configured
    if (secret && signature) {
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(rawBody)
        .digest('hex');

      if (expectedSignature !== signature) {
        return NextResponse.json({ success: false, error: 'Invalid webhook signature' }, { status: 400 });
      }
    }

    const payload = JSON.parse(rawBody);
    const eventId = payload.event_id || payload.payload?.payment?.entity?.id || `evt_${Date.now()}`;

    // Idempotency check: Ignore duplicate deliveries
    if (processedEvents.has(eventId)) {
      return NextResponse.json({ success: true, message: 'Event already processed' });
    }
    processedEvents.add(eventId);

    // Housekeeping
    if (processedEvents.size > 500) {
      processedEvents.clear();
    }

    const event = payload.event;
    if (event === 'payment.captured' || event === 'order.paid') {
      const paymentEntity = payload.payload?.payment?.entity;
      const orderId = paymentEntity?.notes?.order_id;
      const amountPaid = paymentEntity?.amount ? paymentEntity.amount / 100 : 0;

      if (orderId) {
        const { data: order } = await supabase
          .from('orders')
          .select('*')
          .or(`id.eq.${orderId},order_number.eq.${orderId}`)
          .single();

        if (order && order.payment_status !== 'fully_paid') {
          const shipping = { ...(order.shipping_address || {}) };
          const meta = { ...(shipping._order_meta || {}) };

          meta.amount_paid = (meta.amount_paid || 0) + amountPaid;
          meta.remaining_balance = Math.max(0, Number(order.total_amount) - meta.amount_paid);

          const newPaymentStatus = meta.amount_paid >= Number(order.total_amount) ? 'fully_paid' : 'advance_paid';

          await supabase
            .from('orders')
            .update({
              payment_status: newPaymentStatus,
              shipping_address: shipping,
            })
            .eq('id', order.id);

          dispatchWhatsAppNotification({
            orderId: order.id,
            orderNumber: order.order_number,
            customerName: order.customer_name,
            customerPhone: order.customer_phone,
            templateType: 'PAYMENT_RECEIPT',
            details: {
              amountPaid,
              paymentMethod: 'Razorpay Online Gateway',
              remainingBalance: meta.remaining_balance,
            },
          });
        }
      }
    }

    return NextResponse.json({ success: true, message: 'Webhook processed' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
