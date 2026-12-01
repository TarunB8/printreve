'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { 
  Search, 
  ArrowUpDown, 
  ChevronRight, 
  PackageOpen, 
  Loader2, 
  ArrowLeft,
  Sparkles,
  Layers
} from 'lucide-react';
import { Product, Category } from '@/types';
import ProductCard from '@/components/catalog/ProductCard';

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export default function DynamicCategoryPage({ params }: CategoryPageProps) {
  const { slug } = use(params);

  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc'>('newest');

  useEffect(() => {
    async function loadCategoryData() {
      setLoading(true);
      try {
        // Fetch categories to find matching category by slug
        const catRes = await fetch('/api/categories');
        const catData = await catRes.json();

        if (!catData.success || !catData.categories) {
          return;
        }

        const foundCat = catData.categories.find(
          (c: Category) => c.slug.toLowerCase() === slug.toLowerCase()
        );

        if (!foundCat) {
          setCategory(null);
          setLoading(false);
          return;
        }

        setCategory(foundCat);

        // Fetch published products in this category
        const prodRes = await fetch(`/api/products?categoryId=${foundCat.id}&status=Published&includeDetails=true`);
        const prodData = await prodRes.json();

        if (prodData.success && prodData.products) {
          // Strictly show only published products
          setProducts(prodData.products.filter((p: Product) => p.status === 'Published' || !p.status));
        }
      } catch (err) {
        console.error('Error loading category page:', err);
      } finally {
        setLoading(false);
      }
    }

    loadCategoryData();
  }, [slug]);

  // Filtered & Sorted products
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.style?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.fabric?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  }).sort((a, b) => {
    const priceA = a.base_price || a.price || 0;
    const priceB = b.base_price || b.price || 0;

    if (sortBy === 'price-asc') return priceA - priceB;
    if (sortBy === 'price-desc') return priceB - priceA;
    return new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime();
  });

  if (!loading && !category) {
    return (
      <div className="min-h-[60vh] bg-[#F7F5F0] flex flex-col items-center justify-center p-6 text-center">
        <PackageOpen className="w-12 h-12 text-slate-300 mb-3" />
        <h2 className="text-xl font-bold text-slate-900">Category Not Found</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-md">
          The category &quot;{slug}&quot; could not be found or has been disabled.
        </p>
        <Link
          href="/shop"
          className="mt-4 px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
        >
          &larr; Back to Shop Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#F7F5F0] min-h-screen pb-24">
      {/* Category Hero Banner */}
      <section className="w-full bg-[#171717] text-white py-12 sm:py-16 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#D97745_1px,transparent_1px)] [background-size:16px_16px]" />

        <div className="max-w-[1240px] mx-auto px-6 relative z-10">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4 font-medium">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-white transition-colors">Shop</Link>
            <span>/</span>
            <span className="text-slate-200 font-semibold">{category?.name}</span>
          </div>

          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#D97745] text-xs font-semibold tracking-wider uppercase mb-3 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5" />
              Category Collection
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-black tracking-tight">
              {category?.name}
            </h1>
            <p className="text-sm text-slate-300 mt-2.5 max-w-xl leading-relaxed">
              {category?.description || `Explore our premium range of ${category?.name} manufactured with combed cotton and high-density fabrics.`}
            </p>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-[1240px] mx-auto px-6 pt-8">
        {/* Filter and Sort Bar */}
        <div className="bg-white rounded-2xl border border-[rgba(23,23,23,0.08)] p-4 shadow-sm mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-grow max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search in ${category?.name || 'category'}...`}
              className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-slate-400 bg-[#FAF9F5]"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <span className="text-xs text-slate-500 font-medium">
              {filteredProducts.length} product(s)
            </span>

            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white focus:outline-none"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-8 h-8 text-[#D97745] animate-spin mb-3" />
            <p className="text-sm font-medium text-slate-600">Loading {category?.name} from Supabase...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-20 text-center bg-white rounded-2xl border border-[rgba(23,23,23,0.08)] p-8">
            <PackageOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">
              No products available in &quot;{category?.name}&quot; yet
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              New garment styles are being crafted. You can also submit a custom bulk inquiry.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <Link
                href="/shop"
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors"
              >
                All Products
              </Link>
              <Link
                href="/bulk-orders"
                className="px-4 py-2 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold transition-colors"
              >
                Request Custom Bulk Quote
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6">
            {filteredProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
