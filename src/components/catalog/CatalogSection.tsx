'use client';

import React, { useState, useEffect } from 'react';
import { Product, ApparelCategory } from '@/types';
import ProductCard from './ProductCard';
import { Sparkles, SlidersHorizontal, ArrowRight, Loader2, PackageOpen } from 'lucide-react';
import Link from 'next/link';

export default function CatalogSection() {
  const [activeTab, setActiveTab] = useState<'all' | ApparelCategory | 'deals'>('all');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const query = activeTab === 'all' || activeTab === 'deals' ? '' : `?category=${activeTab}`;
        const res = await fetch(`/api/products${query}`);
        const data = await res.json();
        if (data.success && data.products) {
          if (activeTab === 'deals') {
            setProducts(data.products.filter((p: Product) => p.is_deal));
          } else {
            setProducts(data.products);
          }
        } else {
          setProducts([]);
        }
      } catch (err) {
        console.error('Failed to load products from API:', err);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [activeTab]);

  const tabs: { id: 'all' | ApparelCategory | 'deals'; label: string; count?: number }[] = [
    { id: 'all', label: 'All Collections' },
    { id: 'round-neck-t-shirts', label: 'Round Neck T-Shirts' },
    { id: 'polo-t-shirts', label: 'Polo T-Shirts' },
    { id: 'hoodies', label: 'Heavy Hoodies' },
    { id: 'deals', label: 'Top Deals %' },
  ];

  return (
    <section id="catalog" className="w-full py-16 sm:py-24 border-t border-[rgba(23,23,23,0.08)] bg-[#F7F5F0]">
      <div className="max-w-[1240px] mx-auto px-6">
        {/* Header with Title and Filter Tabs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[rgba(217,119,69,0.1)] text-[#D97745] text-[11px] font-semibold tracking-wider uppercase mb-3">
              <Sparkles className="w-3 h-3" />
              Direct Retail & Sampling
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl lg:text-[32px] font-bold text-[#171717] tracking-tight">
              Curated Garment Catalog
            </h2>
            <p className="text-[14px] text-[rgba(23,23,23,0.65)] mt-1 max-w-[540px]">
              Single blanks or custom DTF samples delivered in 48 hours. Volume discounts apply automatically as quantity increases.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`h-9 px-4 rounded-xl text-[12.5px] font-semibold transition-all duration-150 flex items-center gap-1.5 ${
                  activeTab === tab.id
                    ? 'bg-[#171717] text-white shadow-sm'
                    : 'bg-white border border-[rgba(23,23,23,0.12)] hover:border-[rgba(23,23,23,0.3)] text-[rgba(23,23,23,0.7)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid / Loading / Empty State */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-8 h-8 text-[#D97745] animate-spin mb-3" />
            <p className="text-sm font-medium text-[rgba(23,23,23,0.6)]">Loading live catalog from Supabase...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-[rgba(23,23,23,0.08)] p-8">
            <PackageOpen className="w-10 h-10 text-[rgba(23,23,23,0.3)] mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#171717]">No products in this category yet</h3>
            <p className="text-sm text-[rgba(23,23,23,0.5)] mt-1">Check back soon or request a custom quotation.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Bottom Banner to Bulk Orders */}
        <div className="mt-14 p-6 sm:p-8 rounded-2xl bg-white border border-[rgba(23,23,23,0.08)] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="font-heading text-[17px] font-bold text-[#171717]">
              Need 20+ pieces with mixed sizes and custom embroidery?
            </h4>
            <p className="text-[13px] text-[rgba(23,23,23,0.65)]">
              Use our live multi-variant matrix builder for instant quantity slabs and direct WhatsApp approval.
            </p>
          </div>
          <Link
            href="/bulk-orders"
            className="h-11 px-6 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-[13.5px] font-semibold shadow-sm transition-all flex items-center gap-2 shrink-0"
          >
            Open Bulk Matrix
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
