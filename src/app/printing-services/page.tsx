import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, FileImage, Layers, Palette, ShieldCheck, Sparkles, ThermometerSun } from 'lucide-react';

const PRINTING_METHODS = [
  {
    name: 'DTF (Direct-to-Film) Printing',
    bestFor: 'Full-colour artwork, gradients, photos & small-to-medium batches',
    details:
      'Printed onto specialty PET film with CMYK + white underbase, coated with adhesive powder, cured, and heat-pressed into cotton or polyester blends.',
    highlights: ['Soft flexible hand-feel', 'Sharp edges & fine detail', 'Works on light & dark fabrics'],
  },
  {
    name: 'Screen Printing',
    bestFor: 'Bulk team, college fest & corporate orders (25+ pieces)',
    details:
      'Rich opaque plastisol or water-based inks pushed through custom mesh screens for each colour, delivering high durability on large runs.',
    highlights: ['Economical at 25+ units', 'Bold Pantone-matched spot colours', 'Industrial wash longevity'],
  },
  {
    name: 'Precision Embroidery',
    bestFor: 'Polo T-shirts, heavyweight hoodies & corporate left-chest branding',
    details:
      'High-density multi-thread stitching digitized directly from your brand logo for a raised, executive finish on collars, chests, and sleeves.',
    highlights: ['Textured premium finish', 'Zero fading over garment life', 'Ideal for Polos & Hoodies'],
  },
];

const ARTWORK_SPECS = [
  { label: 'Recommended Formats', value: 'PNG (Transparent Background), SVG, PDF, or AI' },
  { label: 'Resolution', value: '300 DPI at actual print dimensions' },
  { label: 'Colour Profile', value: 'sRGB or CMYK (avoid neon out-of-gamut expectations)' },
  { label: 'Text Outlines', value: 'Convert fonts to outlines/curves in vector files' },
];

export default function PrintingServicesPage() {
  return (
    <div className="w-full bg-[#F7F5F0] text-[#171717] min-h-screen pb-20">
      {/* Header */}
      <section className="bg-[#FFFFFF] border-b border-[#E5E7EB] py-12 sm:py-16">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D97745] mb-2">
            Custom Apparel Printing
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-[#171717] max-w-2xl">
            Printing Services for T-Shirts &amp; Hoodies
          </h1>
          <p className="text-sm sm:text-base text-[#6B7280] mt-3 max-w-2xl leading-relaxed">
            Every PrintReve order includes pre-flight artwork inspection and a digital proof before printing begins. Choose DTF, screen printing, or embroidery based on your design and quantity.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/shop/t-shirts"
              className="h-10 px-5 rounded-xl bg-[#171717] hover:bg-[#2c2c2c] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <span>Shop T-Shirts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/shop/hoodies"
              className="h-10 px-5 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <span>Shop Hoodies</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/studio"
              className="h-10 px-5 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#D97745] text-[#171717] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D97745]" />
              <span>Open 3D Studio</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-12 space-y-12">
        {/* Methods Grid */}
        <section>
          <h2 className="font-heading text-2xl font-bold text-[#171717] mb-6">
            Supported Printing Techniques
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PRINTING_METHODS.map((method) => (
              <div
                key={method.name}
                className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] flex items-center justify-center text-[#D97745]">
                    <Palette className="w-5 h-5" />
                  </div>
                  <h3 className="font-heading text-lg font-bold text-[#171717]">{method.name}</h3>
                  <p className="text-xs font-semibold text-[#D97745]">{method.bestFor}</p>
                  <p className="text-sm text-[#6B7280] leading-relaxed">{method.details}</p>
                </div>
                <ul className="space-y-2 pt-3 border-t border-[#E5E7EB]">
                  {method.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2 text-xs text-[#171717]">
                      <CheckCircle2 className="w-4 h-4 text-[#D97745] shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* DTF Workflow & File Guidelines */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5">
              <FileImage className="w-5 h-5 text-[#D97745]" />
              <h2 className="font-heading text-xl font-bold text-[#171717]">Artwork File Guidelines</h2>
            </div>
            <div className="divide-y divide-[#E5E7EB]">
              {ARTWORK_SPECS.map((spec) => (
                <div key={spec.label} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <span className="font-semibold text-[#171717]">{spec.label}</span>
                  <span className="text-[#6B7280]">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5">
              <ThermometerSun className="w-5 h-5 text-[#D97745]" />
              <h2 className="font-heading text-xl font-bold text-[#171717]">Production &amp; Wash Care</h2>
            </div>
            <div className="space-y-3 text-xs text-[#6B7280] leading-relaxed">
              <div className="flex items-start gap-2.5">
                <Layers className="w-4 h-4 text-[#D97745] shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#171717]">Print Placements:</strong> Front Chest, Left Chest Logo, Full Front, Upper Back, and Full Back on T-shirts and Hoodies.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#D97745] shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#171717]">Wash Care:</strong> Turn garment inside out, cold wash with mild detergent, avoid bleach, and do not iron directly on the print.
                </p>
              </div>
            </div>
            <div className="pt-2">
              <Link
                href="/bulk-orders"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#D97745] hover:underline"
              >
                <span>Need bulk corporate or event printing? Request a quote</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
