'use client';

import React, { useState } from 'react';
import { Mail, Check, Sparkles } from 'lucide-react';

export default function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
    }
  };

  return (
    <section className="w-full py-14 sm:py-20 bg-[#171717] text-white">
      <div className="max-w-[1240px] mx-auto px-6">
        <div className="max-w-[680px] mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#D97745] text-[11px] font-semibold uppercase tracking-wider mb-4">
            <Sparkles className="w-3 h-3" />
            Seasonal Drops &amp; Volume Perks
          </div>

          <h2 className="font-heading text-2xl sm:text-3xl lg:text-[34px] font-bold text-white tracking-tight mb-3">
            Get ₹500 Off Your First Bulk Order
          </h2>

          <p className="text-[14px] text-white/70 leading-relaxed mb-8 max-w-[500px] mx-auto font-normal">
            Subscribe to our newsletter for early access to limited seasonal fabric drops, DTF technique breakdowns, and exclusive founder coupons.
          </p>

          {subscribed ? (
            <div className="p-4 rounded-xl bg-white/10 border border-white/20 text-white flex items-center justify-center gap-2 text-[14px] font-medium">
              <Check className="w-5 h-5 text-emerald-400" />
              <span>Thank you! Your coupon code is <strong className="text-[#D97745] font-mono">PRINTREVE500</strong>.</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row items-center gap-2 max-w-[460px] mx-auto">
              <div className="relative w-full">
                <input
                  type="email"
                  required
                  placeholder="Enter your work email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-12 pl-4 pr-4 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 text-[13px] focus:outline-none focus:border-[#D97745]"
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto h-12 px-6 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-[13.5px] font-semibold transition-all shrink-0 shadow-sm"
              >
                Claim ₹500
              </button>
            </form>
          )}

          <p className="text-[11px] text-white/40 mt-4">
            Zero spam. Unsubscribe at any time. We respect your inbox privacy.
          </p>
        </div>
      </div>
    </section>
  );
}
