-- ==============================================================================
-- PRINTREVE - COMPLETE PRODUCTION SUPABASE DATABASE SCHEMA & RLS POLICIES
-- Copy and paste this ENTIRE script into the Supabase Dashboard -> SQL Editor
-- and click "RUN" (Ctrl+Enter or Cmd+Enter).
-- ==============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. USER PROFILES TABLE (Linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255),
    full_name VARCHAR(255),
    phone VARCHAR(50),
    role VARCHAR(30) DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    shipping_address JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Backfill any existing users from auth.users into public.profiles
INSERT INTO public.profiles (id, email, full_name, role)
SELECT 
    id, 
    email, 
    COALESCE(raw_user_meta_data->>'full_name', split_part(COALESCE(email, 'user'), '@', 1)), 
    COALESCE(raw_user_meta_data->>'role', 'customer')
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- Trigger function to automatically create a profile whenever a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, phone, role)
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'full_name', split_part(COALESCE(new.email, 'user'), '@', 1)),
        COALESCE(new.raw_user_meta_data->>'phone', ''),
        COALESCE(new.raw_user_meta_data->>'role', 'customer')
    )
    ON CONFLICT (id) DO UPDATE SET
        email = COALESCE(EXCLUDED.email, profiles.email),
        full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), profiles.full_name),
        phone = COALESCE(NULLIF(EXCLUDED.phone, ''), profiles.phone);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger cleanly
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(120) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('round-neck-t-shirts', 'polo-t-shirts', 'hoodies')),
    price NUMERIC(10, 2) NOT NULL,
    original_price NUMERIC(10, 2),
    rating NUMERIC(2, 1) DEFAULT 4.9,
    reviews_count INT DEFAULT 42,
    badge VARCHAR(50),
    gsm INT,
    fabric VARCHAR(100),
    description TEXT NOT NULL,
    features TEXT[] DEFAULT '{}',
    colors JSONB NOT NULL DEFAULT '[]'::jsonb,
    sizes TEXT[] NOT NULL DEFAULT '{"S", "M", "L", "XL", "XXL"}',
    in_stock BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number VARCHAR(30) UNIQUE NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(50) NOT NULL,
    shipping_address JSONB NOT NULL,
    items JSONB NOT NULL,
    subtotal NUMERIC(10, 2) NOT NULL,
    discount NUMERIC(10, 2) DEFAULT 0.00,
    shipping_fee NUMERIC(10, 2) DEFAULT 0.00,
    total_amount NUMERIC(10, 2) NOT NULL,
    payment_method VARCHAR(50) DEFAULT 'partial_cod',
    payment_status VARCHAR(50) DEFAULT 'advance_paid',
    order_status VARCHAR(50) DEFAULT 'awaiting_design_confirmation',
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. BULK QUOTES TABLE
CREATE TABLE IF NOT EXISTS public.bulk_quotes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    quote_number VARCHAR(30) UNIQUE NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    contact_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    product_category VARCHAR(100) NOT NULL,
    quantity INT NOT NULL,
    customization_type VARCHAR(100),
    notes TEXT,
    status VARCHAR(50) DEFAULT 'new',
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. PRICING TIERS TABLE
CREATE TABLE IF NOT EXISTS public.pricing_tiers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category VARCHAR(50) NOT NULL CHECK (category IN ('round-neck-t-shirts', 'polo-t-shirts', 'hoodies')),
    min_qty INT NOT NULL,
    max_qty INT,
    price_per_piece NUMERIC(10, 2) NOT NULL,
    tier_label VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Seed pricing tiers
INSERT INTO public.pricing_tiers (category, min_qty, max_qty, price_per_piece, tier_label)
VALUES 
  ('round-neck-t-shirts', 1, 4, 550.00, '1–4 pieces'),
  ('round-neck-t-shirts', 5, 5, 500.00, '5 pieces'),
  ('round-neck-t-shirts', 6, 10, 475.00, '6–10 pieces'),
  ('round-neck-t-shirts', 11, 25, 450.00, '11–25 pieces'),
  ('round-neck-t-shirts', 26, 50, 420.00, '26–50 pieces'),
  ('round-neck-t-shirts', 51, 100, 390.00, '51–100 pieces'),
  ('round-neck-t-shirts', 101, NULL, 350.00, '100+ pieces'),
  ('polo-t-shirts', 1, 4, 650.00, '1–4 pieces'),
  ('polo-t-shirts', 5, 5, 600.00, '5 pieces'),
  ('polo-t-shirts', 6, 10, 560.00, '6–10 pieces'),
  ('polo-t-shirts', 11, 25, 520.00, '11–25 pieces'),
  ('polo-t-shirts', 26, 50, 480.00, '26–50 pieces'),
  ('polo-t-shirts', 51, 100, 440.00, '51–100 pieces'),
  ('polo-t-shirts', 101, NULL, 399.00, '100+ pieces'),
  ('hoodies', 1, 4, 1399.00, '1–4 pieces'),
  ('hoodies', 5, 5, 1299.00, '5 pieces'),
  ('hoodies', 6, 10, 1220.00, '6–10 pieces'),
  ('hoodies', 11, 25, 1150.00, '11–25 pieces'),
  ('hoodies', 26, 50, 1080.00, '26–50 pieces'),
  ('hoodies', 51, 100, 990.00, '51–100 pieces'),
  ('hoodies', 101, NULL, 899.00, '100+ pieces')
ON CONFLICT DO NOTHING;

-- 7. STORE SETTINGS & THEMES TABLE
CREATE TABLE IF NOT EXISTS public.store_settings (
    key VARCHAR(100) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Seed default settings
INSERT INTO public.store_settings (key, value)
VALUES 
  ('active_theme', '"default"'::jsonb),
  ('printing_charges', '{"front": {"dtf": 100, "screen": 60, "embroidery": 140}, "back": {"dtf": 100, "screen": 60, "embroidery": 140}}'::jsonb),
  ('online_discount', '100'::jsonb),
  ('announcement_bar', '{"enabled": true, "message": "Free Express Pan-India Shipping on Orders Above ₹999 | 100% Cotton Bio-Washed"}'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- 8. STORAGE BUCKETS CONFIGURATION
INSERT INTO storage.buckets (id, name, public)
VALUES 
    ('product-images', 'product-images', true),
    ('customer-designs', 'customer-designs', true),
    ('website-assets', 'website-assets', true),
    ('theme-assets', 'theme-assets', true),
    ('print-artworks', 'print-artworks', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 9. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bulk_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles Policies
DROP POLICY IF EXISTS "Public can read profiles" ON public.profiles;
CREATE POLICY "Public can read profiles" ON public.profiles
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id OR public.is_admin());

-- Products Policies (Public read, admin/anon full access)
DROP POLICY IF EXISTS "Public can view products" ON public.products;
CREATE POLICY "Public can view products" ON public.products
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow product management" ON public.products;
CREATE POLICY "Allow product management" ON public.products
    FOR ALL USING (true);

-- Orders Policies (Public insert, read, update)
DROP POLICY IF EXISTS "Public can view orders" ON public.orders;
CREATE POLICY "Public can view orders" ON public.orders
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can create orders" ON public.orders;
CREATE POLICY "Anyone can create orders" ON public.orders
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can update orders" ON public.orders;
CREATE POLICY "Anyone can update orders" ON public.orders
    FOR UPDATE USING (true);

-- Bulk Quotes Policies
DROP POLICY IF EXISTS "Public can view bulk quotes" ON public.bulk_quotes;
CREATE POLICY "Public can view bulk quotes" ON public.bulk_quotes
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can submit bulk quotes" ON public.bulk_quotes;
CREATE POLICY "Anyone can submit bulk quotes" ON public.bulk_quotes
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can update bulk quotes" ON public.bulk_quotes;
CREATE POLICY "Anyone can update bulk quotes" ON public.bulk_quotes
    FOR UPDATE USING (true);

-- Pricing Tiers & Settings Policies
DROP POLICY IF EXISTS "Public can view pricing tiers" ON public.pricing_tiers;
CREATE POLICY "Public can view pricing tiers" ON public.pricing_tiers
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can view settings" ON public.store_settings;
CREATE POLICY "Public can view settings" ON public.store_settings
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow settings update" ON public.store_settings;
CREATE POLICY "Allow settings update" ON public.store_settings
    FOR ALL USING (true);

-- Storage Objects Policies
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public Access for Product Images') THEN
        CREATE POLICY "Public Access for Product Images" ON storage.objects
        FOR SELECT USING (bucket_id IN ('product-images', 'customer-designs', 'website-assets', 'theme-assets', 'print-artworks'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public Upload for Storage Buckets') THEN
        CREATE POLICY "Public Upload for Storage Buckets" ON storage.objects
        FOR INSERT WITH CHECK (bucket_id IN ('product-images', 'customer-designs', 'website-assets', 'theme-assets', 'print-artworks'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public Update for Storage Buckets') THEN
        CREATE POLICY "Public Update for Storage Buckets" ON storage.objects
        FOR UPDATE USING (bucket_id IN ('product-images', 'customer-designs', 'website-assets', 'theme-assets', 'print-artworks'));
    END IF;
END $$;
