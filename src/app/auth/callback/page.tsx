'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshProfile } = useAuth();

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your credentials and establishing your session...');
  const [targetUrl, setTargetUrl] = useState('/account');

  useEffect(() => {
    let isMounted = true;

    async function handleAuthCallback() {
      try {
        const code = searchParams.get('code');
        const tokenHash = searchParams.get('token_hash');
        const type = searchParams.get('type');
        const next = searchParams.get('next') || '/account';
        let error = searchParams.get('error');
        let errorDescription = searchParams.get('error_description');

        // Check if error or tokens are in URL hash fragment
        if (typeof window !== 'undefined' && window.location.hash) {
          const hashParams = new URLSearchParams(window.location.hash.substring(1));
          if (!error && hashParams.get('error')) {
            error = hashParams.get('error');
            errorDescription = hashParams.get('error_description');
          }
          if (!code && !tokenHash) {
            const accessToken = hashParams.get('access_token');
            const refreshToken = hashParams.get('refresh_token');
            if (accessToken && refreshToken) {
              setMessage('Restoring session from verification link...');
              const { data: setSessionData, error: setSessionError } = await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken,
              });
              if (!setSessionError && setSessionData.session) {
                await refreshProfile();
                if (!isMounted) return;
                setStatus('success');
                setMessage('Verification successful! Redirecting...');
                setTimeout(() => {
                  router.replace(next);
                }, 1200);
                return;
              }
            }
          }
        }

        setTargetUrl(next);

        if (error) {
          if (!isMounted) return;
          setStatus('error');
          setMessage(errorDescription || error || 'Authentication verification failed.');
          return;
        }

        // Case 1: PKCE Code exchange
        if (code) {
          setMessage('Exchanging authorization code for secure session...');
          const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            if (!isMounted) return;
            setStatus('error');
            setMessage(exchangeError.message || 'Failed to exchange authentication code.');
            return;
          }

          if (data.user) {
            await refreshProfile();
          }

          if (!isMounted) return;
          setStatus('success');
          setMessage('Email verified and signed in successfully! Redirecting...');
          setTimeout(() => {
            router.replace(next);
          }, 1200);
          return;
        }

        // Case 2: Token hash OTP verification
        if (tokenHash && type) {
          setMessage('Verifying authentication token...');
          const { data, error: verifyError } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as any,
          });

          if (verifyError) {
            if (!isMounted) return;
            setStatus('error');
            setMessage(verifyError.message || 'Failed to verify authentication token.');
            return;
          }

          if (data.user) {
            await refreshProfile();
          }

          if (!isMounted) return;
          setStatus('success');
          setMessage('Verification successful! Redirecting...');
          setTimeout(() => {
            router.replace(next);
          }, 1200);
          return;
        }

        // Case 3: Implicit hash fragments or existing session check
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) {
          await refreshProfile();
          if (!isMounted) return;
          setStatus('success');
          setMessage('Session verified! Redirecting...');
          setTimeout(() => {
            router.replace(next);
          }, 800);
          return;
        }

        // If no code, token_hash, or session
        if (!isMounted) return;
        setStatus('error');
        setMessage('No valid authentication token or code was provided in the callback URL.');
      } catch (err: any) {
        if (!isMounted) return;
        setStatus('error');
        setMessage(err.message || 'An unexpected error occurred during authentication.');
      }
    }

    handleAuthCallback();

    return () => {
      isMounted = false;
    };
  }, [searchParams, router, refreshProfile]);

  return (
    <div className="w-full max-w-md bg-white border border-[rgba(23,23,23,0.08)] rounded-3xl p-8 sm:p-10 shadow-sm text-center">
      {/* Brand */}
      <Link href="/" className="inline-flex items-center gap-2 mb-6">
        <div className="w-9 h-9 rounded-xl bg-[#171717] text-white flex items-center justify-center font-bold text-sm">
          PR
        </div>
        <span className="font-heading text-xl font-bold tracking-tight text-[#171717]">
          Printreve
        </span>
      </Link>

      {status === 'loading' && (
        <div className="py-6">
          <Loader2 className="w-10 h-10 text-[#D97745] animate-spin mx-auto mb-4" />
          <h2 className="text-lg font-bold text-slate-900 mb-2">Authenticating</h2>
          <p className="text-xs text-slate-500 leading-relaxed">{message}</p>
        </div>
      )}

      {status === 'success' && (
        <div className="py-6">
          <div className="w-12 h-12 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Success!</h2>
          <p className="text-xs text-slate-600 mb-6 leading-relaxed">{message}</p>
          <Link
            href={targetUrl}
            className="inline-flex items-center justify-center gap-2 px-6 h-11 rounded-xl bg-[#171717] hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition-colors"
          >
            Continue to Account <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {status === 'error' && (
        <div className="py-6">
          <div className="w-12 h-12 bg-rose-50 border border-rose-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6 text-rose-600" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Verification Notice</h2>
          <p className="text-xs text-rose-700 bg-rose-50 p-3 rounded-xl border border-rose-100 mb-6 leading-relaxed">
            {message}
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 w-full h-11 rounded-xl bg-[#171717] hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              Sign In to Your Account
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center text-xs font-medium text-slate-500 hover:text-slate-800 py-2"
            >
              Return to Homepage
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <div className="min-h-[80vh] bg-[#F7F5F0] flex items-center justify-center p-4 sm:p-6 font-sans">
      <Suspense
        fallback={
          <div className="w-full max-w-md bg-white border border-[rgba(23,23,23,0.08)] rounded-3xl p-8 sm:p-10 shadow-sm text-center">
            <Loader2 className="w-8 h-8 text-[#D97745] animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-500">Initializing verification...</p>
          </div>
        }
      >
        <AuthCallbackContent />
      </Suspense>
    </div>
  );
}
