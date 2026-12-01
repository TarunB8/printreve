-- ==============================================================================
-- PRINTREVE PHASE 6: ORDER MANAGEMENT & ARTWORK APPROVAL WORKFLOW MIGRATION
-- Safe, backward-compatible relational schema extension
-- ==============================================================================

-- 1. ORDER ITEMS TABLE (Relational normalization for orders)
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  category TEXT,
  image_url TEXT,
  selected_size TEXT NOT NULL,
  selected_color TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL,
  line_total NUMERIC(10, 2) NOT NULL,
  customization_id TEXT,
  artwork_url TEXT,
  print_zones JSONB DEFAULT '[]'::jsonb,
  printing_instructions TEXT,
  artwork_status TEXT DEFAULT 'pending_review',
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. ORDER ARTWORKS TABLE (Artwork master record linked to orders)
CREATE TABLE IF NOT EXISTS order_artworks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_id UUID REFERENCES order_items(id) ON DELETE SET NULL,
  artwork_name TEXT NOT NULL,
  artwork_url TEXT NOT NULL,
  thumbnail_url TEXT,
  file_format TEXT,
  file_size_bytes BIGINT,
  print_zone TEXT NOT NULL DEFAULT 'front_chest',
  print_technique TEXT DEFAULT 'dtf',
  status TEXT NOT NULL DEFAULT 'AWAITING_REVIEW' CHECK (status IN ('AWAITING_REVIEW', 'REVISION_REQUIRED', 'APPROVED', 'REJECTED')),
  current_version INTEGER NOT NULL DEFAULT 1,
  customer_notes TEXT,
  admin_feedback TEXT,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. ARTWORK REVISIONS TABLE (Full version history)
CREATE TABLE IF NOT EXISTS artwork_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id UUID NOT NULL REFERENCES order_artworks(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  artwork_url TEXT NOT NULL,
  thumbnail_url TEXT,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_comments TEXT,
  admin_feedback TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (status IN ('PENDING_REVIEW', 'REVISION_REQUIRED', 'APPROVED', 'REJECTED')),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT unique_artwork_version UNIQUE (artwork_id, version)
);

-- 4. ORDER ACTIVITY LOGS TABLE (Comprehensive lifecycle timeline)
CREATE TABLE IF NOT EXISTS order_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL DEFAULT 'system',
  action_type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. CUSTOMER NOTIFICATIONS TABLE (In-app notifications)
CREATE TABLE IF NOT EXISTS customer_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. ORDER ADMIN NOTES TABLE (Strictly private internal admin notes)
CREATE TABLE IF NOT EXISTS order_admin_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL DEFAULT 'Administrator',
  note TEXT NOT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ==============================================================================
-- INDEXES FOR MAXIMUM QUERY PERFORMANCE
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_artworks_order_id ON order_artworks(order_id);
CREATE INDEX IF NOT EXISTS idx_artwork_revisions_artwork_id ON artwork_revisions(artwork_id);
CREATE INDEX IF NOT EXISTS idx_order_activity_order_id ON order_activity_logs(order_id);
CREATE INDEX IF NOT EXISTS idx_customer_notifications_user ON customer_notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_order_admin_notes_order_id ON order_admin_notes(order_id);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_artworks ENABLE ROW LEVEL SECURITY;
ALTER TABLE artwork_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_admin_notes ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view items for their own orders
CREATE POLICY "Users can view own order items" ON order_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND (orders.customer_email = auth.jwt() ->> 'email'))
  );

-- Allow authenticated users to view own order artworks
CREATE POLICY "Users can view own artworks" ON order_artworks
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM orders WHERE orders.id = order_artworks.order_id AND (orders.customer_email = auth.jwt() ->> 'email'))
  );

-- Allow authenticated users to upload revisions for own orders
CREATE POLICY "Users can insert revisions for own artworks" ON artwork_revisions
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM orders WHERE orders.id = artwork_revisions.order_id AND (orders.customer_email = auth.jwt() ->> 'email'))
  );

CREATE POLICY "Users can view own artwork revisions" ON artwork_revisions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM orders WHERE orders.id = artwork_revisions.order_id AND (orders.customer_email = auth.jwt() ->> 'email'))
  );

-- Activity logs readable by order owner
CREATE POLICY "Users can view own order logs" ON order_activity_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM orders WHERE orders.id = order_activity_logs.order_id AND (orders.customer_email = auth.jwt() ->> 'email'))
  );

-- Notifications readable and updatable (mark read) by target user
CREATE POLICY "Users can view own notifications" ON customer_notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON customer_notifications
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Admin notes are NEVER accessible to non-admin customers
CREATE POLICY "Admin notes strictly for admins" ON order_admin_notes
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );
