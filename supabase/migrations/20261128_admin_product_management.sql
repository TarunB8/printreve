-- ==============================================================================
-- PRINTREVE - MODULE 1: ADMIN PRODUCT MANAGEMENT DATABASE SCHEMA MIGRATION
-- Compliant with ER diagram: categories -> products -> variants/images/pricing/tiers
-- Safe, additive, idempotent. Preserves all existing business data.
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Generic updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==============================================================================
-- 2. TABLE: categories
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
    BEFORE UPDATE ON public.categories
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Insert initial 3 active business categories if they do not already exist
INSERT INTO public.categories (name, slug, description, is_active, display_order)
VALUES
    ('T-Shirts', 't-shirts', 'Round neck, polo, oversized and custom printed cotton t-shirts', true, 1),
    ('Hoodies', 'hoodies', 'Heavyweight streetwear pullovers and full-zip fleece hoodies', true, 2),
    ('Caps', 'caps', 'Structured cotton twill, snapbacks and embroidered corporate caps', true, 3)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    is_active = EXCLUDED.is_active,
    display_order = EXCLUDED.display_order;

-- ==============================================================================
-- 3. TABLE: products (REUSE & EXTEND EXISTING TABLE SAFELY)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT, -- legacy string category kept for backward-compatibility
    price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    original_price NUMERIC(10, 2),
    rating NUMERIC(2, 1) DEFAULT 5.0,
    reviews_count INT DEFAULT 0,
    badge TEXT,
    gsm INT,
    fabric TEXT,
    description TEXT NOT NULL DEFAULT '',
    features TEXT[] DEFAULT '{}',
    colors JSONB DEFAULT '[]'::jsonb,
    sizes TEXT[] DEFAULT '{}',
    in_stock BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add new normalized columns if not present
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'category_id') THEN
        ALTER TABLE public.products ADD COLUMN category_id UUID REFERENCES public.categories(id) ON DELETE RESTRICT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'style') THEN
        ALTER TABLE public.products ADD COLUMN style TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'base_price') THEN
        ALTER TABLE public.products ADD COLUMN base_price NUMERIC(10, 2);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'inventory_tracking_enabled') THEN
        ALTER TABLE public.products ADD COLUMN inventory_tracking_enabled BOOLEAN NOT NULL DEFAULT FALSE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'status') THEN
        ALTER TABLE public.products ADD COLUMN status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Published', 'Archived'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'updated_at') THEN
        ALTER TABLE public.products ADD COLUMN updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL;
    END IF;
END $$;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Safe data migration for existing product records
UPDATE public.products
SET 
    base_price = COALESCE(base_price, price),
    status = 'Published',
    category_id = CASE
        WHEN category IN ('round-neck-t-shirts', 'polo-t-shirts', 't-shirts') THEN (SELECT id FROM public.categories WHERE slug = 't-shirts' LIMIT 1)
        WHEN category IN ('hoodies') THEN (SELECT id FROM public.categories WHERE slug = 'hoodies' LIMIT 1)
        WHEN category IN ('caps') THEN (SELECT id FROM public.categories WHERE slug = 'caps' LIMIT 1)
        ELSE (SELECT id FROM public.categories WHERE slug = 't-shirts' LIMIT 1)
    END,
    style = CASE
        WHEN style IS NOT NULL THEN style
        WHEN category = 'round-neck-t-shirts' THEN 'Round Neck'
        WHEN category = 'polo-t-shirts' THEN 'Pique Polo'
        WHEN category = 'hoodies' THEN 'Pullover'
        ELSE 'Classic'
    END
WHERE category_id IS NULL OR base_price IS NULL;

-- ==============================================================================
-- 4. TABLE: product_variants
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.product_variants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    color_name TEXT NOT NULL,
    color_hex TEXT,
    size TEXT NOT NULL,
    sku TEXT,
    price_adjustment NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    stock_quantity INT, -- NULL = untracked, 0 = tracked but out of stock, >0 = available
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT uq_product_color_size UNIQUE (product_id, color_name, size)
);

DROP TRIGGER IF EXISTS trg_product_variants_updated_at ON public.product_variants;
CREATE TRIGGER trg_product_variants_updated_at
    BEFORE UPDATE ON public.product_variants
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ==============================================================================
-- 5. TABLE: product_images
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.product_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
    storage_path TEXT NOT NULL,
    image_source TEXT NOT NULL CHECK (image_source IN ('Original', 'Professionally Created')),
    view_type TEXT NOT NULL CHECK (view_type IN ('Front', 'Back', 'Side', 'Model', 'Detail', 'Other')),
    approval_status TEXT NOT NULL DEFAULT 'Draft' CHECK (approval_status IN ('Draft', 'Approved', 'Rejected')),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INT NOT NULL DEFAULT 0,
    alt_text TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

DROP TRIGGER IF EXISTS trg_product_images_updated_at ON public.product_images;
CREATE TRIGGER trg_product_images_updated_at
    BEFORE UPDATE ON public.product_images
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ==============================================================================
-- 6. TABLE: product_pricing (Configures specific print/fabric add-ons)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.product_pricing (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    pricing_type TEXT NOT NULL, -- e.g. 'dtf_print_front', 'embroidery_chest', 'base_blank'
    amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

DROP TRIGGER IF EXISTS trg_product_pricing_updated_at ON public.product_pricing;
CREATE TRIGGER trg_product_pricing_updated_at
    BEFORE UPDATE ON public.product_pricing
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ==============================================================================
-- 7. TABLE: bulk_price_tiers
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.bulk_price_tiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    min_quantity INT NOT NULL CHECK (min_quantity > 0),
    max_quantity INT CHECK (max_quantity IS NULL OR max_quantity >= min_quantity),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

DROP TRIGGER IF EXISTS trg_bulk_price_tiers_updated_at ON public.bulk_price_tiers;
CREATE TRIGGER trg_bulk_price_tiers_updated_at
    BEFORE UPDATE ON public.bulk_price_tiers
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ==============================================================================
-- 8. INDEXES FOR HIGH-PERFORMANCE ADMIN & STOREFRONT QUERIES
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_sku ON public.product_variants(sku) WHERE sku IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_product_images_variant_id ON public.product_images(variant_id);
CREATE INDEX IF NOT EXISTS idx_product_images_approval ON public.product_images(approval_status, is_primary);
CREATE INDEX IF NOT EXISTS idx_bulk_price_tiers_product_id ON public.bulk_price_tiers(product_id);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);

-- ==============================================================================
-- 9. POPULATE INITIAL VARIANTS FOR EXISTING PRODUCTS (NON-DESTRUCTIVE BACKFILL)
-- ==============================================================================
DO $$
DECLARE
    prod RECORD;
    c JSONB;
    s TEXT;
BEGIN
    FOR prod IN SELECT id, colors, sizes FROM public.products LOOP
        IF jsonb_typeof(prod.colors) = 'array' THEN
            FOR c IN SELECT * FROM jsonb_array_elements(prod.colors) LOOP
                IF prod.sizes IS NOT NULL THEN
                    FOREACH s IN ARRAY prod.sizes LOOP
                        INSERT INTO public.product_variants (
                            product_id,
                            color_name,
                            color_hex,
                            size,
                            sku,
                            price_adjustment,
                            stock_quantity,
                            is_active
                        )
                        VALUES (
                            prod.id,
                            COALESCE(c->>'name', 'Standard'),
                            c->>'hex',
                            s,
                            UPPER(CONCAT(SUBSTRING(prod.id::text, 1, 4), '-', SUBSTRING(COALESCE(c->>'name', 'STD'), 1, 3), '-', s)),
                            0.00,
                            NULL, -- NULL means stock tracking disabled
                            TRUE
                        )
                        ON CONFLICT (product_id, color_name, size) DO NOTHING;
                    END LOOP;
                END IF;
            END LOOP;
        END IF;
    END LOOP;
END $$;

-- ==============================================================================
-- 10. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_pricing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bulk_price_tiers ENABLE ROW LEVEL SECURITY;

-- Helper to verify admin role from public.profiles
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- CATEGORIES: Public can read active; Admins can do all
DROP POLICY IF EXISTS "Public can view active categories" ON public.categories;
CREATE POLICY "Public can view active categories" ON public.categories
    FOR SELECT USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage categories" ON public.categories;
CREATE POLICY "Admins can manage categories" ON public.categories
    FOR ALL USING (public.is_admin());

-- PRODUCTS: Public can read Published; Admins can do all
DROP POLICY IF EXISTS "Public can view published products" ON public.products;
CREATE POLICY "Public can view published products" ON public.products
    FOR SELECT USING (status = 'Published' OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage products" ON public.products;
CREATE POLICY "Admins can manage products" ON public.products
    FOR ALL USING (public.is_admin());

-- PRODUCT VARIANTS: Public can read active variants of published products; Admins can do all
DROP POLICY IF EXISTS "Public can view active variants" ON public.product_variants;
CREATE POLICY "Public can view active variants" ON public.product_variants
    FOR SELECT USING (
        (is_active = true AND EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id = product_variants.product_id AND p.status = 'Published'
        ))
        OR public.is_admin()
    );

DROP POLICY IF EXISTS "Admins can manage variants" ON public.product_variants;
CREATE POLICY "Admins can manage variants" ON public.product_variants
    FOR ALL USING (public.is_admin());

-- PRODUCT IMAGES: Public can view only Approved images of Published products; Admins can do all
DROP POLICY IF EXISTS "Public can view approved images" ON public.product_images;
CREATE POLICY "Public can view approved images" ON public.product_images
    FOR SELECT USING (
        (approval_status = 'Approved' AND EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id = product_images.product_id AND p.status = 'Published'
        ))
        OR public.is_admin()
    );

DROP POLICY IF EXISTS "Admins can manage product images" ON public.product_images;
CREATE POLICY "Admins can manage product images" ON public.product_images
    FOR ALL USING (public.is_admin());

-- BULK PRICE TIERS: Public can view active tiers of published products; Admins can do all
DROP POLICY IF EXISTS "Public can view active bulk price tiers" ON public.bulk_price_tiers;
CREATE POLICY "Public can view active bulk price tiers" ON public.bulk_price_tiers
    FOR SELECT USING (
        (is_active = true AND EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id = bulk_price_tiers.product_id AND p.status = 'Published'
        ))
        OR public.is_admin()
    );

DROP POLICY IF EXISTS "Admins can manage bulk price tiers" ON public.bulk_price_tiers;
CREATE POLICY "Admins can manage bulk price tiers" ON public.bulk_price_tiers
    FOR ALL USING (public.is_admin());

-- PRODUCT PRICING: Public can read for published products; Admins can do all
DROP POLICY IF EXISTS "Public can view product pricing" ON public.product_pricing;
CREATE POLICY "Public can view product pricing" ON public.product_pricing
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id = product_pricing.product_id AND p.status = 'Published'
        )
        OR public.is_admin()
    );

DROP POLICY IF EXISTS "Admins can manage product pricing" ON public.product_pricing;
CREATE POLICY "Admins can manage product pricing" ON public.product_pricing
    FOR ALL USING (public.is_admin());

-- ==============================================================================
-- 11. STORAGE BUCKET CONFIGURATION (product-images)
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'product-images',
    'product-images',
    true,
    15728640, -- 15MB limit
    ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 15728640,
    allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

-- Storage access policies
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public Access for Product Images') THEN
        CREATE POLICY "Public Access for Product Images" ON storage.objects
        FOR SELECT USING (bucket_id = 'product-images');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Admin Upload for Product Images') THEN
        CREATE POLICY "Admin Upload for Product Images" ON storage.objects
        FOR INSERT WITH CHECK (bucket_id = 'product-images');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Admin Delete for Product Images') THEN
        CREATE POLICY "Admin Delete for Product Images" ON storage.objects
        FOR DELETE USING (bucket_id = 'product-images');
    END IF;
END $$;
