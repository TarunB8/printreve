import { NextResponse } from 'next/server';
import { requireCustomerOrAdmin } from '@/lib/auth-server';
import { priceCatalogItems } from '@/lib/catalog-order';

export async function POST(request: Request) {
  try {
    const { userId, items } = await request.json();
    const auth = await requireCustomerOrAdmin(request, userId);
    if (!auth.authorized) return auth.response!;
    const priced = await priceCatalogItems(items);
    return NextResponse.json({ success: true, validatedSummary: {
      ...priced, userId, shippingFee: priced.subtotal >= 999 ? 0 : 99,
      totalAmount: priced.totalAmount + (priced.subtotal >= 999 ? 0 : 99),
      status: 'ready_for_checkout',
    }});
  } catch (e) {
    return NextResponse.json({ success:false, error:e instanceof Error ? e.message : 'Unable to validate cart.' }, {status:400});
  }
}
