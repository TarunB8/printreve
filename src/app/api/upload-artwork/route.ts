import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import fs from 'fs';
import path from 'path';
import { validateArtworkFile, validateArtworkBytes } from '@/lib/artwork';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const bucket = (formData.get('bucket') as string) || 'customer-designs';

    if (!file || typeof file === 'string') {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }
    if (!['customer-designs', 'print-artworks'].includes(bucket)) {
      return NextResponse.json({ success: false, error: 'Invalid artwork bucket.' }, { status: 400 });
    }
    const invalid = validateArtworkFile(file);
    if (invalid) return NextResponse.json({ success: false, error: invalid }, { status: 400 });

    // Validate MIME types
    const allowedTypes = [
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'image/svg+xml',
      'application/pdf',
    ];
    if (file.type && !allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: `Unsupported file type: ${file.type}. Allowed: PNG, JPG, WebP, SVG, PDF.` },
        { status: 400 }
      );
    }

    // Validate file size (max 20MB)
    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, error: 'File size exceeds maximum limit of 20MB.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!validateArtworkBytes(file.name, buffer)) {
      return NextResponse.json({ success: false, error: 'File contents do not match a supported artwork format.' }, { status: 400 });
    }
    const fileExt = file.name.split('.').pop() || 'png';
    const cleanExt = fileExt.toLowerCase().replace(/[^a-z0-9]/g, '');
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${cleanExt}`;
    const filePath = `uploads/${fileName}`;

    // Target bucket (try customer-designs first, fallback to print-artworks)
    let targetBucket = bucket;
    let { data, error } = await supabase.storage
      .from(targetBucket)
      .upload(filePath, buffer, {
        contentType: file.type || 'image/png',
        upsert: true,
      });

    // If bucket doesn't exist, try print-artworks
    if (error && targetBucket !== 'print-artworks') {
      targetBucket = 'print-artworks';
      const fallbackUpload = await supabase.storage
        .from(targetBucket)
        .upload(filePath, buffer, {
          contentType: file.type || 'image/png',
          upsert: true,
        });
      data = fallbackUpload.data;
      error = fallbackUpload.error;
    }

    // If Supabase upload succeeded
    if (data && !error) {
      const { data: publicUrlData } = supabase.storage
        .from(targetBucket)
        .getPublicUrl(data.path);

      return NextResponse.json({
        success: true,
        url: publicUrlData.publicUrl,
        path: data.path,
        bucket: targetBucket,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      });
    }

    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json({success:false, error:'Artwork storage is unavailable. Please retry.'}, {status:503});
    }

    // Graceful fallback: If Supabase bucket is not yet created in Supabase dashboard,
    // persist locally to public/uploads/artworks/ so uploads never fail.
    console.warn(`[Printreve Storage Notice] Supabase bucket [${bucket}] not available (${error?.message}). Saving locally.`);
    const localDir = path.join(process.cwd(), 'public', 'uploads', 'artworks');
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    const localFilePath = path.join(localDir, fileName);
    fs.writeFileSync(localFilePath, buffer);

    return NextResponse.json({
      success: true,
      url: `/uploads/artworks/${fileName}`,
      path: `uploads/artworks/${fileName}`,
      bucket: 'local-fallback',
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
    });
  } catch (err: any) {
    console.error('[Printreve API Error] /api/upload-artwork:', err);
    return NextResponse.json({ success: false, error: err.message || 'Upload failed' }, { status: 500 });
  }
}
