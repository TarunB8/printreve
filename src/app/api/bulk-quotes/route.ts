import { NextResponse } from 'next/server';
import { getStoreQuotes, addStoreQuote, updateStoreQuoteStatus } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { getAuthenticatedUser } from '@/lib/auth-server';
import { quoteMetadata } from '@/lib/quote-metadata';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email');

    const { user, profile } = await getAuthenticatedUser(request);
    const admin = profile?.role === 'admin' || profile?.role === 'super_admin';
    if (!admin && (!email || !user?.email || user.email.toLowerCase() !== email.trim().toLowerCase())) {
      return NextResponse.json({success:false, error:'Unauthorized.'}, {status:403});
    }
    if (email) {
      const { data, error } = await supabase
        .from('bulk_quotes')
        .select('*')
        .eq('email', email.trim().toLowerCase())
        .order('created_at', { ascending: false });

      if (!error && data) {
        return NextResponse.json({ success: true, quotes: data });
      }
    } else {
      // Fetching all quotes requires verified administrator privilege
      const { profile } = await getAuthenticatedUser(request);
      if (profile?.role !== 'admin' && profile?.role !== 'super_admin') {
        return NextResponse.json({ success: false, error: 'Unauthorized: Email query parameter or administrator access required.' }, { status: 403 });
      }
    }

    const quotes = await getStoreQuotes();
    return NextResponse.json({ success: true, quotes });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const companyName = body.companyName || body.company_name;
    const contactName = body.contactName || body.contact_name;
    const email = body.email;
    const phone = body.phone;
    const productCategory = body.productCategory || body.product_category || 'T-Shirts';
    const quantity = Number(body.quantity);

    if (!companyName || !contactName || !email || !quantity || quantity < 1) {
      return NextResponse.json(
        { success: false, error: 'Please provide company name, contact person, valid email, and quantity.' },
        { status: 400 }
      );
    }

    const quoteNumber = `PR-BQ-${Math.floor(1000 + Math.random() * 9000)}`;

    // Build rich notes string containing size breakdown, artwork references, and pricing estimates
    let richNotes = body.notes || '';
    const {user} = await getAuthenticatedUser(request);
    const metadata = quoteMetadata(body, user?.id);

    if (Object.keys(metadata).length > 0) {
      richNotes = `${richNotes ? richNotes + '\n\n' : ''}[BULK_SPEC_DATA]: ${JSON.stringify(metadata)}`;
    }

    const quoteRecord = await addStoreQuote({
      quote_number: quoteNumber,
      company_name: companyName.trim(),
      contact_name: contactName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone?.trim() || '',
      product_category: productCategory,
      quantity,
      customization_type: body.customizationType || body.printTechnique || 'DTF Print',
      notes: richNotes,
    });

    if (!quoteRecord) {
      return NextResponse.json(
        { success: false, error: 'Failed to record quote in Supabase database' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      quoteNumber: quoteRecord.quote_number,
      quote: quoteRecord,
    });
  } catch (err: any) {
    console.error('[Printreve API Error] /api/bulk-quotes POST:', err);
    return NextResponse.json({ success: false, error: err.message || 'Quote submission failed' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const {profile} = await getAuthenticatedUser(request);
    if (profile?.role !== 'admin' && profile?.role !== 'super_admin') return NextResponse.json({success:false, error:'Unauthorized.'}, {status:403});
    const body = await request.json();
    const { id, status } = body;
    if (!id || !status) {
      return NextResponse.json({ success: false, error: 'Missing id or status' }, { status: 400 });
    }
    await updateStoreQuoteStatus(id, status);
    return NextResponse.json({ success: true, message: 'Status updated' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
