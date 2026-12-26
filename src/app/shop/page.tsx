'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, PackageOpen, RotateCcw, AlertCircle, RefreshCw } from 'lucide-react';
import { Product } from '@/types';
import ProductCard from '@/components/catalog/ProductCard';
import QualityGuideStrip from '@/components/catalog/QualityGuideStrip';
import RecentlyViewedSection from '@/components/catalog/RecentlyViewedSection';
import {
  HOODIE_VARIETIES,
  TSHIRT_VARIETIES,
  isSupportedApparelProduct,
  resolveMainCategory,
} from '@/lib/catalogScope';
import { getSuggestedAlternatives, rankCategories, rankProducts } from '@/lib/search';

function ShopContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const initialType = searchParams.get('type') || 'all';
  const initialQuery = searchParams.get('q') || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [teamCollection, setTeamCollection] = useState(searchParams.get('collection') === 'team');
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialCategory === 't-shirts' || initialCategory === 'hoodies' ? initialCategory : 'all'
  );
  const [selectedType, setSelectedType] = useState<string>(initialType);
  const [selectedFabric, setSelectedFabric] = useState<string>('all');
  const [selectedGsmRange, setSelectedGsmRange] = useState<string>('all');
  const [selectedFit, setSelectedFit] = useState<string>('all');
  const [selectedColor, setSelectedColor] = useState<string>('all');
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [selectedPriceRange, setSelectedPriceRange] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recommended' | 'gsm-asc' | 'gsm-desc' | 'price-asc' | 'price-desc'>('recommended');

  useEffect(() => {
    const qParam = searchParams.get('q');
    const catParam = searchParams.get('category');
    const typeParam = searchParams.get('type');
    setTeamCollection(searchParams.get('collection') === 'team');
    if (qParam !== null) setSearchQuery(qParam);
    if (catParam === 't-shirts' || catParam === 'hoodies' || catParam === 'all') {
      setSelectedCategory(catParam);
    }
    if (typeParam !== null) setSelectedType(typeParam || 'all');
  }, [searchParams]);

  const loadShopData = async () => {
    setLoading(true);
    setApiError(null);
    try {
      const prodRes = await fetch('/api/products?status=Published&includeDetails=true');
      const prodData = await prodRes.json();

      if (!prodRes.ok || !prodData.success) {
        throw new Error(prodData.error || 'Failed to fetch product catalog.');
      }

      const raw: Product[] = Array.isArray(prodData.products) ? prodData.products : [];
      setProducts(raw.filter((p) => isSupportedApparelProduct(p)));
    } catch (err: any) {
      console.error('Failed to load shop data:', err);
      setApiError(err.message || 'Unable to load products right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShopData();
  }, []);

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

  const availableFabrics = useMemo(() => {
    const fabs = new Set<string>();
    products.forEach((p) => {
      if (p.fabric) fabs.add(p.fabric.split(',')[0].trim());
    });
    return Array.from(fabs).sort();
  }, [products]);

  const availableSizes = useMemo(() => {
    const sz = new Set<string>();
    products.forEach((p) => {
      p.sizes?.forEach((s) => sz.add(s));
    });
    return sz.size > 0 ? Array.from(sz) : ['S', 'M', 'L', 'XL', 'XXL'];
  }, [products]);

  const availableGsmBuckets = useMemo(() => {
    const buckets = [
      { id: 'under-180', label: 'Below 180 GSM', match: (g: number) => g > 0 && g < 180 },
      { id: '180-199', label: '180–199 GSM', match: (g: number) => g >= 180 && g <= 199 },
      { id: '200-219', label: '200–219 GSM', match: (g: number) => g >= 200 && g <= 219 },
      { id: '220-249', label: '220–249 GSM', match: (g: number) => g >= 220 && g <= 249 },
      { id: '250+', label: '250+ GSM', match: (g: number) => g >= 250 },
    ];
    return buckets.filter((b) => products.some((p) => b.match(Number(p.gsm || 0))));
  }, [products]);

  const varietyOptions = useMemo(() => {
    if (selectedCategory === 't-shirts') return TSHIRT_VARIETIES;
    if (selectedCategory === 'hoodies') return HOODIE_VARIETIES;
    return [...TSHIRT_VARIETIES, ...HOODIE_VARIETIES];
  }, [selectedCategory]);

  const matchingCategoryChips = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return rankCategories(searchQuery, 4);
  }, [searchQuery]);

  const filteredProducts = useMemo(() => {
    let baseList = products;
    const scoreMap = new Map<string, number>();

    if (searchQuery.trim()) {
      const ranked = rankProducts(products, searchQuery, 100);
      ranked.forEach((r) => scoreMap.set(r.id, r.score));
      baseList = products.filter((p) => scoreMap.has(p.id));
    }

    return baseList
      .filter((p) => {
        const mainCat = resolveMainCategory(p);
        const matchesCategory = selectedCategory === 'all' || mainCat === selectedCategory;
        const collectionText = `${p.collection_name || ''} ${p.intended_usage || ''} ${p.name}`;
        const matchesCollection = !teamCollection || /\b(team|corporate|uniforms?)\b/i.test(collectionText);

        const haystack = `${p.name} ${p.slug} ${p.style || ''} ${p.fabric || ''} ${p.fit || ''}`.toLowerCase();
        const matchesType =
          selectedType === 'all' ||
          haystack.includes(selectedType.replace(/-/g, ' ')) ||
          haystack.includes(selectedType);

        const matchesFabric =
          selectedFabric === 'all' ||
          (p.fabric || '').toLowerCase().includes(selectedFabric.toLowerCase());

        const gsm = Number(p.gsm || 0);
        let matchesGsm = true;
        if (selectedGsmRange === 'under-180') matchesGsm = gsm > 0 && gsm < 180;
        else if (selectedGsmRange === '180-199') matchesGsm = gsm >= 180 && gsm <= 199;
        else if (selectedGsmRange === '200-219') matchesGsm = gsm >= 200 && gsm <= 219;
        else if (selectedGsmRange === '220-249') matchesGsm = gsm >= 220 && gsm <= 249;
        else if (selectedGsmRange === '250+') matchesGsm = gsm >= 250;

        const fitVal = (p.fit || p.style || '').toLowerCase();
        const matchesFit = selectedFit === 'all' || fitVal === selectedFit.toLowerCase();

        const matchesColor =
          selectedColor === 'all' ||
          p.colors?.some((c) => c.name.toLowerCase() === selectedColor.toLowerCase());

        const matchesSize =
          selectedSize === 'all' ||
          p.sizes?.some((s) => s.toLowerCase() === selectedSize.toLowerCase()) ||
          p.variants?.some((v) => v.size.toLowerCase() === selectedSize.toLowerCase());

        const price = Number(p.base_price || p.price || 0);
        let matchesPrice = true;
        if (selectedPriceRange === 'under-500') matchesPrice = price < 500;
        else if (selectedPriceRange === '500-1000') matchesPrice = price >= 500 && price <= 1000;
        else if (selectedPriceRange === '1000-1500') matchesPrice = price > 1000 && price <= 1500;
        else if (selectedPriceRange === '1500+') matchesPrice = price > 1500;

        return (
          matchesCategory &&
          matchesCollection &&
          matchesType &&
          matchesFabric &&
          matchesGsm &&
          matchesFit &&
          matchesColor &&
          matchesSize &&
          matchesPrice
        );
      })
      .sort((a, b) => {
        if (searchQuery.trim()) {
          const sa = scoreMap.get(a.id) || 0;
          const sb = scoreMap.get(b.id) || 0;
          if (sa !== sb) return sb - sa;
        }
        const priceA = Number(a.base_price || a.price || 0);
        const priceB = Number(b.base_price || b.price || 0);
        const gsmA = Number(a.gsm || 999);
        const gsmB = Number(b.gsm || 999);
        const orderA = Number(a.display_order ?? 100);
        const orderB = Number(b.display_order ?? 100);
        if (sortBy === 'gsm-asc') return gsmA - gsmB || priceA - priceB;
        if (sortBy === 'gsm-desc') return gsmB - gsmA || priceB - priceA;
        if (sortBy === 'price-asc') return priceA - priceB;
        if (sortBy === 'price-desc') return priceB - priceA;
        return orderA - orderB || gsmA - gsmB;
      });
  }, [
    products,
    teamCollection,
    searchQuery,
    selectedCategory,
    selectedType,
    selectedFabric,
    selectedGsmRange,
    selectedFit,
    selectedColor,
    selectedSize,
    selectedPriceRange,
    sortBy,
  ]);

  const resetFilters = () => {
    setTeamCollection(false);
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedType('all');
    setSelectedFabric('all');
    setSelectedGsmRange('all');
    setSelectedFit('all');
    setSelectedColor('all');
    setSelectedSize('all');
    setSelectedPriceRange('all');
    setSortBy('recommended');
  };

  return (
    <div className="w-full bg-[#F7F5F0] text-[#171717] min-h-screen pb-24">
      {/* Header Banner */}
      <section className="w-full bg-[#FFFFFF] border-b border-[#E5E7EB] py-10 sm:py-12">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D97745] mb-1">
              PrintReve Apparel Catalog
            </p>
            <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-[#171717]">
              Custom T-Shirts &amp; Hoodies
            </h1>
            <p className="text-sm text-[#6B7280] mt-2">
              Browse T-shirts and hoodies across lightweight, combed cotton, heavyweight, oversized, polo, fleece, and zip-up varieties.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/shop/t-shirts"
              className="px-4 py-2 rounded-xl bg-[#171717] hover:bg-[#2c2c2c] text-xs font-semibold text-white transition-colors"
            >
              T-Shirts
            </Link>
            <Link
              href="/shop/hoodies"
              className="px-4 py-2 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-xs font-semibold text-white transition-colors"
            >
              Hoodies
            </Link>
            <button type="button" aria-pressed={teamCollection} onClick={() => setTeamCollection(!teamCollection)} className="px-4 py-2 rounded-xl border border-slate-500/50 text-xs font-semibold">
              {teamCollection ? 'Clear Team / Corporate' : 'Team / Corporate'}
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#6B7280] mb-6 font-medium">
          <Link href="/" className="hover:text-[#171717]">Home</Link>
          <span>/</span>
          <span className="text-[#171717] font-semibold">Shop</span>
        </div>

        {/* Filter Bar */}
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E5E7EB] p-5 mb-8 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="relative flex-grow max-w-md">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product name, fabric, GSM, or fit..."
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#E5E7EB] text-xs sm:text-sm text-[#171717] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D97745] bg-[#F7F5F0]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: 'All Apparel' },
                { id: 't-shirts', label: 'T-Shirts' },
                { id: 'hoodies', label: 'Hoodies' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setSelectedType('all');
                  }}
                  className={`h-9 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-[#171717] text-white'
                      : 'bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[#171717]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Attribute Filter Dropdowns */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 pt-3 border-t border-[#E5E7EB]">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              aria-label="Filter by product type"
              className="h-9 px-2.5 rounded-xl border border-[#E5E7EB] bg-[#F7F5F0] text-xs font-medium text-[#171717]"
            >
              <option value="all">Type: All</option>
              {varietyOptions.map((v) => (
                <option key={`${v.id}-${v.label}`} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>

            <select
              value={selectedFabric}
              onChange={(e) => setSelectedFabric(e.target.value)}
              aria-label="Filter by fabric"
              className="h-9 px-2.5 rounded-xl border border-[#E5E7EB] bg-[#F7F5F0] text-xs font-medium text-[#171717]"
            >
              <option value="all">Fabric: All</option>
              {availableFabrics.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>

            <select
              value={selectedGsmRange}
              onChange={(e) => setSelectedGsmRange(e.target.value)}
              aria-label="Filter by GSM"
              className="h-9 px-2.5 rounded-xl border border-[#E5E7EB] bg-[#F7F5F0] text-xs font-medium text-[#171717]"
            >
              <option value="all">GSM: All</option>
              {availableGsmBuckets.map((b) => (
                <option key={b.id} value={b.id}>{b.label}</option>
              ))}
            </select>

            <select
              value={selectedFit}
              onChange={(e) => setSelectedFit(e.target.value)}
              aria-label="Filter by fit"
              className="h-9 px-2.5 rounded-xl border border-[#E5E7EB] bg-[#F7F5F0] text-xs font-medium text-[#171717]"
            >
              <option value="all">Fit: All</option>
              {availableFits.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>

            <select
              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value)}
              aria-label="Filter by colour"
              className="h-9 px-2.5 rounded-xl border border-[#E5E7EB] bg-[#F7F5F0] text-xs font-medium text-[#171717]"
            >
              <option value="all">Colour: All</option>
              {availableColors.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={selectedSize}
              onChange={(e) => setSelectedSize(e.target.value)}
              aria-label="Filter by size"
              className="h-9 px-2.5 rounded-xl border border-[#E5E7EB] bg-[#F7F5F0] text-xs font-medium text-[#171717]"
            >
              <option value="all">Size: All</option>
              {availableSizes.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={selectedPriceRange}
              onChange={(e) => setSelectedPriceRange(e.target.value)}
              aria-label="Filter by price range"
              className="h-9 px-2.5 rounded-xl border border-[#E5E7EB] bg-[#F7F5F0] text-xs font-medium text-[#171717]"
            >
              <option value="all">Price: All</option>
              <option value="under-500">Under ₹500</option>
              <option value="500-1000">₹500 – ₹1,000</option>
              <option value="1000-1500">₹1,000 – ₹1,500</option>
              <option value="1500+">₹1,500+</option>
            </select>

            <div className="flex items-center gap-1.5">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort products"
                className="flex-1 min-w-0 h-9 px-2.5 rounded-xl border border-[#E5E7EB] bg-[#F7F5F0] text-xs font-medium text-[#171717]"
              >
                <option value="recommended">Recommended</option>
                <option value="gsm-asc">GSM: Low–High</option>
                <option value="gsm-desc">GSM: High–Low</option>
                <option value="price-asc">Price: Low–High</option>
                <option value="price-desc">Price: High–Low</option>
              </select>
              <button
                type="button"
                onClick={resetFilters}
                title="Reset filters"
                aria-label="Reset filters"
                className="h-9 w-9 shrink-0 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] flex items-center justify-center text-[#6B7280] hover:text-[#171717] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <QualityGuideStrip />

        {matchingCategoryChips.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#6B7280]">Matching Categories:</span>
            {matchingCategoryChips.map((cat) => (
              <Link
                key={`${cat.mainCategory}-${cat.id}`}
                href={cat.href}
                className="px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#D97745] text-xs font-semibold text-[#171717] transition-colors"
              >
                {cat.label}
              </Link>
            ))}
          </div>
        )}

        {/* Product Grid: 4 col desktop, 3 col medium, 2 col mobile */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-4 h-[360px] animate-pulse">
                <div className="w-full aspect-square rounded-xl bg-[#F7F5F0] mb-4" />
                <div className="h-4 w-3/4 bg-[#E5E7EB] rounded mb-2" />
                <div className="h-3 w-1/2 bg-[#F7F5F0] rounded" />
              </div>
            ))}
          </div>
        ) : apiError ? (
          <div className="py-16 bg-[#FFFFFF] rounded-3xl border border-[#E5E7EB] flex flex-col items-center justify-center text-center p-6">
            <AlertCircle className="w-10 h-10 text-rose-500 mb-3" />
            <h3 className="text-base font-bold text-[#171717]">Could not load products</h3>
            <p className="text-xs text-[#6B7280] mt-1 max-w-md">{apiError}</p>
            <button
              type="button"
              onClick={loadShopData}
              className="mt-4 px-5 py-2.5 rounded-xl bg-[#171717] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 bg-[#FFFFFF] rounded-3xl border border-[#E5E7EB] flex flex-col items-center justify-center text-center p-6 space-y-4">
            <PackageOpen className="w-12 h-12 text-[#6B7280]/40" />
            <div>
              <h3 className="text-lg font-bold text-[#171717]">
                {searchQuery.trim()
                  ? `No products matched "${searchQuery}"`
                  : 'No matching products found'}
              </h3>
              <p className="text-xs text-[#6B7280] mt-1 max-w-md">
                Try clearing some filters or exploring our popular T-shirt and hoodie categories below.
              </p>
            </div>
            {searchQuery.trim() && (
              <div className="flex flex-wrap justify-center gap-2">
                {getSuggestedAlternatives(searchQuery).map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setSearchQuery(term)}
                    className="px-3 py-1.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-xs font-semibold text-[#171717] cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-xl bg-[#171717] text-white text-xs font-semibold hover:bg-[#2c2c2c] cursor-pointer"
              >
                Clear All Filters
              </button>
              <Link
                href="/shop/t-shirts"
                className="px-5 py-2.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-xs font-semibold text-[#171717] hover:border-[#D97745]"
              >
                Browse T-Shirts
              </Link>
              <Link
                href="/shop/hoodies"
                className="px-5 py-2.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-xs font-semibold text-[#171717] hover:border-[#D97745]"
              >
                Browse Hoodies
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        <RecentlyViewedSection />
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full bg-[#F7F5F0] min-h-screen py-16 px-6 max-w-[1260px] mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-4 h-[360px] animate-pulse" />
            ))}
          </div>
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
