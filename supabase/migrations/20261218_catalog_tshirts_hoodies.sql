-- Non-destructive migration for PrintReve T-Shirts & Hoodies Storefront Redesign
-- 1. Ensure primary categories exist and are active
INSERT INTO categories (name, slug, description, is_active, display_order)
VALUES
  ('T-Shirts', 't-shirts', 'Custom printed round-neck, polo, oversized, full-sleeve, and sports T-shirts.', true, 1),
  ('Hoodies', 'hoodies', 'Custom printed pullover, fleece, heavyweight, oversized, and zip-up hoodies.', true, 2)
ON CONFLICT (slug) DO UPDATE SET
  is_active = true;

-- 2. Hide unsupported non-apparel categories without deleting existing records
UPDATE categories
SET is_active = false
WHERE lower(slug) LIKE '%cap%'
   OR lower(slug) LIKE '%mug%'
   OR lower(slug) LIKE '%bag%'
   OR lower(slug) LIKE '%tote%'
   OR lower(slug) LIKE '%accessor%';

-- Unpublish unsupported products without deleting records
UPDATE products
SET status = 'Archived', is_published = false
WHERE lower(coalesce(category, '')) LIKE '%cap%'
   OR lower(coalesce(slug, '')) LIKE '%cap%'
   OR lower(coalesce(category, '')) LIKE '%mug%'
   OR lower(coalesce(category, '')) LIKE '%tote%'
   OR lower(coalesce(category, '')) LIKE '%bag%';

-- 3. Insert Draft/Unpublished variety catalog templates for admin review & activation
-- (Remain Draft / is_published = false until approved with verified stock & pricing)
INSERT INTO products (name, slug, category, style, fabric, gsm, base_price, price, description, status, is_published, sizes, colors)
VALUES
  ('Regular Round-Neck Cotton T-Shirt', 'regular-round-neck-cotton-tshirt-template', 't-shirts', 'Regular Fit', '100% Cotton', 180, 399, 399, 'Everyday bio-washed round-neck cotton T-shirt suitable for custom DTF and screen printing.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"White","hex":"#FFFFFF"},{"name":"Navy","hex":"#1C2A4A"}]'::jsonb),
  ('Lightweight Promotional T-Shirt', 'lightweight-promotional-tshirt-template', 't-shirts', 'Regular Fit', '100% Cotton', 160, 299, 299, 'Lightweight promotional round-neck T-shirt designed for events, campaigns, and large giveaways.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"White","hex":"#FFFFFF"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Premium Combed Cotton T-Shirt', 'premium-combed-cotton-tshirt-template', 't-shirts', 'Regular Fit', '100% Combed Cotton', 200, 449, 449, 'Smooth-finish combed cotton T-shirt with soft hand-feel for crisp full-colour prints.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"White","hex":"#FFFFFF"}]'::jsonb),
  ('Heavyweight Crew T-Shirt', 'heavyweight-crew-tshirt-template', 't-shirts', 'Boxy Fit', '100% Combed Cotton', 240, 549, 549, 'Structured 240 GSM heavyweight T-shirt built for retail streetwear labels and creator merch.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Ivory","hex":"#F7F5F0"}]'::jsonb),
  ('Oversized Streetwear T-Shirt', 'oversized-streetwear-tshirt-template', 't-shirts', 'Oversized Fit', '100% French Terry Cotton', 240, 599, 599, 'Drop-shoulder oversized streetwear tee with wide chest and back canvas for bold prints.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Charcoal","hex":"#374151"}]'::jsonb),
  ('Classic Polo T-Shirt', 'classic-polo-tshirt-template', 't-shirts', 'Regular Fit', 'Cotton Pique', 220, 529, 529, 'Collared pique knit polo T-shirt tailored for corporate uniforms, left-chest embroidery, and logos.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Navy","hex":"#1C2A4A"},{"name":"Black","hex":"#171717"},{"name":"White","hex":"#FFFFFF"}]'::jsonb),
  ('Full-Sleeve Cotton T-Shirt', 'full-sleeve-cotton-tshirt-template', 't-shirts', 'Regular Fit', '100% Combed Cotton', 190, 499, 499, 'Long-sleeve cotton crew T-shirt ideal for year-round team apparel and sleeve branding.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"White","hex":"#FFFFFF"}]'::jsonb),
  ('Sports & Polyester Dry-Fit T-Shirt', 'sports-polyester-tshirt-template', 't-shirts', 'Athletic Fit', '100% Micro-Polyester Dry-Fit', 150, 379, 379, 'Breathable moisture-wicking polyester T-shirt for marathons, tournaments, and active teams.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Royal Blue","hex":"#1D4ED8"},{"name":"Black","hex":"#171717"}]'::jsonb),
  ('Lightweight Hoodie', 'lightweight-hoodie-template', 'hoodies', 'Regular Fit', 'Cotton French Terry', 280, 749, 749, 'Breathable 280 GSM French Terry pullover hoodie suited for mild weather and campus wear.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Heather Grey","hex":"#9CA3AF"}]'::jsonb),
  ('Classic Pullover Hoodie', 'classic-pullover-hoodie-template', 'hoodies', 'Regular Fit', 'Cotton Fleece', 320, 849, 849, 'All-season 320 GSM pullover hoodie with kangaroo pocket and clean chest/back print zones.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Navy","hex":"#1C2A4A"}]'::jsonb),
  ('Premium Fleece Hoodie', 'premium-fleece-hoodie-template', 'hoodies', 'Relaxed Fit', 'Combed Cotton Brushed Fleece', 350, 949, 949, 'Soft brushed-interior 350 GSM fleece hoodie built for crisp DTF and embroidered team logos.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Forest","hex":"#1F5A3A"}]'::jsonb),
  ('Heavyweight Hoodie', 'heavyweight-hoodie-template', 'hoodies', 'Boxy Fit', 'Heavy Combed Fleece', 400, 1199, 1199, 'Ultra-dense 400 GSM heavyweight hoodie crafted for premium streetwear drops and winter merch.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Ivory","hex":"#F7F5F0"}]'::jsonb),
  ('Oversized Streetwear Hoodie', 'oversized-streetwear-hoodie-template', 'hoodies', 'Oversized Fit', 'Combed Cotton Fleece', 380, 1099, 1099, 'Drop-shoulder oversized hoodie silhouette with structured hood and double-needle seams.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Charcoal","hex":"#374151"}]'::jsonb),
  ('Zip-Up Fleece Hoodie', 'zip-up-fleece-hoodie-template', 'hoodies', 'Regular Fit', 'Cotton Fleece', 340, 999, 999, 'Full-zip fleece hoodie tailored for left-chest logos and full back team prints.', 'Draft', false, ARRAY['S','M','L','XL','XXL'], '[{"name":"Black","hex":"#171717"},{"name":"Navy","hex":"#1C2A4A"}]'::jsonb)
ON CONFLICT (slug) DO NOTHING;
