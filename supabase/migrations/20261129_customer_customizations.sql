-- =====================================================================
-- PRINTREVE PHASE 4: CUSTOMER 3D CUSTOMIZATIONS & SAVED DESIGNS
-- Migration: 20261129_customer_customizations.sql
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.customer_customizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
    name TEXT NOT NULL DEFAULT 'Custom Garment Design',
    garment_category TEXT NOT NULL, -- 't-shirts' | 'hoodies' | 'caps'
    color_name TEXT NOT NULL DEFAULT 'Warm Ivory',
    color_hex TEXT NOT NULL DEFAULT '#F7F5F0',
    size TEXT DEFAULT 'L',
    artwork_url TEXT,
    artwork_name TEXT,
    artwork_placement JSONB DEFAULT '{}'::jsonb,
    text_elements JSONB DEFAULT '[]'::jsonb,
    print_technique TEXT DEFAULT 'dtf',
    customization_config JSONB NOT NULL DEFAULT '{}'::jsonb,
    preview_image_url TEXT,
    unit_price NUMERIC(10,2) DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for lightning fast customer lookup
CREATE INDEX IF NOT EXISTS idx_customizations_user_id ON public.customer_customizations(user_id);
CREATE INDEX IF NOT EXISTS idx_customizations_category ON public.customer_customizations(garment_category);
CREATE INDEX IF NOT EXISTS idx_customizations_created_at ON public.customer_customizations(created_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE public.customer_customizations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if re-running
DROP POLICY IF EXISTS "Users can view their own saved designs" ON public.customer_customizations;
DROP POLICY IF EXISTS "Users can create their own saved designs" ON public.customer_customizations;
DROP POLICY IF EXISTS "Users can update their own saved designs" ON public.customer_customizations;
DROP POLICY IF EXISTS "Users can delete their own saved designs" ON public.customer_customizations;
DROP POLICY IF EXISTS "Admins can view all saved designs" ON public.customer_customizations;

-- 1. Customers can view ONLY their own saved designs
CREATE POLICY "Users can view their own saved designs"
ON public.customer_customizations
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 2. Customers can create saved designs with their own user_id
CREATE POLICY "Users can create their own saved designs"
ON public.customer_customizations
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 3. Customers can update ONLY their own saved designs
CREATE POLICY "Users can update their own saved designs"
ON public.customer_customizations
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- 4. Customers can delete ONLY their own saved designs
CREATE POLICY "Users can delete their own saved designs"
ON public.customer_customizations
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- 5. Administrators can view designs for manufacturing and order fulfillment
CREATE POLICY "Admins can view all saved designs"
ON public.customer_customizations
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    )
);
