-- Non-destructive migration for Native Customer Testimonials & Promotional Announcement Bar

-- 1. Native Customer Testimonials Table
CREATE TABLE IF NOT EXISTS public.testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NULL,
  customer_type text NULL,
  review_title text NOT NULL,
  review_text text NOT NULL,
  original_feedback_reference text NULL,
  source_business text NOT NULL DEFAULT 'Colorflu',
  rating numeric(2,1) NOT NULL DEFAULT 5.0 CHECK (rating >= 1.0 AND rating <= 5.0),
  review_date text NULL,
  is_featured boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  approval_status text NOT NULL DEFAULT 'Draft',
  display_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_testimonials_published
  ON public.testimonials (is_published, approval_status, is_featured DESC, display_order ASC);

-- Draft testimonial templates (unpublished until admin reviews & approves genuine feedback)
INSERT INTO public.testimonials (
  customer_name, customer_type, review_title, review_text,
  original_feedback_reference, source_business, rating,
  is_featured, is_published, approval_status, display_order
)
SELECT v.customer_name, v.customer_type, v.review_title, v.review_text,
       v.original_feedback_reference, v.source_business, v.rating,
       v.is_featured, v.is_published, v.approval_status, v.display_order
FROM (
  VALUES
    (NULL, 'Bulk Order Customer', 'Good Fabric Quality', 'The T-shirts were comfortable and the print quality was really good. Happy with the overall experience.', 'Draft Template — Verify against Colorflu feedback before publishing', 'Colorflu', 4.6, true, false, 'Draft', 10),
    (NULL, 'College Event Customer', 'Great for Bulk Orders', 'We ordered T-shirts for our college event. The pricing was reasonable and the designs came out well.', 'Draft Template — Verify against Colorflu feedback before publishing', 'Colorflu', 4.5, true, false, 'Draft', 20),
    (NULL, 'Custom Printing Customer', 'Worth the Price', 'Good material and neat printing. There were plenty of colors and sizes to choose from.', 'Draft Template — Verify against Colorflu feedback before publishing', 'Colorflu', 4.4, false, false, 'Draft', 30)
) AS v(customer_name, customer_type, review_title, review_text, original_feedback_reference, source_business, rating, is_featured, is_published, approval_status, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.testimonials LIMIT 1);

-- 2. Enhance Announcements Table for Promotional Campaigns
ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS cta_label text NULL,
  ADD COLUMN IF NOT EXISTS discount_percent numeric(5,2) NULL,
  ADD COLUMN IF NOT EXISTS campaign_code text NULL;

-- Clean up old Google reviews setting if present
DELETE FROM public.site_settings WHERE key = 'google_reviews_config';
