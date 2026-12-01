-- =====================================================================
-- PRINTREVE PHASE 5: CUSTOMER SHOPPING CART PERSISTENCE
-- Migration: 20261129_customer_carts.sql
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.customer_carts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for instant customer lookup
CREATE INDEX IF NOT EXISTS idx_customer_carts_user_id ON public.customer_carts(user_id);

-- Enable Row Level Security (RLS)
ALTER TABLE public.customer_carts ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if re-running
DROP POLICY IF EXISTS "Users can view their own cart" ON public.customer_carts;
DROP POLICY IF EXISTS "Users can insert their own cart" ON public.customer_carts;
DROP POLICY IF EXISTS "Users can update their own cart" ON public.customer_carts;
DROP POLICY IF EXISTS "Users can delete their own cart" ON public.customer_carts;

-- 1. Customers can view ONLY their own cart
CREATE POLICY "Users can view their own cart"
ON public.customer_carts
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 2. Customers can create their own cart
CREATE POLICY "Users can insert their own cart"
ON public.customer_carts
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 3. Customers can update ONLY their own cart
CREATE POLICY "Users can update their own cart"
ON public.customer_carts
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- 4. Customers can delete ONLY their own cart
CREATE POLICY "Users can delete their own cart"
ON public.customer_carts
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
