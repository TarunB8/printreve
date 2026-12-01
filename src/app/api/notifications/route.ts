import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const email = searchParams.get('email');

    // 1. Try fetching from customer_notifications table
    try {
      let query = supabase.from('customer_notifications').select('*').order('created_at', { ascending: false }).limit(30);
      if (userId) {
        query = query.eq('user_id', userId);
      }
      const { data, error } = await query;
      if (data && !error && data.length > 0) {
        return NextResponse.json({ success: true, notifications: data });
      }
    } catch (e) {}

    // 2. Synthesize notifications from live customer orders if table has no records
    if (email) {
      const { data: userOrders } = await supabase
        .from('orders')
        .select('*')
        .eq('customer_email', email.toLowerCase().trim())
        .order('created_at', { ascending: false })
        .limit(10);

      const syntheticNotifs: any[] = [];
      (userOrders || []).forEach((ord) => {
        const meta = ord.shipping_address?._order_meta || {};
        if (meta.artwork_approval_status === 'REVISION_REQUIRED') {
          syntheticNotifs.push({
            id: `notif-rev-${ord.id}`,
            order_id: ord.id,
            type: 'artwork',
            title: `Action Required: Revision on Order #${ord.order_number}`,
            message: 'Our studio has requested changes to your uploaded design before printing.',
            link_url: `/account/orders/${ord.id}`,
            is_read: false,
            created_at: ord.created_at,
          });
        } else if (meta.artwork_approval_status === 'APPROVED') {
          syntheticNotifs.push({
            id: `notif-app-${ord.id}`,
            order_id: ord.id,
            type: 'artwork',
            title: `Artwork Approved: Order #${ord.order_number}`,
            message: 'Your custom graphics have passed print review and are cleared for production.',
            link_url: `/account/orders/${ord.id}`,
            is_read: true,
            created_at: ord.created_at,
          });
        }
      });

      return NextResponse.json({ success: true, notifications: syntheticNotifs });
    }

    return NextResponse.json({ success: true, notifications: [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { notificationId } = body;

    if (notificationId) {
      try {
        await supabase
          .from('customer_notifications')
          .update({ is_read: true })
          .eq('id', notificationId);
      } catch (e) {}
    }

    return NextResponse.json({ success: true, message: 'Notification marked as read' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
