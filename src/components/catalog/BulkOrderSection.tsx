'use client';

import React, { useState } from 'react';
import BulkQuoteModal from './BulkQuoteModal';
import Link from 'next/link';
import { Layers, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function BulkOrderSection() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <section id="bulk-orders" className="w-full bg-[#171717] text-white py-16 sm:py-20 border-t border-black">
      <div className="max-w-[1240px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Heading and Matrix Breakdown */}
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#D97745] text-[11px] font-semibold uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5" />
              Volume Matrix Architecture
            </div>

            <h3 className="font-heading text-2xl sm:text-3xl lg:text-[34px] font-bold text-white tracking-tight leading-snug">
              Custom Apparel for College Fests, Startups &amp; Corporate Teams
            </h3>

            <p className="text-[14px] sm:text-[15px] text-white/70 leading-relaxed max-w-xl font-normal">
              Need 50 tees with 15 Warm Ivory M, 25 Charcoal L, and 10 Coral XL? Our multi-variant matrix builder lets you split sizes and colors seamlessly in one batch, applying tiered volume pricing automatically.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-[11px] text-white/50">11–25 Units</div>
                <div className="text-[14px] font-bold text-white font-mono">₹450 / piece</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-[11px] text-white/50">26–50 Units</div>
                <div className="text-[14px] font-bold text-[#D97745] font-mono">₹420 / piece</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-[11px] text-white/50">100+ Units</div>
                <div className="text-[14px] font-bold text-emerald-400 font-mono">₹350 / piece</div>
              </div>
            </div>
          </div>

          {/* Right: Actions */}
          <div className="lg:col-span-5 flex flex-col items-start lg:items-end gap-4">
            <div className="flex items-center gap-2 text-[12px] text-white/70">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Full WhatsApp Digital Proof before print run</span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
              <Link
                href="/bulk-orders"
                className="h-11 px-6 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-[13px] font-semibold transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                <span>Launch Bulk Matrix</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="h-11 px-6 rounded-xl bg-white hover:bg-neutral-100 text-[#171717] text-[13px] font-semibold transition-all shadow-sm whitespace-nowrap"
              >
                Request Custom Quote
              </button>
            </div>
          </div>
        </div>
      </div>

      <BulkQuoteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </section>
  );
}
