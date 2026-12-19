-- Non-destructive migration for PrintReve Bulk Pricing Engine & Expanded Apparel Catalog
-- Safe to run multiple times; preserves all existing products, tiers, orders, and users.

-- 1. Enhance bulk_price_tiers for optional variant-level & time-bound pricing
ALTER TABLE public.bulk_price_tiers
  ADD COLUMN IF NOT EXISTS variant_id uuid NULL,
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_from timestamptz NULL,
  ADD COLUMN IF NOT EXISTS effective_to timestamptz NULL;

CREATE INDEX IF NOT EXISTS idx_bulk_price_tiers_product_qty
  ON public.bulk_price_tiers (product_id, min_quantity);

-- 2. Enhance products with structured textile, collection & manufacturing attributes
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS subcategory text NULL,
  ADD COLUMN IF NOT EXISTS collection_name text NULL,
  ADD COLUMN IF NOT EXISTS fabric_composition text NULL,
  ADD COLUMN IF NOT EXISTS fabric_finish text NULL,
  ADD COLUMN IF NOT EXISTS intended_usage text NULL,
  ADD COLUMN IF NOT EXISTS display_order integer NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS printing_compatibility text[] DEFAULT ARRAY['DTF', 'Screen Print', 'Embroidery'],
  ADD COLUMN IF NOT EXISTS min_order_quantity integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS production_days text NULL;

CREATE INDEX IF NOT EXISTS idx_products_gsm_order
  ON public.products (gsm, display_order);

-- 3. Admin-configurable storefront settings (announcement bar, featured highlights)
CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.site_settings (key, value)
VALUES (
  'announcement_bar',
  '{"enabled": true, "primary": "Custom T-Shirts & Hoodies for Teams, Events & Brands", "secondary": "Volume Pricing from 5+ Pieces · Digital Proof Before Printing"}'::jsonb
)
ON CONFLICT (key) DO NOTHING;

-- 4. Structured GSM-based Draft catalog collections (unpublished until admin approves)
INSERT INTO public.products (
  name, slug, description, category, subcategory, collection_name, base_price,
  fabric_type, fabric_composition, fabric_finish, intended_usage, gsm, fit, min_order_quantity, display_order,
  status, is_published, sizes, colors
)
VALUES
  ('Essential 160 GSM Round Neck Tee (Draft)', 'essential-160-gsm-round-neck-draft', 'Lightweight 160 GSM cotton round-neck T-shirt suited for events and high-volume runs.', 't-shirts', 'round-neck', 'Essential Collection', 299, 'Cotton', '100% Cotton', 'Soft Wash', 'Events & Promotional', 160, 'Regular Fit', 1, 10, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Ivory","hex":"#F4F1EA"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Classic 180 GSM Round Neck Tee (Draft)', 'classic-180-gsm-round-neck-draft', 'Everyday 180 GSM cotton round-neck T-shirt for teams and custom merch.', 't-shirts', 'round-neck', 'Classic Collection', 349, 'Cotton', '100% Cotton', 'Bio-Washed', 'Daily Wear & Teams', 180, 'Regular Fit', 1, 20, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Ivory","hex":"#F4F1EA"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Comfort 200 GSM Round Neck Tee (Draft)', 'comfort-200-gsm-round-neck-draft', 'Balanced 200 GSM cotton blend round-neck tee with structured drape.', 't-shirts', 'round-neck', 'Comfort Collection', 399, 'Cotton Blend', 'Cotton / Poly Blend', 'Pre-Shrunk', 'Corporate & Clubs', 200, 'Regular Fit', 1, 30, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Ivory","hex":"#F4F1EA"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Premium 220 GSM Combed Round Neck Tee (Draft)', 'premium-220-gsm-round-neck-draft', '220 GSM combed cotton round-neck T-shirt with smooth print surface.', 't-shirts', 'round-neck', 'Premium Collection', 449, 'Combed Cotton', '100% Combed Cotton', 'Bio-Washed Enzyme', 'Brand Merch', 220, 'Regular Fit', 1, 40, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Ivory","hex":"#F4F1EA"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Signature 250 GSM Heavy Round Neck Tee (Draft)', 'signature-250-gsm-round-neck-draft', '250 GSM heavyweight cotton round-neck T-shirt for premium retail drops.', 't-shirts', 'round-neck', 'Signature Collection', 529, 'Heavyweight Cotton', '100% Combed Cotton', 'Super Combed', 'Retail & Premium Merch', 250, 'Regular Fit', 1, 50, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Ivory","hex":"#F4F1EA"}]'::jsonb),
  ('Essential 160 GSM V-Neck Tee (Draft)', 'essential-160-gsm-v-neck-draft', 'Lightweight 160 GSM cotton V-neck T-shirt with ribbed V-collar.', 't-shirts', 'v-neck', 'Essential Collection', 319, 'Cotton', '100% Cotton', 'Soft Wash', 'Events & Casual', 160, 'Regular Fit', 1, 10, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Charcoal","hex":"#27272A"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Classic 180 GSM V-Neck Tee (Draft)', 'classic-180-gsm-v-neck-draft', '180 GSM cotton V-neck T-shirt for everyday wear and custom branding.', 't-shirts', 'v-neck', 'Classic Collection', 369, 'Cotton', '100% Cotton', 'Bio-Washed', 'Teams & Daily Wear', 180, 'Regular Fit', 1, 20, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Charcoal","hex":"#27272A"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Comfort 200 GSM V-Neck Tee (Draft)', 'comfort-200-gsm-v-neck-draft', '200 GSM cotton blend V-neck T-shirt with clean silhouette.', 't-shirts', 'v-neck', 'Comfort Collection', 419, 'Cotton Blend', 'Cotton / Poly Blend', 'Pre-Shrunk', 'Corporate & Hospitality', 200, 'Regular Fit', 1, 30, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Charcoal","hex":"#27272A"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Premium 220 GSM Combed V-Neck Tee (Draft)', 'premium-220-gsm-v-neck-draft', '220 GSM combed cotton V-neck T-shirt with crisp collar finish.', 't-shirts', 'v-neck', 'Premium Collection', 469, 'Combed Cotton', '100% Combed Cotton', 'Bio-Washed Enzyme', 'Brand Merch', 220, 'Slim Fit', 1, 40, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Charcoal","hex":"#27272A"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Signature 250 GSM Heavy V-Neck Tee (Draft)', 'signature-250-gsm-v-neck-draft', '250 GSM heavyweight cotton V-neck T-shirt for premium collections.', 't-shirts', 'v-neck', 'Signature Collection', 549, 'Heavyweight Cotton', '100% Combed Cotton', 'Super Combed', 'Retail & Signature', 250, 'Regular Fit', 1, 50, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Charcoal","hex":"#27272A"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Essential 180 GSM Oversized Tee (Draft)', 'essential-180-gsm-oversized-draft', '180 GSM relaxed drop-shoulder cotton oversized T-shirt.', 't-shirts', 'oversized', 'Essential Collection', 429, 'Cotton', '100% Cotton', 'Bio-Washed', 'Streetwear & College Fests', 180, 'Oversized Fit', 1, 10, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Ivory","hex":"#F4F1EA"}]'::jsonb),
  ('Classic 220 GSM Oversized Tee (Draft)', 'classic-220-gsm-oversized-draft', '220 GSM cotton oversized streetwear tee with structured shoulders.', 't-shirts', 'oversized', 'Classic Collection', 489, 'Cotton', '100% Cotton', 'Bio-Washed', 'Streetwear & Creators', 220, 'Oversized Fit', 1, 20, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Ivory","hex":"#F4F1EA"}]'::jsonb),
  ('Premium 240 GSM Combed Oversized Tee (Draft)', 'premium-240-gsm-oversized-draft', '240 GSM combed cotton oversized T-shirt built for vibrant DTF prints.', 't-shirts', 'oversized', 'Premium Collection', 549, 'Combed Cotton', '100% Combed Cotton', 'Enzyme Wash', 'Brand Drops', 240, 'Oversized Fit', 1, 30, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Ivory","hex":"#F4F1EA"}]'::jsonb),
  ('Heavyweight 250 GSM Oversized Tee (Draft)', 'heavyweight-250-gsm-oversized-draft', '250 GSM heavyweight cotton oversized tee with thick rib collar.', 't-shirts', 'oversized', 'Heavyweight Collection', 599, 'Heavyweight Cotton', '100% Cotton', 'Pre-Shrunk', 'Streetwear Brands', 250, 'Oversized Fit', 1, 40, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Ivory","hex":"#F4F1EA"}]'::jsonb),
  ('Signature 280 GSM Oversized Tee (Draft)', 'signature-280-gsm-oversized-draft', '280 GSM heavyweight cotton boxy drop-shoulder tee.', 't-shirts', 'oversized', 'Signature Collection', 679, 'Heavyweight Cotton', '100% Cotton', 'Heavy Enzyme Wash', 'Luxury Streetwear', 280, 'Drop Shoulder', 1, 50, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Ivory","hex":"#F4F1EA"}]'::jsonb),
  ('Ultra Heavyweight 300 GSM French Terry Oversized Tee (Draft)', 'ultra-300-gsm-oversized-draft', '300 GSM French terry oversized T-shirt for structured editorial silhouettes.', 't-shirts', 'oversized', 'Ultra Heavyweight', 749, 'French Terry Cotton', '100% Cotton French Terry', 'Combed Terry', 'Premium Capsule Drops', 300, 'Oversized Fit', 1, 60, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Ivory","hex":"#F4F1EA"}]'::jsonb)
ON CONFLICT (slug) DO NOTHING;

-- 5. Search Optimization (pg_trgm) & Privacy-Conscious Search Analytics
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_products_name_trgm
  ON public.products USING gin (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_products_slug_trgm
  ON public.products USING gin (slug gin_trgm_ops);

CREATE TABLE IF NOT EXISTS public.search_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query_term text NULL,
  result_count integer NOT NULL DEFAULT 0,
  clicked_slug text NULL,
  clicked_category text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_search_analytics_created
  ON public.search_analytics (created_at DESC);
