'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2 } from 'lucide-react';
import { Product } from '@/types';
import ProductCard from '@/components/catalog/ProductCard';

export default function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFeatured() {
      try {
        const res = await fetch('/api/products?status=Published&includeDetails=true');
        const data = await res.json();
        if (data.success && Array.isArray(data.products)) {
          const published = data.products.filter(
            (p: Product) => p.status === 'Published' || !p.status
          );
          setProducts(published.slice(0, 3));
        }
      } catch (err) {
        console.warn('Featured products load note:', err);
      } finally {
        setLoading(false);
      }
    }
    loadFeatured();
  }, []);

  if (!loading && products.length === 0) return null;

  return (
    <section className="w-full py-16 bg-[#F7F5F0] border-t border-[rgba(23,23,23,0.08)]">
      <div className="max-w-[1240px] mx-auto px-6">
        <div className="flex items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] tracking-tight">
              Featured Apparel
            </h2>
            <p className="text-[14px] text-[rgba(23,23,23,0.65)] mt-1">
              Compare fabric weights, fits and pricing across our most popular clothing.
            </p>
          </div>

          <Link
            href="/shop"
            className="text-[14px] font-semibold text-[#D97745] hover:text-[#C26233] inline-flex items-center gap-1 shrink-0 transition-colors"
          >
            <span>Shop All</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center items-center">
            <Loader2 className="w-6 h-6 text-[#D97745] animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
