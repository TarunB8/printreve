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

-- 2. Enhance products with structured textile & manufacturing attributes
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS subcategory text NULL,
  ADD COLUMN IF NOT EXISTS fabric_composition text NULL,
  ADD COLUMN IF NOT EXISTS printing_compatibility text[] DEFAULT ARRAY['DTF', 'Screen Print', 'Embroidery'],
  ADD COLUMN IF NOT EXISTS min_order_quantity integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS production_days text NULL;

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

-- 4. Draft catalog templates for expanded T-Shirt & Hoodie subcategories (unpublished until admin approves)
INSERT INTO public.products (
  name, slug, description, category, subcategory, base_price,
  fabric_type, fabric_composition, gsm, fit, min_order_quantity,
  status, is_published, sizes, colors
)
VALUES
  ('Classic Round Neck Cotton Tee (Template)', 'classic-round-neck-cotton-tee-template', '180 GSM bio-washed combed cotton round-neck T-shirt for everyday wear and events.', 't-shirts', 'round-neck', 399, 'Bio-Washed Combed Cotton', '100% Cotton', 180, 'Regular Fit', 1, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Ivory","hex":"#F4F1EA"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Oversized Streetwear Tee (Template)', 'oversized-streetwear-tee-template', '240 GSM heavyweight drop-shoulder oversized T-shirt built for bold DTF prints.', 't-shirts', 'oversized', 549, 'Heavyweight French Terry Cotton', '100% Cotton', 240, 'Oversized Fit', 1, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Ivory","hex":"#F4F1EA"}]'::jsonb),
  ('Corporate Pique Polo T-Shirt (Template)', 'corporate-pique-polo-tee-template', '220 GSM cotton-rich pique knit polo ideal for corporate teams and employee uniforms.', 't-shirts', 'polo', 529, 'Matte Pique Knit', '100% Combed Cotton', 220, 'Regular Fit', 5, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Navy","hex":"#1E293B"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Full Sleeve Combed Tee (Template)', 'full-sleeve-combed-tee-template', '190 GSM soft combed cotton full-sleeve T-shirt with ribbed cuffs.', 't-shirts', 'full-sleeve', 469, 'Combed Cotton', '100% Cotton', 190, 'Regular Fit', 1, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Ivory","hex":"#F4F1EA"}]'::jsonb),
  ('V-Neck Everyday Cotton Tee (Template)', 'v-neck-everyday-cotton-tee-template', '180 GSM soft cotton V-neck tee for casual and promotional branding.', 't-shirts', 'v-neck', 399, 'Combed Cotton', '100% Cotton', 180, 'Regular Fit', 5, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Ivory","hex":"#F4F1EA"}]'::jsonb),
  ('Sports & Dry-Fit Polyester Tee (Template)', 'sports-dry-fit-polyester-tee-template', '160 GSM moisture-wicking micro-mesh dry-fit T-shirt for marathons and sports teams.', 't-shirts', 'sports', 329, 'Micro-Mesh Dry-Fit', '100% Polyester', 160, 'Athletic Fit', 10, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Navy","hex":"#1E293B"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Budget Promotional Event Tee (Template)', 'budget-promotional-event-tee-template', '160 GSM lightweight cotton-blend T-shirt tailored for large college fests and campaigns.', 't-shirts', 'promotional', 249, 'Lightweight Cotton Blend', 'Cotton / Poly Blend', 160, 'Regular Fit', 25, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Ivory","hex":"#F4F1EA"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Classic Pullover Fleece Hoodie (Template)', 'classic-pullover-fleece-hoodie-template', '320 GSM brushed cotton fleece pullover hoodie with kangaroo pocket.', 'hoodies', 'pullover', 899, 'Brushed Cotton Fleece', '80% Cotton / 20% Polyester', 320, 'Regular Fit', 1, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Charcoal","hex":"#27272A"},{"name":"Navy","hex":"#1E293B"}]'::jsonb),
  ('Oversized Heavyweight Hoodie (Template)', 'oversized-heavyweight-hoodie-template', '380 GSM heavyweight drop-shoulder fleece hoodie for brands and winter drops.', 'hoodies', 'oversized', 1149, 'Heavyweight Fleece', '100% Cotton Fleece', 380, 'Oversized Fit', 1, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Sand","hex":"#D6CFC2"},{"name":"Charcoal","hex":"#27272A"}]'::jsonb),
  ('Full Zip-Up Fleece Hoodie (Template)', 'full-zip-up-fleece-hoodie-template', '340 GSM brushed fleece zip-up hoodie with metal zipper for corporate and team kits.', 'hoodies', 'zip-up', 999, 'Brushed Cotton Fleece', '80% Cotton / 20% Polyester', 340, 'Regular Fit', 5, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Navy","hex":"#1E293B"},{"name":"Charcoal","hex":"#27272A"}]'::jsonb),
  ('Essential V-Neck Cotton Tee (Template)', 'essential-v-neck-cotton-tee-template', 'Soft combed cotton V-neck T-shirt with clean ribbed V-collar.', 't-shirts', 'v-neck', 419, 'Combed Cotton', '100% Cotton', 180, 'Regular Fit', 1, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Charcoal","hex":"#27272A"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Slim Fit V-Neck Tee (Template)', 'slim-fit-v-neck-tee-template', 'Tailored slim-fit V-neck T-shirt for modern everyday wear and custom branding.', 't-shirts', 'v-neck', 449, 'Combed Cotton', '100% Cotton', 190, 'Slim Fit', 5, 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Charcoal","hex":"#27272A"},{"name":"Black","hex":"#171717"}]'::jsonb)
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
