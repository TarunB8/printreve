import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getAuthenticatedUser } from '@/lib/auth-server';
import { recordAuditLog } from '@/lib/audit-logger';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { user, profile, supabase: authClient } = await getAuthenticatedUser(request);
    if (!user || !profile) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = authClient || supabase;
    const { data: quote, error } = await db
      .from('bulk_quotes')
      .select('*')
      .or(`id.eq.${id},quote_number.eq.${id}`)
      .single();

    if (error || !quote) {
      return NextResponse.json({ success: false, error: 'Quote not found' }, { status: 404 });
    }

    const isAdmin = profile.role === 'admin' || profile.role === 'super_admin';
    if (!isAdmin && quote.email?.toLowerCase().trim() !== user.email?.toLowerCase().trim()) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    let parsedSpec: any = null;
    if (quote.notes && quote.notes.includes('[BULK_SPEC_DATA]:')) {
      try {
        const jsonPart = quote.notes.split('[BULK_SPEC_DATA]:')[1];
        parsedSpec = JSON.parse(jsonPart);
      } catch (e) {}
    }

    return NextResponse.json({
      success: true,
      quote: {
        ...quote,
        spec: parsedSpec,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const {
      action, // 'quote' | 'accept' | 'reject' | 'convert_to_order' | 'clarify'
      quoted_amount,
      quote_validity,
      admin_notes,
      customer_notes,
      shipping_address,
      actor = 'admin',
    } = body;

    const { data: existingQuote, error: fetchErr } = await supabase
      .from('bulk_quotes')
      .select('*')
      .or(`id.eq.${id},quote_number.eq.${id}`)
      .single();

    if (fetchErr || !existingQuote) {
      return NextResponse.json({ success: false, error: 'Quote not found' }, { status: 404 });
    }

    // Cryptographic server-side role check
    const { user, profile } = await getAuthenticatedUser(request);
    const isVerifiedAdmin = profile?.role === 'admin' || profile?.role === 'super_admin';

    if (action === 'quote' && !isVerifiedAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Only administrators can issue official price quotations.' }, { status: 403 });
    }

    if ((action === 'accept' || action === 'reject' || action === 'convert_to_order') && !isVerifiedAdmin) {
      const quoteEmail = existingQuote.email?.toLowerCase().trim();
      const userEmail = user?.email?.toLowerCase().trim();
      if (!userEmail || userEmail !== quoteEmail) {
        return NextResponse.json({ success: false, error: 'Forbidden: You can only manage quotations belonging to your account.' }, { status: 403 });
      }
    }

    // Parse existing spec
    let spec: any = {};
    let rawNotes = existingQuote.notes || '';
    if (rawNotes.includes('[BULK_SPEC_DATA]:')) {
      try {
        const parts = rawNotes.split('[BULK_SPEC_DATA]:');
        rawNotes = parts[0].trim();
        spec = JSON.parse(parts[1]);
      } catch (e) {}
    }

    // =========================================================================
    // ACTION 1: ADMIN SENDS FORMAL QUOTATION
    // =========================================================================
    if (action === 'quote') {
      const amount = Number(quoted_amount);
      if (!amount || amount <= 0) {
        return NextResponse.json({ success: false, error: 'A valid quoted amount in ₹ is required.' }, { status: 400 });
      }

      spec.quoted_amount = amount;
      spec.quote_validity = quote_validity || '14 days from issue';
      spec.quoted_at = new Date().toISOString();
      if (admin_notes) spec.admin_notes = admin_notes;

      const serializedNotes = `${rawNotes ? rawNotes + '\n' : ''}[BULK_SPEC_DATA]: ${JSON.stringify(spec)}`;

      const { data: updated, error: updateErr } = await supabase
        .from('bulk_quotes')
        .update({
          status: 'quoted',
          notes: serializedNotes,
        })
        .eq('id', existingQuote.id)
        .select()
        .single();

      if (updateErr) {
        return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
      }

      // Customer notification
      try {
        await supabase.from('customer_notifications').insert([
          {
            user_id: existingQuote.id,
            type: 'quote',
            title: `Quotation Ready: #${existingQuote.quote_number}`,
            message: `PrintReve has issued an official quotation of ₹${amount.toLocaleString('en-IN')} for your ${existingQuote.product_category} inquiry.`,
            link_url: `/account?tab=quotes`,
          },
        ]);
      } catch (e) {}

      return NextResponse.json({ success: true, message: 'Quotation sent to customer', quote: updated });
    }

    // =========================================================================
    // ACTION 2: CUSTOMER ACCEPTS QUOTATION
    // =========================================================================
    else if (action === 'accept') {
      spec.accepted_at = new Date().toISOString();
      spec.customer_decision = 'accepted';
      if (customer_notes) spec.customer_notes = customer_notes;

      const serializedNotes = `${rawNotes ? rawNotes + '\n' : ''}[BULK_SPEC_DATA]: ${JSON.stringify(spec)}`;

      const { data: updated, error: updateErr } = await supabase
        .from('bulk_quotes')
        .update({
          status: 'accepted',
          notes: serializedNotes,
        })
        .eq('id', existingQuote.id)
        .select()
        .single();

      if (updateErr) {
        return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, message: 'Quotation accepted', quote: updated });
    }

    // =========================================================================
    // ACTION 3: CUSTOMER REJECTS QUOTATION
    // =========================================================================
    else if (action === 'reject') {
      spec.rejected_at = new Date().toISOString();
      spec.customer_decision = 'rejected';
      if (customer_notes) spec.rejection_reason = customer_notes;

      const serializedNotes = `${rawNotes ? rawNotes + '\n' : ''}[BULK_SPEC_DATA]: ${JSON.stringify(spec)}`;

      const { data: updated, error: updateErr } = await supabase
        .from('bulk_quotes')
        .update({
          status: 'rejected',
          notes: serializedNotes,
        })
        .eq('id', existingQuote.id)
        .select()
        .single();

      if (updateErr) {
        return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, message: 'Quotation rejected', quote: updated });
    }

    // =========================================================================
    // ACTION 4: CONVERT ACCEPTED QUOTATION TO PRODUCTION ORDER (DUPLICATE PROTECTED)
    // =========================================================================
    else if (action === 'convert_to_order') {
      // Duplicate prevention check
      if (existingQuote.status === 'converted' || spec.converted_order_number) {
        return NextResponse.json(
          {
            success: false,
            error: `This quote has already been converted to Order #${spec.converted_order_number || 'EXISTING'}.`,
          },
          { status: 409 }
        );
      }

      const totalAmount = Number(spec.quoted_amount) || Number(spec.estimatedPrice) || 550 * Number(existingQuote.quantity);
      const yearMonth = new Date().toISOString().slice(2, 7).replace('-', '');
      const orderNumber = `PR-BQ-${yearMonth}-${Math.floor(1000 + Math.random() * 9000)}`;

      // Construct bulk order item
      const orderItem = {
        id: `bulk-${existingQuote.id}`,
        name: `Bulk ${existingQuote.product_category.replace(/-/g, ' ')} (${existingQuote.quantity} units)`,
        category: existingQuote.product_category,
        image: '/assets/tee.jpg',
        price: Math.round(totalAmount / (Number(existingQuote.quantity) || 1)),
        quantity: Number(existingQuote.quantity) || 1,
        selectedSize: 'Mixed Batch',
        selectedColor: 'Assorted (As Quoted)',
        printingInstructions: `${existingQuote.customization_type || 'Custom Printing'}. Matrix: ${spec.sizeBreakdown?.join(', ') || 'Standard breakdown'}`,
        artwork_url: spec.artworkUrl || null,
        artworkStatus: 'AWAITING_REVIEW',
      };

      const extendedShipping = {
        ...(shipping_address || {}),
        _order_meta: {
          order_type: 'BULK',
          source_quote_id: existingQuote.id,
          source_quote_number: existingQuote.quote_number,
          workflow_type: 'approval_first',
          artwork_approval_status: 'AWAITING_REVIEW',
          advance_percentage: 30,
          advance_amount: Math.round(totalAmount * 0.3),
          cod_remaining_amount: totalAmount - Math.round(totalAmount * 0.3),
          timeline: [
            {
              status: 'PENDING_REVIEW',
              title: `Converted from Bulk Quote #${existingQuote.quote_number}`,
              description: `Bulk production order created with ${existingQuote.quantity} units.`,
              timestamp: new Date().toISOString(),
            },
          ],
        },
      };

      const orderPayload = {
        order_number: orderNumber,
        customer_name: existingQuote.contact_name || existingQuote.company_name,
        customer_email: existingQuote.email.trim().toLowerCase(),
        customer_phone: existingQuote.phone || '',
        shipping_address: extendedShipping,
        items: [orderItem],
        subtotal: totalAmount,
        discount: 0,
        shipping_fee: 0,
        total_amount: totalAmount,
        payment_method: 'partial_cod',
        payment_status: 'pending',
        order_status: 'PENDING_REVIEW',
      };

      const { data: newOrder, error: orderErr } = await supabase
        .from('orders')
        .insert([orderPayload])
        .select()
        .single();

      if (orderErr || !newOrder) {
        return NextResponse.json({ success: false, error: orderErr?.message || 'Failed to create order from quote' }, { status: 500 });
      }

      // Update quote with converted state to prevent duplicates
      spec.converted_order_id = newOrder.id;
      spec.converted_order_number = orderNumber;
      spec.converted_at = new Date().toISOString();

      const serializedNotes = `${rawNotes ? rawNotes + '\n' : ''}[BULK_SPEC_DATA]: ${JSON.stringify(spec)}`;

      await supabase
        .from('bulk_quotes')
        .update({
          status: 'converted',
          notes: serializedNotes,
        })
        .eq('id', existingQuote.id);

      return NextResponse.json({
        success: true,
        message: 'Quote converted to order successfully',
        orderNumber,
        orderId: newOrder.id,
        order: newOrder,
      });
    }

    return NextResponse.json({ success: false, error: `Invalid action: ${action}` }, { status: 400 });
  } catch (err: any) {
    console.error('[Printreve API Error] /api/bulk-quotes/[id] PATCH:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
