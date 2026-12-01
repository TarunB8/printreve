'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  role: 'customer' | 'admin';
  shipping_address?: any;
  created_at?: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: (initialTab?: 'signin' | 'signup' | 'account' | 'admin') => void;
  closeAuthModal: () => void;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, metadata: { fullName: string; phone?: string }) => Promise<{ success: boolean; error?: string; needsVerification?: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ success: boolean; error?: string }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalInitialTab, setAuthModalInitialTab] = useState<'signin' | 'signup' | 'account' | 'admin'>('signin');

  const fetchProfile = async (currentUser: User) => {
    try {
      // First try to read from public.profiles table
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .single();

      if (data && !error) {
        setProfile(data);
        setIsAdmin(data.role === 'admin' || currentUser.user_metadata?.role === 'admin');
        return;
      }

      // If profiles table doesn't have it yet, construct from user metadata
      const fallbackProfile: UserProfile = {
        id: currentUser.id,
        email: currentUser.email || '',
        full_name: currentUser.user_metadata?.full_name || currentUser.email?.split('@')[0] || 'Customer',
        phone: currentUser.user_metadata?.phone || '',
        role: currentUser.user_metadata?.role === 'admin' ? 'admin' : 'customer',
      };
      setProfile(fallbackProfile);
      setIsAdmin(fallbackProfile.role === 'admin');

      // Try inserting into profiles table if missing
      try {
        await supabase.from('profiles').upsert([fallbackProfile]);
      } catch (e) {}
    } catch (err) {
      console.warn('[Printreve Auth] Profile load note:', err);
    }
  };

  useEffect(() => {
    // 1. Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user);
      }
      setLoading(false);
    });

    // 2. Real-time auth state changes listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        setSession(newSession);
        setUser(newSession?.user ?? null);
        if (newSession?.user) {
          await fetchProfile(newSession.user);
        } else {
          setProfile(null);
          setIsAdmin(false);
        }
        setLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const openAuthModal = (tab: 'signin' | 'signup' | 'account' | 'admin' = 'signin') => {
    setAuthModalInitialTab(tab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      // Check if user already exists: Supabase returns user with empty identities when email is already registered
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          success: false,
          error: 'An account with this email address already exists. Please sign in or reset your password.',
        };
      }

      if (data.session && data.user) {
        await fetchProfile(data.user);
      }

      return {
        success: true,
        needsVerification: !data.session && !data.user?.email_confirmed_at,
      };
    } catch (err: any) {
      return { success: false, error: err.message || 'Login failed' };
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (
    email: string,
    password: string,
    metadata: { fullName: string; phone?: string }
  ) => {
    setLoading(true);
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const emailRedirectTo = origin ? `${origin}/auth/callback?next=/account` : undefined;

      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo,
          data: {
            full_name: metadata.fullName,
            phone: metadata.phone || '',
            role: 'customer',
          },
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      // Check if user already exists: Supabase returns user with empty identities when email is already registered
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          success: false,
          error: 'An account with this email address already exists. Please sign in or reset your password.',
        };
      }

      if (data.session && data.user) {
        await fetchProfile(data.user);
      }

      return {
        success: true,
        needsVerification: !data.session && !data.user?.email_confirmed_at,
      };
    } catch (err: any) {
      return { success: false, error: err.message || 'Registration failed' };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    setLoading(true);
    try {
      await supabase.auth.signOut();
      setUser(null);
      setSession(null);
      setProfile(null);
      setIsAdmin(false);
    } catch (err) {
      console.error('Sign out error:', err);
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const redirectTo = origin ? `${origin}/auth/callback?next=/reset-password` : undefined;

      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo,
      });
      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return { success: false, error: 'User not authenticated' };
    try {
      // Security Guard: Prevent untrusted client from elevating their own authorization role
      const safeUpdates = { ...updates };
      delete (safeUpdates as any).role;
      delete (safeUpdates as any).id;
      delete (safeUpdates as any).email;

      const updatedProfile = { ...profile, ...safeUpdates, role: profile?.role || 'customer' };

      // Update Supabase Auth user metadata
      const { error: metaErr } = await supabase.auth.updateUser({
        data: {
          full_name: updates.full_name ?? profile?.full_name,
          phone: updates.phone ?? profile?.phone,
        },
      });
      if (metaErr) {
        return { success: false, error: metaErr.message || 'Failed to update auth profile.' };
      }

      // Upsert into profiles table
      const { error } = await supabase
        .from('profiles')
        .upsert([{ id: user.id, email: user.email || profile?.email || '', ...updatedProfile }]);

      if (error) {
        return { success: false, error: error.message || 'Failed to save profile to database.' };
      }

      setProfile(updatedProfile as UserProfile);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isAdmin,
        loading,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        signIn,
        signUp,
        signOut,
        resetPassword,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
