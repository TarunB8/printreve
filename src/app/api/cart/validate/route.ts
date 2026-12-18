import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { CartItem } from '@/types';
import { calculateApparelUnitPrice, PRINTING_CHARGES } from '@/lib/store';
import { calculateQuantityTierPricing, PLACEMENT_SURCHARGE } from '@/lib/pricing';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, items } = body;

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User must be authenticated to proceed.' }, { status: 401 });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, error: 'Cannot proceed with an empty shopping cart.' }, { status: 400 });
    }

    // 1. Fetch published catalogue products & bulk tiers to verify availability and pricing
    const { data: dbProducts } = await supabase
      .from('products')
      .select('id, name, slug, base_price, is_published, status, inventory_tracking_enabled');

    const productMap = new Map<string, any>();
    if (dbProducts) {
      dbProducts.forEach((p) => productMap.set(p.id, p));
    }

    const { data: dbTiers } = await supabase
      .from('bulk_price_tiers')
      .select('*')
      .eq('is_active', true);

    const tiersByProduct = new Map<string, any[]>();
    if (dbTiers) {
      dbTiers.forEach((t) => {
        const list = tiersByProduct.get(t.product_id) || [];
        list.push(t);
        tiersByProduct.set(t.product_id, list);
      });
    }

    // 2. Fetch variants
    const { data: dbVariants } = await supabase
      .from('product_variants')
      .select('id, product_id, color_name, size, price_adjustment, is_active, stock_quantity');

    const variantMap = new Map<string, any>();
    if (dbVariants) {
      dbVariants.forEach((v) => variantMap.set(v.id, v));
    }

    // 3. Fetch user wallet balance
    const { data: walletData } = await supabase
      .from('customer_wallets')
      .select('balance')
      .eq('user_id', userId)
      .maybeSingle();

    let walletBalance = 0;
    if (walletData) {
      walletBalance = Number(walletData.balance) || 0;
    } else {
      const { data: profile } = await supabase
        .from('profiles')
        .select('shipping_address')
        .eq('id', userId)
        .single();
      walletBalance = Number((profile?.shipping_address as any)?._wallet?.balance) || 0;
    }

    const validatedItems: CartItem[] = [];

    for (const item of items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));

      // Standard Item Validation
      if (item.type === 'standard' && item.productId) {
        const p = productMap.get(item.productId);
        if (!p || p.is_published === false || p.status === 'archived') {
          return NextResponse.json(
            { success: false, error: `Product "${item.name}" is no longer available in the catalogue.` },
            { status: 400 }
          );
        }

        let priceAdj = 0;
        if (item.variantId && variantMap.has(item.variantId)) {
          const v = variantMap.get(item.variantId);
          if (v.is_active === false) {
            return NextResponse.json(
              { success: false, error: `Variant "${item.selectedColor} / ${item.selectedSize}" is currently inactive.` },
              { status: 400 }
            );
          }
          priceAdj = Number(v.price_adjustment) || 0;
        }

        const verifiedPrice = Number(p.base_price) + priceAdj;
        validatedItems.push({
          ...item,
          name: p.name,
          price: verifiedPrice,
          quantity: qty,
        });
      }

      // Custom 3D Design Validation
      else if (item.type === 'custom_apparel' || item.type === 'custom_tshirt') {
        const cat = item.category || 'round-neck-t-shirts';
        const baseCategory = cat.includes('hoodie') ? 'hoodies' : cat.includes('polo') ? 'polo-t-shirts' : 'round-neck-t-shirts';
        const { pricePerPiece } = calculateApparelUnitPrice(baseCategory as any, qty);
        const printTech = (item.customDetails?.frontDesign?.printTechnique || 'dtf') as 'dtf' | 'screen' | 'embroidery';
        const printSurcharge = PRINTING_CHARGES.front[printTech] || 60;
        const verifiedPrice = pricePerPiece + printSurcharge;

        validatedItems.push({
          ...item,
          price: verifiedPrice,
          quantity: qty,
        });
      }

      // Bulk Batch or Multi-Size Product Validation
      else if (item.type === 'bulk_batch') {
        const totalUnits = item.bulkMatrixDetails?.totalUnits || qty;
        const p = item.productId ? productMap.get(item.productId) : null;

        if (p && (p.is_published === false || p.status === 'Archived' || p.status === 'archived')) {
          return NextResponse.json(
            { success: false, error: `Product "${item.name}" is no longer available.` },
            { status: 400 }
          );
        }

        let unitBase = 0;
        if (p) {
          const tiers = tiersByProduct.get(p.id) || [];
          const priced = calculateQuantityTierPricing(Number(p.base_price) || 0, tiers, totalUnits);
          unitBase = priced.unitPrice;
        } else {
          const cat = item.category || 'round-neck-t-shirts';
          const baseCategory = cat.includes('hoodie') ? 'hoodies' : cat.includes('polo') ? 'polo-t-shirts' : 'round-neck-t-shirts';
          unitBase = calculateApparelUnitPrice(baseCategory as any, totalUnits).pricePerPiece;
        }

        let printSurcharge = 0;
        if (item.customDetails) {
          if (item.customDetails.placementMode) {
            printSurcharge = PLACEMENT_SURCHARGE[item.customDetails.placementMode] || 0;
          } else {
            if (item.customDetails.frontDesign) {
              const tech = (item.customDetails.frontDesign.printTechnique || 'dtf') as 'dtf' | 'screen' | 'embroidery';
              printSurcharge += PRINTING_CHARGES.front[tech] || 60;
            }
            if (item.customDetails.backDesign) {
              const tech = (item.customDetails.backDesign.printTechnique || 'dtf') as 'dtf' | 'screen' | 'embroidery';
              printSurcharge += PRINTING_CHARGES.back[tech] || 60;
            }
          }
        }

        const verifiedPrice = Math.max(1, unitBase + printSurcharge);
        validatedItems.push({
          ...item,
          price: verifiedPrice,
          quantity: totalUnits,
        });
      }

      // Fallback
      else {
        validatedItems.push({
          ...item,
          quantity: qty,
          price: Math.max(0, Number(item.price) || 0),
        });
      }
    }

    const totalCount = validatedItems.reduce((acc, item) => acc + item.quantity, 0);
    const subtotal = validatedItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

    // Calculate volume discounts
    let discount = 0;
    if (totalCount >= 50) {
      discount = Math.round(subtotal * 0.20);
    } else if (totalCount >= 25) {
      discount = Math.round(subtotal * 0.15);
    } else if (totalCount >= 10) {
      discount = Math.round(subtotal * 0.10);
    }

    const totalAmount = Math.max(0, subtotal - discount);
    const walletApplicableAmount = Math.min(walletBalance, totalAmount);
    const remainingPayable = Math.max(0, totalAmount - walletApplicableAmount);

    const handoffSummary = {
      handoffToken: `ho_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      userId,
      validatedItems,
      totalCount,
      subtotal,
      discount,
      shippingFee: 0,
      totalAmount,
      walletBalance,
      walletApplicableAmount,
      remainingPayable,
      validatedAt: new Date().toISOString(),
      status: 'ready_for_checkout',
    };

    return NextResponse.json({
      success: true,
      validatedSummary: handoffSummary,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
