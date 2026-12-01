'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Search, PackageOpen, Loader2, RotateCcw } from 'lucide-react';
import { Product, Category } from '@/types';
import ProductCard from '@/components/catalog/ProductCard';
import QualityGuideStrip from '@/components/catalog/QualityGuideStrip';
import RecentlyViewedSection from '@/components/catalog/RecentlyViewedSection';

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedQuality, setSelectedQuality] = useState<string>('all');
  const [selectedGsmRange, setSelectedGsmRange] = useState<string>('all');
  const [selectedFit, setSelectedFit] = useState<string>('all');
  const [selectedColor, setSelectedColor] = useState<string>('all');
  const [selectedPriceRange, setSelectedPriceRange] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc'>('newest');

  useEffect(() => {
    async function loadShopData() {
      setLoading(true);
      try {
        const [prodRes, catRes] = await Promise.all([
          fetch('/api/products?status=Published&includeDetails=true'),
          fetch('/api/categories'),
        ]);

        const prodData = await prodRes.json();
        const catData = await catRes.json();

        if (prodData.success && prodData.products) {
          setProducts(prodData.products.filter((p: Product) => p.status === 'Published' || !p.status));
        }

        if (catData.success && catData.categories) {
          setCategories(catData.categories.filter((c: Category) => c.is_active));
        }
      } catch (err) {
        console.error('Failed to load shop data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadShopData();
  }, []);

  // Derive unique colours & fits from loaded products
  const availableColors = useMemo(() => {
    const names = new Set<string>();
    products.forEach((p) => {
      p.colors?.forEach((c) => {
        if (c.name) names.add(c.name);
      });
    });
    return Array.from(names).sort();
  }, [products]);

  const availableFits = useMemo(() => {
    const fits = new Set<string>();
    products.forEach((p) => {
      const f = p.fit || p.style;
      if (f) fits.add(f);
    });
    return Array.from(fits).sort();
  }, [products]);

  const availableQualities = useMemo(() => {
    const qs = new Set<string>();
    products.forEach((p) => {
      const q = p.quality_level || p.badge;
      if (q) qs.add(q);
    });
    return Array.from(qs).sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Search
        const matchesSearch =
          !searchQuery.trim() ||
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.style?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.fabric?.toLowerCase().includes(searchQuery.toLowerCase());

        // Category
        const catSlug = p.category_rel?.slug || p.category;
        const matchesCategory =
          selectedCategory === 'all' ||
          p.category_id === selectedCategory ||
          catSlug === selectedCategory ||
          (selectedCategory === 't-shirts' && (catSlug === 'round-neck-t-shirts' || catSlug === 'polo-t-shirts'));

        // Quality
        const qVal = (p.quality_level || p.badge || '').toLowerCase();
        const matchesQuality =
          selectedQuality === 'all' || qVal === selectedQuality.toLowerCase();

        // GSM Range
        const gsm = p.gsm || 0;
        let matchesGsm = true;
        if (selectedGsmRange === '160-180') matchesGsm = gsm >= 160 && gsm <= 180;
        else if (selectedGsmRange === '180-220') matchesGsm = gsm > 180 && gsm <= 220;
        else if (selectedGsmRange === '220-280') matchesGsm = gsm > 220 && gsm <= 280;
        else if (selectedGsmRange === '280-380') matchesGsm = gsm > 280 && gsm <= 380;
        else if (selectedGsmRange === '380+') matchesGsm = gsm > 380;

        // Fit
        const fitVal = (p.fit || p.style || '').toLowerCase();
        const matchesFit = selectedFit === 'all' || fitVal === selectedFit.toLowerCase();

        // Colour
        const matchesColor =
          selectedColor === 'all' ||
          p.colors?.some((c) => c.name.toLowerCase() === selectedColor.toLowerCase());

        // Price Range
        const price = p.base_price || p.price || 0;
        let matchesPrice = true;
        if (selectedPriceRange === 'under-500') matchesPrice = price < 500;
        else if (selectedPriceRange === '500-1000') matchesPrice = price >= 500 && price <= 1000;
        else if (selectedPriceRange === '1000-1500') matchesPrice = price > 1000 && price <= 1500;
        else if (selectedPriceRange === '1500+') matchesPrice = price > 1500;

        return (
          matchesSearch &&
          matchesCategory &&
          matchesQuality &&
          matchesGsm &&
          matchesFit &&
          matchesColor &&
          matchesPrice
        );
      })
      .sort((a, b) => {
        const priceA = a.base_price || a.price || 0;
        const priceB = b.base_price || b.price || 0;
        if (sortBy === 'price-asc') return priceA - priceB;
        if (sortBy === 'price-desc') return priceB - priceA;
        return new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime();
      });
  }, [
    products,
    searchQuery,
    selectedCategory,
    selectedQuality,
    selectedGsmRange,
    selectedFit,
    selectedColor,
    selectedPriceRange,
    sortBy,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedQuality('all');
    setSelectedGsmRange('all');
    setSelectedFit('all');
    setSelectedColor('all');
    setSelectedPriceRange('all');
    setSortBy('newest');
  };

  return (
    <div className="w-full bg-[#F7F5F0] min-h-screen pb-24">
      {/* Header Banner */}
      <section className="w-full bg-[#171717] text-white py-12 sm:py-16">
        <div className="max-w-[1240px] mx-auto px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h1 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight">
              Shop
            </h1>
            <p className="text-sm sm:text-base text-slate-300 mt-2">
              Browse T-shirts, hoodies and caps across lightweight, regular, heavyweight and oversized qualities.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/shop/${c.slug}`}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-[1240px] mx-auto px-6 pt-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-6 font-medium">
          <Link href="/" className="hover:text-slate-900">Home</Link>
          <span>/</span>
          <span className="text-slate-900 font-semibold">Shop</span>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl border border-[rgba(23,23,23,0.08)] p-5 shadow-xs mb-8 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Search */}
            <div className="relative flex-grow max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product name, fabric, or style..."
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-slate-400 bg-[#FAF9F5]"
              />
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`h-9 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-[#171717] text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCategory(c.id)}
                  className={`h-9 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    selectedCategory === c.id
                      ? 'bg-[#171717] text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Attribute Filter Dropdowns */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-3 border-t border-slate-100">
            <select
              value={selectedQuality}
              onChange={(e) => setSelectedQuality(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-medium text-slate-700"
            >
              <option value="all">Quality: All</option>
              {availableQualities.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>

            <select
              value={selectedGsmRange}
              onChange={(e) => setSelectedGsmRange(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-medium text-slate-700"
            >
              <option value="all">GSM: All</option>
              <option value="160-180">160–180 GSM</option>
              <option value="180-220">180–220 GSM</option>
              <option value="220-280">220–280 GSM</option>
              <option value="280-380">280–380 GSM</option>
              <option value="380+">380+ GSM</option>
            </select>

            <select
              value={selectedFit}
              onChange={(e) => setSelectedFit(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-medium text-slate-700"
            >
              <option value="all">Fit: All</option>
              {availableFits.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <select
              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-medium text-slate-700"
            >
              <option value="all">Colour: All</option>
              {availableColors.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={selectedPriceRange}
              onChange={(e) => setSelectedPriceRange(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-medium text-slate-700"
            >
              <option value="all">Price: All</option>
              <option value="under-500">Under ₹500</option>
              <option value="500-1000">₹500 – ₹1,000</option>
              <option value="1000-1500">₹1,000 – ₹1,500</option>
              <option value="1500+">₹1,500+</option>
            </select>

            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-medium text-slate-700"
              >
                <option value="newest">Sort: Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
              <button
                type="button"
                onClick={resetFilters}
                title="Reset filters"
                className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Quality Comparison Guide */}
        <QualityGuideStrip />

        {/* Product Grid */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-8 h-8 text-[#D97745] animate-spin mb-3" />
            <p className="text-sm font-medium text-slate-600">Loading products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-20 bg-white rounded-3xl border border-[rgba(23,23,23,0.08)] flex flex-col items-center justify-center text-center p-6">
            <PackageOpen className="w-12 h-12 text-slate-300 mb-3" />
            <h3 className="text-lg font-bold text-slate-900">No matching products found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md">
              Try clearing some filters to see more clothing options.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-5 py-2.5 rounded-xl bg-[#171717] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        {/* Recently Viewed Shelf */}
        <RecentlyViewedSection />
      </div>
    </div>
  );
}
