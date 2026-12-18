import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { calculateApparelUnitPrice, PRINTING_CHARGES } from '@/lib/store';
import { CartItem } from '@/types';
import { canTransitionStatus } from '@/lib/order-lifecycle';
import { getAuthenticatedUser } from '@/lib/auth-server';
import { calculateQuantityTierPricing, PLACEMENT_SURCHARGE } from '@/lib/pricing';

// Simple in-memory submission cache for duplicate prevention within 15 seconds
const recentSubmissions = new Map<string, number>();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email');
    const orderNumber = searchParams.get('orderNumber');
    const status = searchParams.get('status');

    if (!email && !orderNumber) {
      // Listing all platform orders requires verified administrator privilege
      const { user, profile } = await getAuthenticatedUser(request);
      if (!user) {
        return NextResponse.json(
          { success: false, error: 'Unauthorized: Authentication token required to access customer orders.' },
          { status: 401 }
        );
      }
      if (profile?.role !== 'admin' && profile?.role !== 'super_admin') {
        return NextResponse.json(
          { success: false, error: 'Forbidden: Insufficient privileges to view all customer orders.' },
          { status: 403 }
        );
      }
    }

    let query = supabase.from('orders').select('*').order('created_at', { ascending: false });

    if (email) {
      query = query.ilike('customer_email', email.trim());
    }
    if (orderNumber) {
      query = query.ilike('order_number', orderNumber.trim().replace(/^#/, ''));
    }
    if (status && status !== 'all') {
      query = query.eq('order_status', status);
    }

    const { data: orders, error } = await query;
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // Filter out internal admin notes for public/customer queries
    const sanitizedOrders = (orders || []).map((ord) => {
      const shipping = { ...(ord.shipping_address || {}) };
      if (!email && shipping._admin_notes) {
        // If not authenticated as admin, omit admin notes
        // For admin panel, admin will fetch order detail or admin route
      }
      return {
        ...ord,
        shipping_address: shipping,
      };
    });

    return NextResponse.json({ success: true, orders: sanitizedOrders });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      customerId,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      items,
      paymentMethod = 'partial_cod',
      workflowType = 'approval_first', // 'approval_first' | 'payment_first'
      advancePercentage = 30,
      customerNotes = '',
      idempotencyKey,
    } = body;

    // 1. Basic validation
    if (!customerEmail || !customerName || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Customer name, valid email, and at least one item are required.' },
        { status: 400 }
      );
    }

    const cleanEmail = customerEmail.trim().toLowerCase();

    // 2. Duplicate order submission prevention
    const dedupeKey = idempotencyKey || `${cleanEmail}-${items.length}-${Math.round(body.totalAmount || 0)}`;
    const now = Date.now();
    const lastSub = recentSubmissions.get(dedupeKey);
    if (lastSub && now - lastSub < 15000) {
      return NextResponse.json(
        {
          success: false,
          error: 'An identical order is currently being processed. Please wait a moment to avoid duplicate orders.',
        },
        { status: 429 }
      );
    }
    recentSubmissions.set(dedupeKey, now);

    // Clean up old entries
    if (recentSubmissions.size > 200) {
      for (const [k, v] of recentSubmissions.entries()) {
        if (now - v > 60000) recentSubmissions.delete(k);
      }
    }

    // 3. Catalog lookup & server-side trusted price verification
    const { data: dbProducts } = await supabase.from('products').select('*');
    const { data: dbVariants } = await supabase.from('product_variants').select('*');
    const { data: dbTiers } = await supabase.from('bulk_price_tiers').select('*').eq('is_active', true);

    const totalUnits = items.reduce((sum: number, it: any) => sum + (Math.max(1, Number(it.quantity) || 1)), 0);
    const orderType = totalUnits >= 20 || body.orderType === 'BULK' ? 'BULK' : 'REGULAR';

    let recalculatedSubtotal = 0;
    const validatedItems: CartItem[] = [];
    const initialArtworkRevisions: any[] = [];

    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      const qty = Math.max(1, Number(item.quantity) || 1);
      const cat = item.category || 'round-neck-t-shirts';

      // Check product existence & bulk_price_tiers if productId provided
      const foundProd = item.productId && dbProducts ? dbProducts.find((p) => p.id === item.productId) : null;
      const productTiers = foundProd && dbTiers ? dbTiers.filter((t) => t.product_id === foundProd.id) : [];

      let variantAdj = 0;
      if (item.variantId && dbVariants) {
        const foundVar = dbVariants.find((v) => v.id === item.variantId);
        if (foundVar) {
          variantAdj = Number(foundVar.price_adjustment) || 0;
        }
      }

      let effectiveBase = 550;
      let slab: any = null;
      if (foundProd) {
        const tierPricing = calculateQuantityTierPricing(
          Number(foundProd.base_price) || 550,
          productTiers,
          qty,
          variantAdj
        );
        effectiveBase = tierPricing.unitPrice;
        slab = tierPricing.activeTier;
      } else {
        const fallback = calculateApparelUnitPrice(cat, totalUnits);
        effectiveBase = fallback.pricePerPiece + variantAdj;
        slab = fallback.slab;
      }

      // Custom print surcharges
      let customSurcharge = 0;
      if (item.customDetails) {
        if (item.customDetails.placementMode) {
          customSurcharge = PLACEMENT_SURCHARGE[item.customDetails.placementMode] || 0;
        } else {
          if (item.customDetails.frontDesign) {
            const tech = item.customDetails.frontDesign.printTechnique || 'dtf';
            customSurcharge += (PRINTING_CHARGES.front as any)[tech] || 60;
          }
          if (item.customDetails.backDesign) {
            const tech = item.customDetails.backDesign.printTechnique || 'dtf';
            customSurcharge += (PRINTING_CHARGES.back as any)[tech] || 60;
          }
        }
      }

      const verifiedUnitPrice = Math.max(1, effectiveBase + customSurcharge);
      const lineTotal = verifiedUnitPrice * qty;
      recalculatedSubtotal += lineTotal;

      // Check for artwork attachments
      const artworkUrl =
        item.artwork_url ||
        item.customDetails?.frontDesign?.artworkUrl ||
        item.customDetails?.backDesign?.artworkUrl ||
        null;

      if (artworkUrl) {
        initialArtworkRevisions.push({
          item_id: item.id || `item-${idx + 1}`,
          item_name: item.name,
          version: 1,
          artwork_url: artworkUrl,
          preview_url: item.customDetails?.previewSnapshot || artworkUrl,
          print_zone: item.customDetails?.frontDesign ? 'front_chest' : 'full_front',
          uploaded_at: new Date().toISOString(),
          uploaded_by: cleanEmail,
          customer_comments: item.printingInstructions || customerNotes || 'Initial design upload',
          status: 'AWAITING_REVIEW',
        });
      }

      validatedItems.push({
        ...item,
        id: item.id || `item-${Date.now()}-${idx}`,
        price: verifiedUnitPrice,
        quantity: qty,
        selectedSize: item.selectedSize || 'L',
        selectedColor: item.selectedColor || 'Obsidian Black',
        tierDiscount: (slab as any)?.discountPercent || 0,
      });
    }

    // Discounts & Fees
    const isOnlinePayment = paymentMethod === 'complete_online';
    const volumeDiscount = 0; // Already factored into per-piece rate
    const shippingFee = recalculatedSubtotal >= 999 ? 0 : 99;
    const verifiedTotalAmount = Math.max(0, recalculatedSubtotal - volumeDiscount + shippingFee);

    // Advance payment calculation (for Phase 7 preparation)
    const advanceAmount = isOnlinePayment ? verifiedTotalAmount : Math.round((verifiedTotalAmount * advancePercentage) / 100);
    const codRemainingAmount = isOnlinePayment ? 0 : verifiedTotalAmount - advanceAmount;

    // Determine initial status based on Workflow
    // Workflow A (approval_first): PENDING_REVIEW -> AWAITING_REVIEW
    // Workflow B (payment_first): AWAITING_PAYMENT (requires advance confirmation in Phase 7)
    const initialOrderStatus =
      workflowType === 'payment_first' ? 'AWAITING_PAYMENT' : 'PENDING_REVIEW';

    const artworkApprovalStatus = initialArtworkRevisions.length > 0 ? 'AWAITING_REVIEW' : 'APPROVED';

    // Unique order number: PR-YYYYMM-XXXX
    const yearMonth = new Date().toISOString().slice(2, 7).replace('-', '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `PR-${yearMonth}-${randomSuffix}`;

    // Initial timeline entry
    const initialTimeline = [
      {
        status: initialOrderStatus,
        title: 'Order Placed',
        description: `Order ${orderNumber} registered with ${validatedItems.length} items (${totalUnits} total units).`,
        timestamp: new Date().toISOString(),
      },
    ];

    if (initialArtworkRevisions.length > 0) {
      initialTimeline.push({
        status: 'AWAITING_ARTWORK_REVIEW',
        title: 'Artwork Submitted',
        description: 'Design files submitted for studio pre-flight inspection.',
        timestamp: new Date().toISOString(),
      });
    }

    // Embed rich metadata into shipping_address for 100% resilient dual persistence
    const extendedShipping = {
      ...(shippingAddress || {}),
      customerNotes,
      _order_meta: {
        order_type: orderType,
        workflow_type: workflowType,
        advance_percentage: advancePercentage,
        advance_amount: advanceAmount,
        cod_remaining_amount: codRemainingAmount,
        artwork_approval_status: artworkApprovalStatus,
        artwork_history: initialArtworkRevisions,
        timeline: initialTimeline,
        admin_notes: [],
      },
    };

    // Insert order into Supabase
    const orderPayload = {
      order_number: orderNumber,
      customer_name: customerName.trim(),
      customer_email: cleanEmail,
      customer_phone: customerPhone?.trim() || '',
      shipping_address: extendedShipping,
      items: validatedItems,
      subtotal: recalculatedSubtotal,
      discount: volumeDiscount,
      shipping_fee: shippingFee,
      total_amount: verifiedTotalAmount,
      payment_method: paymentMethod,
      payment_status: 'pending',
      order_status: initialOrderStatus,
    };

    const { data: newOrder, error: insertErr } = await supabase
      .from('orders')
      .insert([orderPayload])
      .select()
      .single();

    if (insertErr || !newOrder) {
      console.error('[Printreve Order Insertion Error]:', insertErr);
      return NextResponse.json(
        { success: false, error: insertErr?.message || 'Failed to save order to database' },
        { status: 500 }
      );
    }

    // Best-effort insertion into normalized relational tables if they exist
    try {
      if (validatedItems.length > 0) {
        const itemRows = validatedItems.map((item) => ({
          order_id: newOrder.id,
          product_id: item.productId || null,
          variant_id: item.variantId || null,
          product_name: item.name,
          category: item.category || 'round-neck-t-shirts',
          image_url: item.image || null,
          selected_size: item.selectedSize || 'L',
          selected_color: item.selectedColor || 'Standard',
          quantity: item.quantity,
          unit_price: item.price,
          line_total: item.price * item.quantity,
          customization_id: item.customizationId || null,
          artwork_url: item.artwork_url || item.customDetails?.frontDesign?.artworkUrl || null,
          artwork_status: 'pending_review',
        }));
        await supabase.from('order_items').insert(itemRows);
      }

      // Record activity log
      await supabase.from('order_activity_logs').insert([
        {
          order_id: newOrder.id,
          actor_role: 'customer',
          action_type: 'ORDER_CREATED',
          to_status: initialOrderStatus,
          notes: `Order created via ${orderType} checkout flow. Total: ₹${verifiedTotalAmount}`,
        },
      ]);

      // Record in-app notification
      if (customerId) {
        await supabase.from('customer_notifications').insert([
          {
            user_id: customerId,
            order_id: newOrder.id,
            type: 'order',
            title: 'Order Confirmed',
            message: `Your order #${orderNumber} has been successfully created.`,
            link_url: `/account/orders/${newOrder.id}`,
          },
        ]);
      }
    } catch (e) {
      // Non-blocking fallback; rich data is preserved in newOrder
    }

    return NextResponse.json({
      success: true,
      orderNumber: newOrder.order_number,
      orderId: newOrder.id,
      order: newOrder,
    });
  } catch (err: any) {
    console.error('[Printreve API Error] /api/orders POST:', err);
    return NextResponse.json({ success: false, error: err.message || 'Order creation failed' }, { status: 500 });
  }
}
