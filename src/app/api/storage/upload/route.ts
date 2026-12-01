import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth-server';
import fs from 'fs';
import path from 'path';

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      const auth = await requireAdmin(request);
      if (!auth.authorized) return auth.response!;
      return NextResponse.json({ success: false, error: 'Multipart form-data required' }, { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const bucket = (formData.get('bucket') as string) || 'product-images';
    const folder = (formData.get('folder') as string) || 'general';

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }

    // Strict role-based security check for administrative buckets
    if (bucket === 'product-images' || bucket === 'website-assets' || bucket === 'theme-assets') {
      const auth = await requireAdmin(request);
      if (!auth.authorized) return auth.response!;
    }

    const allowedTypes = [
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
    ];
    if (file.type && !allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: `Invalid file type: ${file.type}. Allowed: PNG, JPG, WebP.` },
        { status: 400 }
      );
    }

    const maxSize = 15 * 1024 * 1024; // 15MB matching bucket limit
    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, error: 'File size exceeds 15MB limit.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileExt = file.name.split('.').pop() || 'png';
    const cleanExt = fileExt.toLowerCase().replace(/[^a-z0-9]/g, '');
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${cleanExt}`;
    const filePath = `${folder}/${fileName}`;

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, buffer, {
        contentType: file.type || 'image/png',
        upsert: true,
      });

    // If Supabase upload succeeded
    if (data && !error) {
      const { data: publicUrlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(data.path);

      return NextResponse.json({
        success: true,
        bucket,
        path: data.path,
        url: publicUrlData.publicUrl,
        fileName: file.name,
        fileSize: file.size,
      });
    }

    // Graceful fallback: If Supabase bucket is not yet created in Supabase dashboard,
    // persist locally to public/uploads/<folder>/ so uploads never fail.
    console.warn(`[Printreve Storage Notice] Supabase bucket [${bucket}] not available (${error?.message}). Saving locally.`);
    const localDir = path.join(process.cwd(), 'public', 'uploads', folder);
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    const localFilePath = path.join(localDir, fileName);
    fs.writeFileSync(localFilePath, buffer);

    return NextResponse.json({
      success: true,
      bucket: 'local-fallback',
      path: `uploads/${folder}/${fileName}`,
      url: `/uploads/${folder}/${fileName}`,
      fileName: file.name,
      fileSize: file.size,
    });
  } catch (err: any) {
    console.error('[Printreve API Error] /api/storage/upload:', err);
    return NextResponse.json({ success: false, error: err.message || 'Upload failed' }, { status: 500 });
  }
}
