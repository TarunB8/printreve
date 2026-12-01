-- ==============================================================================
-- PRINTREVE - STORAGE SECURITY HARDENING: product-images POLICIES
-- Enforces strict RBAC:
-- 1. Public can VIEW images.
-- 2. ONLY authenticated users with role = 'admin' in public.profiles can INSERT.
-- 3. ONLY authenticated users with role = 'admin' in public.profiles can UPDATE.
-- 4. ONLY authenticated users with role = 'admin' in public.profiles can DELETE.
-- 5. Regular customers and unauthenticated users CANNOT upload, modify or delete.
-- ==============================================================================

-- Drop old or overly permissive storage policies on product-images
DROP POLICY IF EXISTS "Public Access for Product Images" ON storage.objects;
DROP POLICY IF EXISTS "Admin Upload for Product Images" ON storage.objects;
DROP POLICY IF EXISTS "Admin Delete for Product Images" ON storage.objects;
DROP POLICY IF EXISTS "Public Upload for Storage Buckets" ON storage.objects;
DROP POLICY IF EXISTS "Public Update for Storage Buckets" ON storage.objects;
DROP POLICY IF EXISTS "Only admins can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Only admins can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Only admins can delete product images" ON storage.objects;
DROP POLICY IF EXISTS "Public users can view product images" ON storage.objects;

-- 1. Public View Policy: Anyone can view product images
CREATE POLICY "Public users can view product images"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

-- 2. Admin Insert Policy: Only authenticated admin can upload
CREATE POLICY "Only admins can upload product images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'product-images'
    AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    )
);

-- 3. Admin Update Policy: Only authenticated admin can update
CREATE POLICY "Only admins can update product images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
    bucket_id = 'product-images'
    AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    )
)
WITH CHECK (
    bucket_id = 'product-images'
    AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    )
);

-- 4. Admin Delete Policy: Only authenticated admin can delete
CREATE POLICY "Only admins can delete product images"
ON storage.objects FOR DELETE
TO authenticated
USING (
    bucket_id = 'product-images'
    AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    )
);
