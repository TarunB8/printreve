'use client';

import React from 'react';
import { Star, Quote, Building2, GraduationCap, Sparkles } from 'lucide-react';

const TESTIMONIALS = [
  {
    quote: 'The 240 GSM oversized tees for our developer conference were an instant hit. The DTF print gradient on the back was razor-sharp and showed zero cracking even after multiple hot washes. The WhatsApp proof approval process gave our team complete peace of mind.',
    author: 'Rohan Deshmukh',
    role: 'Lead Organizer, DevSphere Bengaluru',
    category: 'Tech Conference & Fest',
    icon: GraduationCap,
    rating: 5,
    units: '250 Tees',
  },
  {
    quote: 'We ordered 80 custom embroidered Pique polos for our global team summit. The collar structure and embroidery density exceeded samples we received from traditional textile houses. Plus, partial 30% advance with COD made procurement simple.',
    author: 'Ananya Singhania',
    role: 'Head of People, Stratum Labs',
    category: 'Corporate Merchandise',
    icon: Building2,
    rating: 5,
    units: '80 Polos',
  },
  {
    quote: 'The 3D customization studio allowed us to see exactly how our streetwear drop logo would align on the chest and back before placing the order. Printreve’s heavyweight 380 GSM fleece hoodie is genuinely top-tier luxury merchandise.',
    author: 'Kabir Varma',
    role: 'Creative Director, KBR Athletics',
    category: 'Apparel Startup',
    icon: Sparkles,
    rating: 5,
    units: '120 Hoodies',
  },
];

export default function TestimonialsSection() {
  return (
    <section className="w-full py-16 sm:py-24 bg-white border-t border-[rgba(23,23,23,0.08)]">
      <div className="max-w-[1240px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-14">
          <div>
            <span className="text-[11px] font-bold text-[#D97745] uppercase tracking-wider block mb-1">
              Client Stories &amp; Proof
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] tracking-tight">
              Trusted by 400+ Teams &amp; Startups
            </h2>
            <p className="text-[14px] text-[rgba(23,23,23,0.65)] mt-1 max-w-[500px]">
              From high-growth YC startups to national college fests across India.
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#171717]">
            <div className="flex text-[#D97745]">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-current" />
              ))}
            </div>
            <span className="ml-1 font-mono font-bold">4.9/5</span>
            <span className="text-[rgba(23,23,23,0.5)] font-normal">(1,240+ Custom Orders Delivered)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, idx) => {
            const Icon = t.icon;
            return (
              <div
                key={idx}
                className="rounded-2xl bg-[#F7F5F0] border border-[rgba(23,23,23,0.08)] p-7 flex flex-col justify-between hover:border-[rgba(217,119,69,0.4)] transition-all duration-200"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex text-[#D97745]">
                      {[...Array(t.rating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[rgba(23,23,23,0.08)] text-[11px] font-mono font-medium text-[rgba(23,23,23,0.7)]">
                      {t.units}
                    </span>
                  </div>

                  <p className="text-[13.5px] text-[#171717] leading-relaxed mb-6 italic">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>

                <div className="pt-4 border-t border-[rgba(23,23,23,0.08)] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white border border-[rgba(23,23,23,0.1)] flex items-center justify-center text-[#D97745] shrink-0 font-bold">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-[13.5px] font-bold text-[#171717] leading-tight">
                      {t.author}
                    </h4>
                    <p className="text-[11.5px] text-[rgba(23,23,23,0.6)] mt-0.5">
                      {t.role}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
