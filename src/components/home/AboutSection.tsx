'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

export default function AboutSection() {
  return (
    <section id="about" className="w-full py-16 sm:py-24 bg-[#F7F5F0] border-t border-[rgba(23,23,23,0.08)]">
      <div className="max-w-[1240px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left: Visual Composition */}
        <div className="lg:col-span-5 relative">
          <div className="relative w-full aspect-[4/5] rounded-3xl overflow-hidden border border-[rgba(23,23,23,0.08)] shadow-lg">
            <Image
              src="https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=900&auto=format&fit=crop&q=85"
              alt="Printreve Apparel Lab & Production Craft"
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-8">
              <div className="text-white">
                <div className="text-[11px] font-bold tracking-widest uppercase text-[#D97745] mb-1">
                  Bengaluru Production Hub
                </div>
                <h3 className="font-heading text-xl font-bold">
                  Mill-Woven Fabrics &bull; Digital Precision
                </h3>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Narrative */}
        <div className="lg:col-span-7 flex flex-col items-start lg:pl-6">
          <span className="text-[11px] font-bold text-[#D97745] uppercase tracking-wider block mb-2">
            The Printreve Philosophy
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#171717] tracking-tight mb-6 leading-tight">
            We Replaced Fast-Fashion Blanks with Modern Textile Engineering.
          </h2>

          <p className="text-[15px] text-[rgba(23,23,23,0.7)] leading-relaxed mb-6 font-normal">
            Printreve was founded to end the cycle of cheap, scratchy promotional t-shirts that shrink after two washes. We partner directly with organic cotton spinning mills in Tirupur and Coimbatore to custom-knit our 240 GSM and 380 GSM fleece textiles.
          </p>

          <p className="text-[15px] text-[rgba(23,23,23,0.7)] leading-relaxed mb-8 font-normal">
            Every garment we produce is tailored with drop shoulders, dense double-rib crewnecks, and bio-washed yarn that feels plush on skin. Whether ordering 5 personalized tees for your founding team or 500 conference hoodies, you get the exact same luxury grade fabric.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 w-full">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#D97745] shrink-0 mt-0.5" />
              <div className="text-[13px] text-[#171717]">
                <strong className="block font-semibold">100% Supercombed Ring-Spun</strong>
                Zero impurities, breathable all year round.
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#D97745] shrink-0 mt-0.5" />
              <div className="text-[13px] text-[#171717]">
                <strong className="block font-semibold">Live WhatsApp Proofing</strong>
                Confirm millimeter placement before ink touches cloth.
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#D97745] shrink-0 mt-0.5" />
              <div className="text-[13px] text-[#171717]">
                <strong className="block font-semibold">Fair Wage Certified</strong>
                Ethical production facility in Bengaluru, India.
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#D97745] shrink-0 mt-0.5" />
              <div className="text-[13px] text-[#171717]">
                <strong className="block font-semibold">Dynamic Bulk Matrix</strong>
                Mix colors and sizes effortlessly in one batch.
              </div>
            </div>
          </div>

          <Link
            href="/bulk-orders"
            className="h-11 px-6 rounded-xl bg-[#171717] hover:bg-[#D97745] text-white text-[13px] font-semibold transition-all flex items-center gap-2"
          >
            Explore Corporate Bulk Capabilities
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
