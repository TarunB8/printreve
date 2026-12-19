-- Non-destructive migration for Dynamic Announcements & Google Reviews Configuration

CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL,
  link_url text NULL,
  announcement_type text NOT NULL DEFAULT 'General',
  display_order integer NOT NULL DEFAULT 100,
  priority integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  starts_at timestamptz NULL,
  expires_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_announcements_active_order
  ON public.announcements (is_active, priority DESC, display_order ASC);

-- Seed non-fabricated, authentic storefront announcements if table is empty
INSERT INTO public.announcements (message, link_url, announcement_type, display_order, priority, is_active)
SELECT v.message, v.link_url, v.announcement_type, v.display_order, v.priority, v.is_active
FROM (
  VALUES
    ('Custom T-Shirts & Hoodies for Teams, Events & Brands.', '/shop', 'General', 10, 10, true),
    ('Order More, Save More — Explore Our Bulk Pricing.', '/bulk-orders', 'Bulk Order', 20, 9, true),
    ('Planning a College Event? Get a Custom Bulk Quote.', '/bulk-orders#bulk-quote-form', 'Quotation', 30, 8, true),
    ('Explore Our Premium GSM-Based T-Shirt Collections.', '/shop/t-shirts', 'Promotion', 40, 7, true),
    ('Personalized Apparel for Teams and Businesses.', '/studio', 'General', 50, 6, true)
) AS v(message, link_url, announcement_type, display_order, priority, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.announcements LIMIT 1);

-- Site settings for announcement rotation & Google reviews configuration
CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.site_settings (key, value)
VALUES
  ('announcement_config', '{"rotation_seconds": 5}'::jsonb),
  (
    'google_reviews_config',
    '{
      "enabled": true,
      "profile_confirmed": false,
      "business_name": "Colorflu",
      "place_id": "ChIJQ3YOKOjlNToRGJH0Sgf0-KE",
      "heading": "Trusted by Our Customers",
      "supporting_text": "Real experiences from customers of our associated printing business, Colorflu.",
      "max_reviews": 5
    }'::jsonb
  )
ON CONFLICT (key) DO NOTHING;
