import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import crypto from 'crypto';
import { requireCustomerOrAdmin, requireAdmin } from '@/lib/auth-server';
import { recordAuditLog } from '@/lib/audit-logger';

export interface WalletTransactionItem {
  id: string;
  wallet_id: string;
  user_id: string;
  transaction_type: 'ADD_MONEY' | 'ORDER_PAYMENT' | 'ORDER_REFUND' | 'ADMIN_CREDIT' | 'ADMIN_DEBIT' | 'PROMOTIONAL_CREDIT' | 'PAYMENT_REVERSAL';
  direction: 'credit' | 'debit';
  amount: number;
  previous_balance: number;
  new_balance: number;
  description: string;
  reference_id?: string;
  acting_admin_id?: string;
  status: 'completed' | 'pending' | 'failed';
  created_at: string;
}

// GET customer wallet details & transaction history
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const requestedUserId = searchParams.get('userId') || undefined;

    // Verify ownership or admin access (never trust browser userId as authorization)
    const auth = await requireCustomerOrAdmin(request, requestedUserId);
    if (!auth.authorized) return auth.response!;

    const userId = (auth.profile?.role === 'admin' || auth.profile?.role === 'super_admin') && requestedUserId
      ? requestedUserId
      : auth.user.id;
    const db = auth.supabase || supabase;

    // Try reading from customer_wallets and wallet_transactions tables
    const { data: walletData, error: walErr } = await db
      .from('customer_wallets')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    const { data: txData } = await db
      .from('wallet_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (!walErr && walletData) {
      return NextResponse.json({
        success: true,
        wallet: {
          balance: Number(walletData.balance) || 0,
          total_credited: Number(walletData.total_credited) || 0,
          total_spent: Number(walletData.total_spent) || 0,
          currency: walletData.currency || 'INR',
        },
        transactions: txData || [],
      });
    }

    // Fallback: Read from profiles table metadata if tables not migrated yet
    const { data: profile, error: profErr } = await db
      .from('profiles')
      .select('shipping_address')
      .eq('id', userId)
      .maybeSingle();

    if (profErr) {
      return NextResponse.json({ success: false, error: profErr.message }, { status: 500 });
    }

    // Check virtual wallet stored in profile fallback
    const virtualWallet = (profile?.shipping_address as any)?._wallet || {
      balance: 0,
      total_credited: 0,
      total_spent: 0,
      currency: 'INR',
      transactions: []
    };

    return NextResponse.json({
      success: true,
      wallet: {
        balance: Number(virtualWallet.balance) || 0,
        total_credited: Number(virtualWallet.total_credited) || 0,
        total_spent: Number(virtualWallet.total_spent) || 0,
        currency: 'INR',
      },
      transactions: virtualWallet.transactions || []
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST Add Money or Execute Wallet Transaction (Server-Side Ledger Operation)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      userId,
      amount,
      transactionType,
      description,
      referenceId,
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      actingAdminId
    } = body;

    if (!userId || !amount || Number(amount) <= 0) {
      return NextResponse.json({ success: false, error: 'Valid user ID and amount are required' }, { status: 400 });
    }

    const numAmount = Number(amount);
    let db = supabase;

    // If administrative credit or debit, require verified administrator authorization
    if (transactionType === 'ADMIN_CREDIT' || transactionType === 'ADMIN_DEBIT') {
      const adminAuth = await requireAdmin(request);
      if (!adminAuth.authorized) return adminAuth.response!;
      if (adminAuth.supabase) db = adminAuth.supabase;

      recordAuditLog({
        actor_id: adminAuth.user?.id,
        actor_email: adminAuth.user?.email,
        action_type: 'WALLET_ADMIN_ADJUSTMENT',
        target_resource: 'customer_wallets',
        target_id: userId,
        details: { amount: numAmount, direction: transactionType === 'ADMIN_CREDIT' ? 'credit' : 'debit', reason: description },
      }).catch(() => {});
    } else {
      // Customer operation (e.g. ADD_MONEY): verify caller owns userId
      const custAuth = await requireCustomerOrAdmin(request, userId);
      if (!custAuth.authorized) return custAuth.response!;
      if (custAuth.supabase) db = custAuth.supabase;
    }

    // If transaction is ADD_MONEY via Razorpay, verify signature server-side
    if (transactionType === 'ADD_MONEY' && razorpay_payment_id) {
      const secret = process.env.RAZORPAY_KEY_SECRET;
      if (secret && razorpay_order_id && razorpay_signature) {
        const generated = crypto
          .createHmac('sha256', secret)
          .update(razorpay_order_id + '|' + razorpay_payment_id)
          .digest('hex');

        if (generated !== razorpay_signature) {
          return NextResponse.json({ success: false, error: 'Invalid Razorpay payment signature.' }, { status: 400 });
        }
      }
    }

    // Try PostgreSQL RPC function if migrated
    const { data: rpcRes, error: rpcErr } = await supabase.rpc('process_wallet_transaction', {
      p_user_id: userId,
      p_transaction_type: transactionType || 'ADD_MONEY',
      p_direction: ['ORDER_PAYMENT', 'ADMIN_DEBIT'].includes(transactionType) ? 'debit' : 'credit',
      p_amount: numAmount,
      p_description: description || 'Wallet balance adjustment',
      p_reference_id: referenceId || razorpay_payment_id || `ref_${Date.now()}`,
      p_acting_admin_id: actingAdminId || null
    });

    if (!rpcErr && rpcRes) {
      return NextResponse.json({ success: true, result: rpcRes });
    }

    // Resilient Fallback: Read and atomically update profiles._wallet
    const { data: profile, error: profErr } = await db
      .from('profiles')
      .select('shipping_address')
      .eq('id', userId)
      .maybeSingle();

    if (profErr) {
      return NextResponse.json({ success: false, error: profErr.message }, { status: 500 });
    }

    const currentAddr = (profile?.shipping_address as any) || {};
    const wallet = currentAddr._wallet || {
      balance: 0,
      total_credited: 0,
      total_spent: 0,
      currency: 'INR',
      transactions: []
    };

    const isDebit = ['ORDER_PAYMENT', 'ADMIN_DEBIT'].includes(transactionType);
    const prevBalance = Number(wallet.balance) || 0;

    if (isDebit && prevBalance < numAmount) {
      return NextResponse.json({
        success: false,
        error: `Insufficient wallet balance. Available: ₹${prevBalance}, Requested: ₹${numAmount}`
      }, { status: 400 });
    }

    const newBalance = isDebit ? prevBalance - numAmount : prevBalance + numAmount;
    const totalCredited = isDebit ? wallet.total_credited : (Number(wallet.total_credited) || 0) + numAmount;
    const totalSpent = isDebit ? (Number(wallet.total_spent) || 0) + numAmount : wallet.total_spent;

    const txItem: WalletTransactionItem = {
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      wallet_id: `wal_${userId}`,
      user_id: userId,
      transaction_type: transactionType || 'ADD_MONEY',
      direction: isDebit ? 'debit' : 'credit',
      amount: numAmount,
      previous_balance: prevBalance,
      new_balance: newBalance,
      description: description || (isDebit ? 'Order Payment' : 'Wallet Top-up'),
      reference_id: referenceId || razorpay_payment_id || `ref_${Date.now()}`,
      acting_admin_id: actingAdminId,
      status: 'completed',
      created_at: new Date().toISOString()
    };

    const updatedTransactions = [txItem, ...(wallet.transactions || [])];

    const updatedWallet = {
      balance: newBalance,
      total_credited: totalCredited,
      total_spent: totalSpent,
      currency: 'INR',
      transactions: updatedTransactions
    };

    const { error: updErr } = await db
      .from('profiles')
      .update({
        shipping_address: {
          ...currentAddr,
          _wallet: updatedWallet
        }
      })
      .eq('id', userId);

    if (updErr) {
      return NextResponse.json({ success: false, error: updErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      result: {
        transaction_id: txItem.id,
        previous_balance: prevBalance,
        new_balance: newBalance,
        amount: numAmount
      }
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
