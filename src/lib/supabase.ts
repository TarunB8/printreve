import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  'https://jaicsrdzgehdqtxatovs.supabase.co';

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_Z4SED-q-RABJKNX9baDsRw_8fX0qVqX';

const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const isSupabaseConfigured = (): boolean => {
  return Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('http') &&
    !supabaseUrl.includes('placeholder') &&
    supabaseAnonKey.length > 10
  );
};

// Global singleton client for browser & universal operations
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

let clientInstance: SupabaseClient | null = supabase;
let adminInstance: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient => {
  return supabase;
};

export async function getAuthHeaders(): Promise<Record<string, string>> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      return { Authorization: `Bearer ${session.access_token}` };
    }
  } catch (e) {
    // ignore
  }
  return {};
}

export const getSupabaseAdmin = (): SupabaseClient => {
  if (supabaseServiceKey && supabaseUrl.startsWith('http')) {
    if (!adminInstance) {
      try {
        adminInstance = createClient(supabaseUrl, supabaseServiceKey, {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
          },
        });
      } catch (err) {
        console.warn('[Printreve Supabase] Failed to init admin client, using standard client:', err);
        return supabase;
      }
    }
    return adminInstance;
  }
  return supabase;
};

// Storage bucket names mandated by the master prompt
export type StorageBucketCategory =
  | 'product-images'
  | 'customer-designs'
  | 'website-assets'
  | 'theme-assets'
  | 'print-artworks';

export interface StorageUploadResult {
  success: boolean;
  path?: string;
  url?: string;
  error?: string;
}

/**
 * Universal file uploader to Supabase Storage
 */
export async function uploadToSupabaseStorage(
  file: File | Blob,
  bucket: StorageBucketCategory,
  fileName?: string
): Promise<StorageUploadResult> {
  try {
    const client = getSupabaseClient();
    const ext = file.type ? file.type.split('/')[1] || 'png' : 'png';
    const cleanExt = ext === 'jpeg' ? 'jpg' : ext.replace('+xml', '');
    const uniqueName = fileName || `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${cleanExt}`;
    const filePath = uniqueName;

    const { data, error } = await client.storage
      .from(bucket)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (error) {
      console.error(`[Printreve Storage Error] Failed to upload to ${bucket}:`, error);
      return { success: false, error: error.message };
    }

    const { data: publicUrlData } = client.storage
      .from(bucket)
      .getPublicUrl(data.path);

    return {
      success: true,
      path: data.path,
      url: publicUrlData.publicUrl,
    };
  } catch (err: any) {
    console.error(`[Printreve Storage Exception]:`, err);
    return { success: false, error: err.message || 'Storage upload failed' };
  }
}
