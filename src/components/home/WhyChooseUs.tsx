'use client';

import React from 'react';
import { ShieldCheck, Sparkles, Clock, Layers, Award, CheckCircle2 } from 'lucide-react';

const PILLARS = [
  {
    icon: Layers,
    title: '240+ GSM Combed Cotton',
    description: 'We don’t use flimsy 140–160 GSM promotional blanks. Our garments feature heavyweight, pre-shrunk, bio-washed cotton that retains structure wash after wash.',
    stat: '240–380 GSM',
    statLabel: 'Heavyweight Spec',
  },
  {
    icon: ShieldCheck,
    title: '50-Wash Zero-Crack Durability',
    description: 'Industrial-grade Direct-to-Film (DTF) inks bonded at 165°C under pneumatic pressure. Flexible, breathable, and guaranteed not to peel or crack over time.',
    stat: '50+ Washes',
    statLabel: 'Zero Degradation',
  },
  {
    icon: Sparkles,
    title: 'WhatsApp Digital Proofing',
    description: 'Zero blind production runs. After ordering, our design team sends an exact 1:1 digital print proof directly to your WhatsApp. We print only when you approve.',
    stat: '100% Proofed',
    statLabel: 'Customer Sign-off',
  },
  {
    icon: Clock,
    title: '48-Hour Rapid Dispatch',
    description: 'In-house printing, curing, and embroidery equipment located in Bengaluru. Fast turnaround for urgent college fest drops, investor retreats, and startup teams.',
    stat: '48 Hours',
    statLabel: 'Fast Turnaround',
  },
];

export default function WhyChooseUs() {
  return (
    <section className="w-full py-16 sm:py-24 bg-[#F7F5F0] border-t border-[rgba(23,23,23,0.08)]">
      <div className="max-w-[1240px] mx-auto px-6">
        <div className="text-center max-w-[620px] mx-auto mb-16">
          <span className="text-[11px] font-bold text-[#D97745] uppercase tracking-wider block mb-1">
            Engineered Quality
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] tracking-tight">
            Why Leading Brands &amp; Fests Choose Printreve
          </h2>
          <p className="text-[14px] text-[rgba(23,23,23,0.65)] mt-2">
            Every garment is produced with architectural precision, uncompromising fabric standards, and a transparent approval workflow.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-[rgba(23,23,23,0.08)] p-6 flex flex-col justify-between hover:border-[#D97745]/40 hover:shadow-md transition-all duration-200"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-[#F7F5F0] flex items-center justify-center text-[#D97745] mb-5">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-heading text-[16px] font-bold text-[#171717] mb-2 leading-snug">
                    {pillar.title}
                  </h3>
                  <p className="text-[12.5px] text-[rgba(23,23,23,0.65)] leading-relaxed mb-6">
                    {pillar.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[rgba(23,23,23,0.06)] flex items-baseline justify-between">
                  <span className="font-mono text-[16px] font-bold text-[#171717]">
                    {pillar.stat}
                  </span>
                  <span className="text-[11px] text-[rgba(23,23,23,0.5)] font-medium">
                    {pillar.statLabel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
