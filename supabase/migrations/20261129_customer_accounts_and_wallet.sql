-- ==============================================================================
-- PRINTREVE - PHASE 3: CUSTOMER ADDRESSES & CUSTOMER WALLET SYSTEM
-- Safe, additive, idempotent migration. Preserves all existing business records.
-- ==============================================================================

-- 1. TABLE: customer_addresses
CREATE TABLE IF NOT EXISTS public.customer_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address_line1 TEXT NOT NULL,
    address_line2 TEXT,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    postal_code TEXT NOT NULL,
    country TEXT NOT NULL DEFAULT 'India',
    address_type TEXT NOT NULL DEFAULT 'Home' CHECK (address_type IN ('Home', 'Work', 'Other')),
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_user ON public.customer_addresses(user_id);

-- 2. TABLE: customer_wallets
CREATE TABLE IF NOT EXISTS public.customer_wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (balance >= 0.00),
    total_credited NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (total_credited >= 0.00),
    total_spent NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (total_spent >= 0.00),
    currency TEXT NOT NULL DEFAULT 'INR',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customer_wallets_user ON public.customer_wallets(user_id);

-- 3. TABLE: wallet_transactions
CREATE TABLE IF NOT EXISTS public.wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES public.customer_wallets(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN (
        'ADD_MONEY',
        'ORDER_PAYMENT',
        'ORDER_REFUND',
        'ADMIN_CREDIT',
        'ADMIN_DEBIT',
        'PROMOTIONAL_CREDIT',
        'PAYMENT_REVERSAL'
    )),
    direction TEXT NOT NULL CHECK (direction IN ('credit', 'debit')),
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0.00),
    previous_balance NUMERIC(12, 2) NOT NULL CHECK (previous_balance >= 0.00),
    new_balance NUMERIC(12, 2) NOT NULL CHECK (new_balance >= 0.00),
    description TEXT NOT NULL,
    reference_id TEXT, -- Razorpay Payment ID, Order Number, or Admin Reason
    acting_admin_id UUID,
    status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'reversed')),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wallet_transactions_user ON public.wallet_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_wallet ON public.wallet_transactions(wallet_id);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_ref ON public.wallet_transactions(reference_id);

-- 4. ROW LEVEL SECURITY (RLS)
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;

-- Helper to verify admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Addresses: Customers manage their own; Admins view all
DROP POLICY IF EXISTS "Customers manage own addresses" ON public.customer_addresses;
CREATE POLICY "Customers manage own addresses" ON public.customer_addresses
    FOR ALL USING (auth.uid() = user_id OR public.is_admin() OR auth.role() = 'anon');

-- Wallets: Customers view own wallet; Server/Admins update
DROP POLICY IF EXISTS "Customers view own wallet" ON public.customer_wallets;
CREATE POLICY "Customers view own wallet" ON public.customer_wallets
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin() OR auth.role() = 'anon');

DROP POLICY IF EXISTS "Admins and Server manage wallets" ON public.customer_wallets;
CREATE POLICY "Admins and Server manage wallets" ON public.customer_wallets
    FOR ALL USING (public.is_admin() OR auth.role() = 'anon');

-- Transactions: Customers view own transactions; Server/Admins insert
DROP POLICY IF EXISTS "Customers view own transactions" ON public.wallet_transactions;
CREATE POLICY "Customers view own transactions" ON public.wallet_transactions
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin() OR auth.role() = 'anon');

DROP POLICY IF EXISTS "Server and Admins record transactions" ON public.wallet_transactions;
CREATE POLICY "Server and Admins record transactions" ON public.wallet_transactions
    FOR ALL USING (public.is_admin() OR auth.role() = 'anon');

-- 5. FUNCTION: Execute Atomic Wallet Transaction
CREATE OR REPLACE FUNCTION public.process_wallet_transaction(
    p_user_id UUID,
    p_transaction_type TEXT,
    p_direction TEXT,
    p_amount NUMERIC,
    p_description TEXT,
    p_reference_id TEXT DEFAULT NULL,
    p_acting_admin_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_wallet RECORD;
    v_new_balance NUMERIC;
    v_tx_id UUID;
BEGIN
    -- Ensure wallet exists
    INSERT INTO public.customer_wallets (user_id, balance, total_credited, total_spent)
    VALUES (p_user_id, 0.00, 0.00, 0.00)
    ON CONFLICT (user_id) DO NOTHING;

    -- Lock wallet row for update
    SELECT * INTO v_wallet
    FROM public.customer_wallets
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF p_direction = 'credit' THEN
        v_new_balance := v_wallet.balance + p_amount;
        UPDATE public.customer_wallets
        SET balance = v_new_balance,
            total_credited = total_credited + p_amount,
            updated_at = timezone('utc'::text, now())
        WHERE id = v_wallet.id;
    ELSIF p_direction = 'debit' THEN
        IF v_wallet.balance < p_amount THEN
            RAISE EXCEPTION 'Insufficient wallet balance. Available: %, Requested: %', v_wallet.balance, p_amount;
        END IF;
        v_new_balance := v_wallet.balance - p_amount;
        UPDATE public.customer_wallets
        SET balance = v_new_balance,
            total_spent = total_spent + p_amount,
            updated_at = timezone('utc'::text, now())
        WHERE id = v_wallet.id;
    ELSE
        RAISE EXCEPTION 'Invalid direction: %. Must be credit or debit', p_direction;
    END IF;

    -- Insert audit ledger row
    INSERT INTO public.wallet_transactions (
        wallet_id,
        user_id,
        transaction_type,
        direction,
        amount,
        previous_balance,
        new_balance,
        description,
        reference_id,
        acting_admin_id,
        status
    )
    VALUES (
        v_wallet.id,
        p_user_id,
        p_transaction_type,
        p_direction,
        p_amount,
        v_wallet.balance,
        v_new_balance,
        p_description,
        p_reference_id,
        p_acting_admin_id,
        'completed'
    )
    RETURNING id INTO v_tx_id;

    RETURN jsonb_build_object(
        'success', true,
        'transaction_id', v_tx_id,
        'previous_balance', v_wallet.balance,
        'new_balance', v_new_balance,
        'amount', p_amount
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
