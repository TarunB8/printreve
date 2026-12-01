'use client';

import React from 'react';
import { X, Ruler, CheckCircle2 } from 'lucide-react';

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  fit: 'classic' | 'oversized';
}

export default function SizeGuideModal({ isOpen, onClose, fit }: SizeGuideModalProps) {
  if (!isOpen) return null;

  const measurements = fit === 'classic' ? [
    { size: 'S', chest: '38"', length: '27"', shoulder: '17.5"' },
    { size: 'M', chest: '40"', length: '28"', shoulder: '18.5"' },
    { size: 'L', chest: '42"', length: '29"', shoulder: '19.5"' },
    { size: 'XL', chest: '44"', length: '30"', shoulder: '20.5"' },
    { size: '2XL', chest: '46"', length: '31"', shoulder: '21.5"' },
  ] : [
    { size: 'S', chest: '42"', length: '28"', shoulder: '20.5"' },
    { size: 'M', chest: '44"', length: '29"', shoulder: '21.5"' },
    { size: 'L', chest: '46"', length: '30"', shoulder: '22.5"' },
    { size: 'XL', chest: '48"', length: '31"', shoulder: '23.5"' },
    { size: '2XL', chest: '50"', length: '32"', shoulder: '24.5"' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl glass-panel border border-white/20 p-6 shadow-2xl text-white">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Ruler className="w-5 h-5 text-brand-orange" />
            <h3 className="text-lg font-bold">
              Size & Fit Guide ({fit === 'classic' ? 'Classic 180 GSM' : 'Oversized 240 GSM'})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-neutral-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4">
          <p className="text-xs text-neutral-400 mb-4">
            Measurements are in inches. For a regular look in Oversized fit, choose your usual size. For standard classic silhouette, size true to size.
          </p>

          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase tracking-wider text-neutral-400">
                <tr>
                  <th className="py-2.5 px-4">Size</th>
                  <th className="py-2.5 px-4">Chest</th>
                  <th className="py-2.5 px-4">Length</th>
                  <th className="py-2.5 px-4">Shoulder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {measurements.map((row) => (
                  <tr key={row.size} className="hover:bg-white/5 transition-colors">
                    <td className="py-2.5 px-4 font-bold text-brand-orange">{row.size}</td>
                    <td className="py-2.5 px-4 text-neutral-200">{row.chest}</td>
                    <td className="py-2.5 px-4 text-neutral-200">{row.length}</td>
                    <td className="py-2.5 px-4 text-neutral-200">{row.shoulder}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-white/5 border border-white/10 flex items-start gap-2.5 text-xs text-neutral-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>All t-shirts are pre-shrunk with zero shrinkage after warm machine wash.</span>
          </div>

          <button
            onClick={onClose}
            className="mt-5 w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition-colors"
          >
            Got it, Return to Studio
          </button>
        </div>
      </div>
    </div>
  );
}
