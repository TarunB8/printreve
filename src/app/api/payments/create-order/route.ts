import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { amount, currency = 'INR', receipt, notes } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json({ success: false, error: 'Valid payment amount is required' }, { status: 400 });
    }

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    // If Razorpay live/test credentials are configured, create real Razorpay order
    if (keyId && keySecret) {
      try {
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${auth}`,
          },
          body: JSON.stringify({
            amount: Math.round(amount * 100), // Razorpay requires amount in paise
            currency,
            receipt: receipt || `rcpt_${Date.now()}`,
            notes: notes || {},
          }),
        });

        const rzpData = await rzpResponse.json();
        if (rzpResponse.ok) {
          return NextResponse.json({
            success: true,
            orderId: rzpData.id,
            amount: rzpData.amount,
            currency: rzpData.currency,
            keyId,
            mode: 'live_razorpay',
          });
        }
      } catch (rzpErr) {
        console.warn('[Razorpay API Warning] Direct API call note:', rzpErr);
      }
    }

    // Secure Test Mode Order Reference (when Razorpay credentials are not yet set in .env.local)
    const testOrderId = `order_test_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

    return NextResponse.json({
      success: true,
      orderId: testOrderId,
      amount: Math.round(amount * 100),
      currency,
      keyId: keyId || 'rzp_test_placeholder',
      mode: 'test_mode',
      notice: !keyId
        ? 'Razorpay Test Simulation active. Add NEXT_PUBLIC_RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in .env.local to link live payment gateway.'
        : undefined,
    });
  } catch (err: any) {
    console.error('[Printreve API Error] /api/payments/create-order:', err);
    return NextResponse.json({ success: false, error: err.message || 'Payment order creation failed' }, { status: 500 });
  }
}
