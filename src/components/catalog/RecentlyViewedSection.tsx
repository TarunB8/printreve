'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { formatINR } from '@/lib/utils';

export interface RecentProductEntry {
  id: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  gsm?: number | null;
  category?: string;
}

const STORAGE_KEY = 'printreve_recently_viewed';

export function recordRecentlyViewed(entry: RecentProductEntry) {
  if (typeof window === 'undefined' || !entry?.id) return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list: RecentProductEntry[] = raw ? JSON.parse(raw) : [];
    const filtered = list.filter((item) => item.id !== entry.id);
    const updated = [entry, ...filtered].slice(0, 6);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}

export default function RecentlyViewedSection({ excludeId }: { excludeId?: string }) {
  const [items, setItems] = useState<RecentProductEntry[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: RecentProductEntry[] = JSON.parse(raw);
        setItems(parsed.filter((p) => p.id !== excludeId).slice(0, 4));
      }
    } catch {
      // Ignore storage errors
    }
  }, [excludeId]);

  if (items.length === 0) return null;

  return (
    <section className="mt-14 pt-10 border-t border-[rgba(23,23,23,0.08)]">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-heading text-xl font-bold text-[#171717]">
          Recently Viewed
        </h2>
        <Link href="/shop" className="text-xs font-semibold text-[#D97745] hover:underline">
          Browse Shop &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/products/${item.slug || item.id}`}
            className="group bg-white rounded-2xl border border-[rgba(23,23,23,0.08)] p-3 hover:border-[#D97745]/50 transition-all"
          >
            <div className="relative aspect-square rounded-xl bg-[#F4F1EA] overflow-hidden mb-3">
              <Image
                src={item.image}
                alt={item.name}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-300"
                sizes="(max-width: 640px) 50vw, 25vw"
              />
            </div>
            <h3 className="text-xs font-bold text-[#171717] truncate group-hover:text-[#D97745]">
              {item.name}
            </h3>
            <div className="flex items-center justify-between mt-1 text-xs">
              <span className="font-mono font-bold text-[#171717]">{formatINR(item.price)}</span>
              {item.gsm && item.category !== 'caps' && (
                <span className="text-[10px] font-mono text-slate-500">{item.gsm} GSM</span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
