import { NextResponse } from 'next/server';
import { calculateApparelUnitPrice, PRINTING_CHARGES, ONLINE_PAYMENT_DISCOUNT } from '@/lib/store';
import { ApparelCategory } from '@/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { category, quantity, frontCustomization, backCustomization, paymentMethod } = body;

    const apparelCat = (category as ApparelCategory) || 'round-neck-t-shirts';
    const totalQty = Math.max(1, parseInt(quantity) || 1);

    const { pricePerPiece, slab } = calculateApparelUnitPrice(apparelCat, totalQty);
    const garmentSubtotal = pricePerPiece * totalQty;

    // Printing fees
    let frontCharge = 0;
    if (frontCustomization?.hasPrint) {
      const tech = (frontCustomization.printTechnique as 'dtf' | 'screen' | 'embroidery') || 'dtf';
      frontCharge = (PRINTING_CHARGES.front[tech] || 100) * totalQty;
    }

    let backCharge = 0;
    if (backCustomization?.hasPrint) {
      const tech = (backCustomization.printTechnique as 'dtf' | 'screen' | 'embroidery') || 'dtf';
      backCharge = (PRINTING_CHARGES.back[tech] || 100) * totalQty;
    }

    const customizationTotal = frontCharge + backCharge;
    const grossTotal = garmentSubtotal + customizationTotal;

    // Online payment discount
    const isOnline = paymentMethod === 'complete_online';
    const onlineDiscount = isOnline ? ONLINE_PAYMENT_DISCOUNT : 0;
    const finalTotal = Math.max(0, grossTotal - onlineDiscount);

    // Partial COD calculations
    const advanceAmount = isOnline ? 0 : Math.round(finalTotal * 0.3);
    const codRemaining = isOnline ? 0 : finalTotal - advanceAmount;

    return NextResponse.json({
      success: true,
      pricing: {
        category: apparelCat,
        totalQuantity: totalQty,
        unitPrice: pricePerPiece,
        slabApplied: slab,
        garmentSubtotal,
        frontCharge,
        backCharge,
        customizationTotal,
        grossTotal,
        onlineDiscount,
        finalTotal,
        advanceAmount,
        codRemaining,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
