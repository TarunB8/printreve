'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Loader2 } from 'lucide-react';
import { Category } from '@/types';

const TARGET_CATEGORIES: { slug: string; fallbackName: string; image: string }[] = [
  {
    slug: 't-shirts',
    fallbackName: 'T-Shirts',
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&auto=format&fit=crop&q=85',
  },
  {
    slug: 'hoodies',
    fallbackName: 'Hoodies',
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900&auto=format&fit=crop&q=85',
  },
  {
    slug: 'caps',
    fallbackName: 'Caps',
    image: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=900&auto=format&fit=crop&q=85',
  },
];

export default function CategoryShowcase() {
  const [dbCategories, setDbCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await fetch('/api/categories');
        const data = await res.json();
        if (data.success && Array.isArray(data.categories)) {
          setDbCategories(data.categories.filter((c: Category) => c.is_active));
        }
      } catch (err) {
        console.error('Error fetching categories:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchCategories();
  }, []);

  return (
    <section className="w-full py-16 bg-white border-t border-[rgba(23,23,23,0.08)]">
      <div className="max-w-[1240px] mx-auto px-6">
        <div className="flex items-end justify-between gap-4 mb-10">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] tracking-tight">
            Shop by Category
          </h2>
          <Link
            href="/shop"
            className="text-[14px] font-semibold text-[#D97745] hover:text-[#C26233] inline-flex items-center gap-1 transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center items-center">
            <Loader2 className="w-6 h-6 text-[#D97745] animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TARGET_CATEGORIES.map((target) => {
              const matched = dbCategories.find((c) => c.slug === target.slug);
              const title = matched?.name || target.fallbackName;
              const href = `/shop/${matched?.slug || target.slug}`;

              return (
                <Link
                  key={target.slug}
                  href={href}
                  className="group flex flex-col bg-[#FAF9F5] rounded-2xl border border-[rgba(23,23,23,0.08)] hover:border-[#D97745]/50 transition-all overflow-hidden hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <Image
                      src={target.image}
                      alt={title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-5 flex items-center justify-between">
                    <h3 className="font-heading text-lg font-bold text-[#171717]">
                      {title}
                    </h3>
                    <span className="text-[13px] font-semibold text-[#D97745] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      Shop Now <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
