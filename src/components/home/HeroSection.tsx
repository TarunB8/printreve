'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function HeroSection() {
  return (
    <section className="w-full py-12 md:py-20 bg-[#F7F5F0]">
      <div className="max-w-[1240px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Clean Headline, Description & 2 CTAs */}
          <div className="lg:col-span-6 space-y-6">
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-[54px] font-bold text-[#171717] leading-[1.1] tracking-tight">
              Create Apparel That Feels Like You.
            </h1>

            <p className="text-[16px] sm:text-[18px] text-[rgba(23,23,23,0.72)] leading-relaxed max-w-[480px]">
              Choose your clothing, add your design and make it yours.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/shop"
                className="h-12 px-7 rounded-xl bg-[#171717] hover:bg-black text-white text-[14px] font-semibold transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>Shop Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/studio"
                className="h-12 px-7 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-[14px] font-semibold transition-colors inline-flex items-center justify-center"
              >
                Start Designing
              </Link>
            </div>
          </div>

          {/* Right: Clean Apparel Visual */}
          <div className="lg:col-span-6">
            <div className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden border border-[rgba(23,23,23,0.08)] bg-white shadow-sm">
              <Image
                src="https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=1200&auto=format&fit=crop&q=85"
                alt="Custom cotton t-shirts by PrintReve"
                fill
                className="object-cover object-center"
                priority
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
