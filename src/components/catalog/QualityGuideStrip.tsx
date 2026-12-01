import React from 'react';

const QUALITY_LEVELS = [
  {
    name: 'Lightweight',
    gsm: '160–180 GSM (Tees) · 240–280 GSM (Hoodies)',
    desc: 'Light, breathable feel suited for everyday wear, events and promotional clothing.',
  },
  {
    name: 'Regular & Premium',
    gsm: '180–220 GSM (Tees) · 280–340 GSM (Hoodies)',
    desc: 'Balanced thickness with a smooth combed cotton surface for crisp custom printing.',
  },
  {
    name: 'Heavyweight & Oversized',
    gsm: '220–260 GSM (Tees) · 380–450 GSM (Hoodies)',
    desc: 'Thick, structured fabric with a relaxed drape for streetwear and premium merch.',
  },
];

export default function QualityGuideStrip() {
  return (
    <div className="bg-white rounded-2xl border border-[rgba(23,23,23,0.08)] p-5 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <h2 className="font-heading text-sm font-bold text-[#171717] uppercase tracking-wider">
          Fabric &amp; Quality Guide
        </h2>
        <span className="text-xs text-slate-500">
          Higher GSM means thicker, heavier fabric.
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {QUALITY_LEVELS.map((q) => (
          <div
            key={q.name}
            className="p-4 rounded-xl bg-[#FAF9F5] border border-[rgba(23,23,23,0.06)] space-y-1"
          >
            <div className="text-sm font-bold text-[#171717]">{q.name}</div>
            <div className="text-[11px] font-mono font-semibold text-[#D97745]">{q.gsm}</div>
            <p className="text-xs text-slate-600 leading-relaxed pt-1">{q.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
