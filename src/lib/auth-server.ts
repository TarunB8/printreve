import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://jaicsrdzgehdqtxatovs.supabase.co';

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_Z4SED-q-RABJKNX9baDsRw_8fX0qVqX';

const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export interface AuthUser {
  id: string;
  email: string;
  role: 'customer' | 'admin' | 'super_admin';
  full_name?: string;
}

/**
 * Extracts the bearer token from request headers or cookie
 */
export function extractAuthToken(request: Request): string | null {
  // 1. Authorization header: Bearer <token>
  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }

  // 2. Cookie header: sb-access-token or custom admin token
  const cookieHeader = request.headers.get('cookie') || '';
  const cookies = Object.fromEntries(
    cookieHeader.split(';').map((c) => {
      const [k, ...v] = c.trim().split('=');
      return [k, decodeURIComponent(v.join('='))];
    })
  );

  // Check common Supabase auth cookie keys
  if (cookies['printreve-admin-token']) return cookies['printreve-admin-token'];
  if (cookies['sb-access-token']) return cookies['sb-access-token'];

  // Match pattern sb-<project-ref>-auth-token
  for (const key of Object.keys(cookies)) {
    if (key.includes('-auth-token')) {
      try {
        const parsed = JSON.parse(cookies[key]);
        if (parsed.access_token) return parsed.access_token;
        if (Array.isArray(parsed) && parsed[0]) return parsed[0];
      } catch (e) {
        if (cookies[key]) return cookies[key];
      }
    }
  }

  return null;
}

/**
 * Verifies Supabase authentication token and returns authenticated user and profile
 */
export async function getAuthenticatedUser(request: Request): Promise<{
  user: any | null;
  profile: AuthUser | null;
  supabase?: any;
  error?: string;
}> {
  const token = extractAuthToken(request);
  if (!token) {
    return { user: null, profile: null, error: 'No authorization token provided' };
  }

  try {
    // Create dedicated client with this specific token
    const client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const { data: { user }, error: userErr } = await client.auth.getUser(token);
    if (userErr || !user) {
      return { user: null, profile: null, error: userErr?.message || 'Invalid or expired session token' };
    }

    // Fetch verified profile from database
    const { data: profileData } = await client
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('id', user.id)
      .maybeSingle();

    const role = (profileData?.role || user.user_metadata?.role || 'customer') as 'customer' | 'admin' | 'super_admin';

    const profile: AuthUser = {
      id: user.id,
      email: user.email || '',
      role,
      full_name: profileData?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0],
    };

    return { user, profile, supabase: client };
  } catch (err: any) {
    return { user: null, profile: null, error: err.message || 'Authentication error' };
  }
}

/**
 * Enforces Administrator authorization (ADMIN or SUPER_ADMIN).
 * Returns null if authorized, or a 401/403 NextResponse if unauthorized.
 */
export async function requireAdmin(request: Request): Promise<{
  authorized: boolean;
  user?: any;
  profile?: AuthUser;
  supabase?: any;
  response?: NextResponse;
}> {
  const { user, profile, supabase: authClient, error } = await getAuthenticatedUser(request);

  if (!user || !profile) {
    return {
      authorized: false,
      response: NextResponse.json(
        {
          success: false,
          error: 'Unauthorized: Authentication required to access administrative resource.',
          code: 'UNAUTHENTICATED',
        },
        { status: 401 }
      ),
    };
  }

  if (profile.role !== 'admin' && profile.role !== 'super_admin') {
    return {
      authorized: false,
      response: NextResponse.json(
        {
          success: false,
          error: 'Forbidden: Insufficient privileges. Administrator access required.',
          code: 'FORBIDDEN',
        },
        { status: 403 }
      ),
    };
  }

  return { authorized: true, user, profile, supabase: authClient };
}

/**
 * Enforces ownership or Admin access (prevents IDOR vulnerabilities).
 */
export async function requireCustomerOrAdmin(
  request: Request,
  targetUserId?: string
): Promise<{
  authorized: boolean;
  user?: any;
  profile?: AuthUser;
  supabase?: any;
  response?: NextResponse;
}> {
  const { user, profile, supabase: authClient, error } = await getAuthenticatedUser(request);

  if (!user || !profile) {
    return {
      authorized: false,
      response: NextResponse.json(
        {
          success: false,
          error: 'Unauthorized: Authentication required.',
          code: 'UNAUTHENTICATED',
        },
        { status: 401 }
      ),
    };
  }

  // If targetUserId is specified, caller must be owner OR admin
  if (targetUserId && user.id !== targetUserId && profile.role !== 'admin' && profile.role !== 'super_admin') {
    return {
      authorized: false,
      response: NextResponse.json(
        {
          success: false,
          error: 'Forbidden: You cannot access or modify records belonging to another customer.',
          code: 'FORBIDDEN',
        },
        { status: 403 }
      ),
    };
  }

  return { authorized: true, user, profile, supabase: authClient };
}
