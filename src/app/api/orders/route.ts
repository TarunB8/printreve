import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { priceCatalogItems } from '@/lib/catalog-order';
import { ONLINE_PAYMENT_DISCOUNT } from '@/lib/store';
import { calculateShipping } from '@/lib/pricing';
import { CartItem } from '@/types';
import { canTransitionStatus } from '@/lib/order-lifecycle';
import { getAuthenticatedUser } from '@/lib/auth-server';
import { randomBytes, createHash } from 'crypto';


// Simple in-memory submission cache for duplicate prevention within 15 seconds
const recentSubmissions = new Map<string, number>();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email');
    const orderNumber = searchParams.get('orderNumber');
    const status = searchParams.get('status');

    const { user, profile } = await getAuthenticatedUser(request);
    const admin = profile?.role === 'admin' || profile?.role === 'super_admin';
    if (!user) return NextResponse.json({success:false, error:'Sign in to view orders.'}, {status:401});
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
    if (!admin && email && email.trim().toLowerCase() !== user.email?.toLowerCase()) {
      return NextResponse.json({success:false, error:'Access denied.'}, {status:403});
    }

    let query = supabase.from('orders').select('*').order('created_at', { ascending: false });

    if (email) {
      query = query.ilike('customer_email', email.trim());
    }
    if (orderNumber) {
      query = query.ilike('order_number', orderNumber.trim().replace(/^#/, ''));
    }
    if (!admin) query = query.eq('customer_email', user.email.toLowerCase());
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
      if (!admin && shipping._order_meta) {
        const meta = {...shipping._order_meta};
        delete meta.admin_notes; delete meta.proof_token_hash;
        shipping._order_meta = meta;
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
    const { user } = await getAuthenticatedUser(request);
    if (user && user.email?.toLowerCase() !== cleanEmail) return NextResponse.json({success:false, error:'Order email must match your account.'}, {status:403});
    const proofToken = randomBytes(32).toString('hex');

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
    let priced;
    try {
      priced = await priceCatalogItems(items);
    } catch (e) {
      return NextResponse.json({ success: false, error: e instanceof Error ? e.message : 'Could not validate cart.' }, { status: 400 });
    }
    const validatedItems = priced.validatedItems;
    const recalculatedSubtotal = priced.subtotal;
    const totalUnits = priced.totalCount;
    const orderType = totalUnits >= 20 || body.orderType === 'BULK' ? 'BULK' : 'REGULAR';
    const initialArtworkRevisions = validatedItems.flatMap((item, idx) => {
      const artworkUrl = item.artwork_url || item.customDetails?.frontDesign?.artworkUrl || item.customDetails?.backDesign?.artworkUrl;
      if (!artworkUrl) return [];
      return [{ item_id: item.id || `item-${idx + 1}`, item_name: item.name, version: 1,
        artwork_url: artworkUrl, preview_url: item.customDetails?.previewUrl || artworkUrl,
        print_zone: item.customDetails?.frontDesign?.zone || item.customDetails?.backDesign?.zone || 'front_chest',
        uploaded_at: new Date().toISOString(), uploaded_by: cleanEmail,
        customer_comments: item.printingInstructions || customerNotes || 'Initial design upload', status: 'AWAITING_REVIEW' }];
    });
    // Discounts & Fees
    const isOnlinePayment = paymentMethod === 'complete_online';
    const volumeDiscount = isOnlinePayment ? Math.min(ONLINE_PAYMENT_DISCOUNT, recalculatedSubtotal) : 0;
    const shippingFee = calculateShipping(recalculatedSubtotal);
    const verifiedTotalAmount = Math.max(0, recalculatedSubtotal - volumeDiscount + shippingFee);

    // Advance payment calculation (for Phase 7 preparation)
    const advanceAmount = isOnlinePayment ? verifiedTotalAmount : Math.round((verifiedTotalAmount * advancePercentage) / 100);
    const codRemainingAmount = isOnlinePayment ? 0 : verifiedTotalAmount - advanceAmount;

    // Determine initial status based on Workflow
    // Workflow A (approval_first): PENDING_REVIEW -> AWAITING_REVIEW
    // Workflow B (payment_first): AWAITING_PAYMENT (requires advance confirmation in Phase 7)
    const initialOrderStatus =
      workflowType === 'payment_first' ? 'AWAITING_PAYMENT' : 'PENDING_REVIEW';

    const artworkApprovalStatus = validatedItems.some(i => i.customDetails || i.artwork_url) ? 'AWAITING_REVIEW' : 'APPROVED';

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
        proof_token_hash: createHash('sha256').update(proofToken).digest('hex'),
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
      if (user) {
        await supabase.from('customer_notifications').insert([
          {
            user_id: user.id,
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
      proofToken,
      order: newOrder,
    });
  } catch (err: any) {
    console.error('[Printreve API Error] /api/orders POST:', err);
    return NextResponse.json({ success: false, error: err.message || 'Order creation failed' }, { status: 500 });
  }
}
