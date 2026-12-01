'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Upload, Instagram, MessageCircle, ChevronDown, Flame, ArrowRight } from 'lucide-react';

interface InkweaveFooterProps {
  accentHex: string;
  onUploadArtClick: () => void;
}

const FAQS = [
  {
    q: 'What file format works best for DTF Gang Sheets?',
    a: '300 DPI transparent PNG, SVG, or vector PDF with sRGB color profile. No mirroring required — our RIP software handles white underbase and mirroring automatically.',
  },
  {
    q: 'What are the heat press temperature & peel instructions?',
    a: 'Press cotton or poly-blends at 160°C (320°F) for 12–15 seconds with medium-firm pressure. Hot Peel film peels after 3 seconds; Cold Peel waits until cool to the touch.',
  },
  {
    q: 'How long do INKWEAVE transfers last in the wash?',
    a: 'Tested to 50+ commercial wash cycles without cracking, fading, or edge lifting when washed inside-out in cold/warm water.',
  },
  {
    q: 'How fast do you ship across India?',
    a: 'All orders placed before 4:00 PM IST are printed, cured, and dispatched within 24 hours from our Bengaluru lab.',
  },
];

export default function InkweaveFooter({ accentHex, onUploadArtClick }: InkweaveFooterProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <footer className="bg-[#050505] text-[#F5F1E8] border-t border-white/10 pt-20 pb-28 sm:pb-16">
      <div className="max-w-7xl mx-auto px-6">
        {/* Top Tagline + Upload CTA */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 pb-16 border-b border-white/10">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-[#FF4D00] mb-3">
              <Flame className="w-4 h-4" />
              INKWEAVE // BY PRINTREVE
            </div>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight max-w-2xl">
              Pressed With Passion.
              <br />
              <span className="text-[#F5F1E8]/60">Worn Everywhere.</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onUploadArtClick}
              className="px-7 py-4 rounded-full text-white font-bold text-sm flex items-center gap-2.5 shadow-xl cursor-pointer transition-transform hover:scale-105"
              style={{
                background: `linear-gradient(135deg, ${accentHex} 0%, #FF2E88 100%)`,
              }}
            >
              <Upload className="w-4 h-4" />
              Upload Your Art
            </button>

            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-4 rounded-full border border-white/15 bg-white/5 hover:bg-white/15 text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <Instagram className="w-4 h-4 text-[#FF2E88]" />
              Instagram
            </a>

            <a
              href="https://wa.me/919999999999?text=Hi%20INKWEAVE%20PrintReve%20Team!%20I%20have%20a%20DTF%20transfer%20question."
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-4 rounded-full border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </a>
          </div>
        </div>

        {/* FAQ + Quick Links */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 py-14">
          <div className="lg:col-span-7 space-y-3">
            <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#F5F1E8]/50 mb-4">
              FREQUENTLY ASKED QUESTIONS
            </div>
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-white/10 bg-[#0D0D0D] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-bold text-[#F5F1E8] hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#FF4D00] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-[#F5F1E8]/65 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between space-y-6 lg:pl-8">
            <div className="p-6 rounded-3xl border border-white/10 bg-[#0D0D0D] space-y-4">
              <div className="text-xs font-mono uppercase tracking-widest text-[#FF4D00]">
                ALSO ON PRINTREVE
              </div>
              <h3 className="text-xl font-bold">Need Blank Apparel + Pressing?</h3>
              <p className="text-xs text-[#F5F1E8]/60 leading-relaxed">
                Explore our 240+ GSM bio-washed blanks, 3D Apparel Customizer, and factory bulk quotes.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/studio"
                  className="text-xs font-bold text-[#F5F1E8] hover:text-[#FF4D00] flex items-center gap-1"
                >
                  Open 3D Apparel Studio <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/shop"
                  className="text-xs font-bold text-[#F5F1E8]/70 hover:text-white flex items-center gap-1"
                >
                  Shop Blank Catalog <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="text-[11px] font-mono text-[#F5F1E8]/40 flex flex-wrap items-center justify-between gap-2">
              <span>© {new Date().getFullYear()} INKWEAVE · Powered by PrintReve</span>
              <span>Bengaluru · Ships Pan-India in 24H</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
