import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireCustomerOrAdmin } from '@/lib/auth-server';

export interface CustomerAddressItem {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  address_type: 'Home' | 'Work' | 'Other';
  is_default: boolean;
  created_at: string;
}

/**
 * Extracts address list from profiles.shipping_address JSONB safely.
 * Supports:
 *  - shipping._addresses array (preferred, coexists with _cart, _saved_designs, _wallet)
 *  - legacy numeric keys ("0", "1", ...) created when arrays were spread into an object
 *  - legacy array format
 *  - legacy single address object
 */
function extractAddressesFromProfileShipping(shipping: any, userId: string): {
  addresses: CustomerAddressItem[];
  container: Record<string, any>;
} {
  if (!shipping) {
    return { addresses: [], container: {} };
  }

  if (Array.isArray(shipping)) {
    const cleaned = shipping.filter((a) => a && typeof a === 'object' && a.address_line1);
    return { addresses: cleaned, container: { _addresses: cleaned } };
  }

  if (typeof shipping === 'object') {
    const container: Record<string, any> = { ...shipping };
    const collected: CustomerAddressItem[] = [];
    const seenIds = new Set<string>();

    const pushAddr = (a: any, idxFallback: number) => {
      if (!a || typeof a !== 'object' || !a.address_line1) return;
      const id = String(a.id || `addr_migrated_${idxFallback}`);
      if (seenIds.has(id)) return;
      seenIds.add(id);
      collected.push({
        id,
        user_id: a.user_id || userId,
        full_name: a.full_name || '',
        phone: a.phone || '',
        address_line1: a.address_line1 || '',
        address_line2: a.address_line2 || '',
        city: a.city || '',
        state: a.state || '',
        postal_code: a.postal_code || '',
        country: a.country || 'India',
        address_type: a.address_type || 'Home',
        is_default: Boolean(a.is_default),
        created_at: a.created_at || new Date().toISOString(),
      });
    };

    if (Array.isArray(shipping._addresses)) {
      shipping._addresses.forEach((a: any, i: number) => pushAddr(a, i));
    }

    // Migrate any numeric keys ("0", "1", ...) left by earlier object spreads
    for (const key of Object.keys(shipping)) {
      if (/^\d+$/.test(key)) {
        pushAddr(shipping[key], Number(key));
        delete container[key];
      }
    }

    // Legacy single-address object at root
    if (shipping.address_line1) {
      pushAddr(shipping, 0);
    }

    collected.sort((a, b) => Number(b.is_default) - Number(a.is_default));
    container._addresses = collected;
    return { addresses: collected, container };
  }

  return { addresses: [], container: {} };
}

async function saveAddressesToProfile(db: any, userId: string, container: Record<string, any>, addresses: CustomerAddressItem[]) {
  const nextContainer = { ...container, _addresses: addresses };
  const { error: updErr } = await db
    .from('profiles')
    .update({ shipping_address: nextContainer })
    .eq('id', userId);

  if (updErr) {
    throw new Error(updErr.message || 'Failed to save address to profile');
  }
}

// GET addresses for the authenticated user (or target user if admin)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const requestedUserId = searchParams.get('userId') || undefined;

    const auth = await requireCustomerOrAdmin(request, requestedUserId);
    if (!auth.authorized) return auth.response!;

    const targetUserId = (auth.profile?.role === 'admin' || auth.profile?.role === 'super_admin') && requestedUserId
      ? requestedUserId
      : auth.user.id;
    const db = auth.supabase || supabase;

    // Try reading from customer_addresses table if present, else fallback to profiles.shipping_address
    const { data: dbAddresses, error } = await db
      .from('customer_addresses')
      .select('*')
      .eq('user_id', targetUserId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    if (!error && dbAddresses) {
      return NextResponse.json({ success: true, addresses: dbAddresses });
    }

    // Fallback: Read from profiles table shipping_address JSONB column
    const { data: profile, error: profErr } = await db
      .from('profiles')
      .select('shipping_address')
      .eq('id', targetUserId)
      .maybeSingle();

    if (profErr) {
      return NextResponse.json({ success: false, error: profErr.message }, { status: 500 });
    }

    const { addresses } = extractAddressesFromProfileShipping(profile?.shipping_address, targetUserId);
    return NextResponse.json({ success: true, addresses });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST create a new address
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId: requestedUserId, ...addr } = body;

    if (!addr.full_name || !addr.address_line1 || !addr.city || !addr.postal_code) {
      return NextResponse.json({ success: false, error: 'Required address fields missing' }, { status: 400 });
    }

    const auth = await requireCustomerOrAdmin(request, requestedUserId || undefined);
    if (!auth.authorized) return auth.response!;

    const userId = (auth.profile?.role === 'admin' || auth.profile?.role === 'super_admin') && requestedUserId
      ? requestedUserId
      : auth.user.id;
    const db = auth.supabase || supabase;

    const newAddress: CustomerAddressItem = {
      id: `addr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      user_id: userId,
      full_name: addr.full_name.trim(),
      phone: addr.phone?.trim() || '',
      address_line1: addr.address_line1.trim(),
      address_line2: addr.address_line2?.trim() || '',
      city: addr.city.trim(),
      state: addr.state?.trim() || '',
      postal_code: addr.postal_code.trim(),
      country: addr.country?.trim() || 'India',
      address_type: addr.address_type || 'Home',
      is_default: Boolean(addr.is_default),
      created_at: new Date().toISOString()
    };

    if (newAddress.is_default) {
      try {
        await db.from('customer_addresses').update({ is_default: false }).eq('user_id', userId);
      } catch {}
    }

    // Try inserting into customer_addresses table
    const { data: inserted, error: dbErr } = await db
      .from('customer_addresses')
      .insert([{
        user_id: userId,
        full_name: newAddress.full_name,
        phone: newAddress.phone,
        address_line1: newAddress.address_line1,
        address_line2: newAddress.address_line2,
        city: newAddress.city,
        state: newAddress.state,
        postal_code: newAddress.postal_code,
        country: newAddress.country,
        address_type: newAddress.address_type,
        is_default: newAddress.is_default
      }])
      .select()
      .single();

    if (!dbErr && inserted) {
      return NextResponse.json({ success: true, address: inserted });
    }

    // Resilient Fallback: Update profiles.shipping_address._addresses (preserving _cart, _saved_designs, _wallet)
    const { data: profile, error: profErr } = await db
      .from('profiles')
      .select('shipping_address')
      .eq('id', userId)
      .maybeSingle();

    if (profErr) {
      return NextResponse.json({ success: false, error: profErr.message }, { status: 500 });
    }

    const { addresses: existingList, container } = extractAddressesFromProfileShipping(profile?.shipping_address, userId);
    const shouldBeDefault = newAddress.is_default || existingList.length === 0;
    newAddress.is_default = shouldBeDefault;

    const nextList = shouldBeDefault
      ? [newAddress, ...existingList.map((a) => ({ ...a, is_default: false }))]
      : [newAddress, ...existingList];

    await saveAddressesToProfile(db, userId, container, nextList);

    return NextResponse.json({ success: true, address: newAddress, addresses: nextList });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PATCH set default address
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { addressId, userId: requestedUserId } = body;

    if (!addressId) {
      return NextResponse.json({ success: false, error: 'Address ID is required' }, { status: 400 });
    }

    const auth = await requireCustomerOrAdmin(request, requestedUserId || undefined);
    if (!auth.authorized) return auth.response!;

    const userId = (auth.profile?.role === 'admin' || auth.profile?.role === 'super_admin') && requestedUserId
      ? requestedUserId
      : auth.user.id;
    const db = auth.supabase || supabase;

    await db.from('customer_addresses').update({ is_default: false }).eq('user_id', userId);
    const { error: dbErr } = await db
      .from('customer_addresses')
      .update({ is_default: true })
      .eq('id', addressId)
      .eq('user_id', userId);

    if (dbErr) {
      const { data: profile } = await db.from('profiles').select('shipping_address').eq('id', userId).maybeSingle();
      const { addresses: list, container } = extractAddressesFromProfileShipping(profile?.shipping_address, userId);
      const updated = list.map((a) => ({ ...a, is_default: a.id === addressId }));
      await saveAddressesToProfile(db, userId, container, updated);
    }

    return NextResponse.json({ success: true, message: 'Default address updated' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE an address
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const addressId = searchParams.get('id');
    const requestedUserId = searchParams.get('userId') || undefined;

    if (!addressId) {
      return NextResponse.json({ success: false, error: 'Address ID is required' }, { status: 400 });
    }

    const auth = await requireCustomerOrAdmin(request, requestedUserId);
    if (!auth.authorized) return auth.response!;

    const userId = (auth.profile?.role === 'admin' || auth.profile?.role === 'super_admin') && requestedUserId
      ? requestedUserId
      : auth.user.id;
    const db = auth.supabase || supabase;

    // Try deleting from customer_addresses (enforcing user_id ownership)
    await db.from('customer_addresses').delete().eq('id', addressId).eq('user_id', userId);

    // Fallback: Delete from profiles.shipping_address._addresses
    const { data: profile } = await db
      .from('profiles')
      .select('shipping_address')
      .eq('id', userId)
      .maybeSingle();

    const { addresses: list, container } = extractAddressesFromProfileShipping(profile?.shipping_address, userId);
    const updated = list.filter((a) => a.id !== addressId);
    if (updated.length > 0 && !updated.some((a) => a.is_default)) {
      updated[0].is_default = true;
    }
    await saveAddressesToProfile(db, userId, container, updated);

    return NextResponse.json({ success: true, message: 'Address removed' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
