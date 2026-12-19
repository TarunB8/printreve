'use client';

import React, { useState, useEffect, use, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, ArrowUpDown, PackageOpen, AlertCircle, RefreshCw } from 'lucide-react';
import { Product } from '@/types';
import ProductCard from '@/components/catalog/ProductCard';
import { HOODIE_VARIETIES, TSHIRT_VARIETIES, resolveMainCategory } from '@/lib/catalogScope';
import { rankProducts } from '@/lib/search';
import { formatINR } from '@/lib/utils';

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

function CategoryPageInner({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const initialType = searchParams.get('type') || 'all';

  const normalizedSlug = slug.toLowerCase();
  const isTshirts =
    normalizedSlug === 't-shirts' ||
    normalizedSlug === 'round-neck-t-shirts' ||
    normalizedSlug === 'polo-t-shirts';
  const isHoodies = normalizedSlug === 'hoodies';
  const isSupported = isTshirts || isHoodies;

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState(initialType);
  const [sortBy, setSortBy] = useState<'recommended' | 'gsm-asc' | 'gsm-desc' | 'price-asc' | 'price-desc'>('recommended');

  useEffect(() => {
    const t = searchParams.get('type');
    setSelectedType(t || 'all');
  }, [searchParams]);

  const loadCategoryData = async () => {
    if (!isSupported) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setApiError(null);
    try {
      const targetCat = isHoodies ? 'hoodies' : 't-shirts';
      const prodRes = await fetch(`/api/products?category=${targetCat}&status=Published&includeDetails=true`);
      const prodData = await prodRes.json();

      if (!prodRes.ok || !prodData.success) {
        throw new Error(prodData.error || 'Failed to load products.');
      }

      const list: Product[] = Array.isArray(prodData.products) ? prodData.products : [];
      setProducts(list.filter((p) => resolveMainCategory(p) === targetCat));
    } catch (err: any) {
      setApiError(err.message || 'Unable to load category products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategoryData();
  }, [slug]);

  if (!isSupported) {
    return (
      <div className="min-h-[60vh] bg-[#F7F5F0] flex flex-col items-center justify-center p-6 text-center">
        <PackageOpen className="w-12 h-12 text-[#6B7280]/50 mb-3" />
        <h2 className="font-heading text-xl font-bold text-[#171717]">
          Browse T-Shirts &amp; Hoodies
        </h2>
        <p className="text-sm text-[#6B7280] mt-1 max-w-md">
          PrintReve currently specializes exclusively in custom printed T-shirts and hoodies.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/shop/t-shirts"
            className="px-5 py-2.5 rounded-xl bg-[#171717] text-white text-xs font-semibold hover:bg-[#2c2c2c]"
          >
            Shop T-Shirts
          </Link>
          <Link
            href="/shop/hoodies"
            className="px-5 py-2.5 rounded-xl bg-[#D97745] text-white text-xs font-semibold hover:bg-[#C26233]"
          >
            Shop Hoodies
          </Link>
        </div>
      </div>
    );
  }

  const varieties = isHoodies ? HOODIE_VARIETIES : TSHIRT_VARIETIES;
  const pageTitle = isHoodies ? 'Custom Hoodies' : 'Custom T-Shirts';
  const pageSubtitle = isHoodies
    ? 'Lightweight, classic pullover, premium fleece, heavyweight, oversized, and zip-up hoodies.'
    : 'Regular round-neck, promotional, combed cotton, heavyweight, oversized, polo, full-sleeve, and sports T-shirts.';

  const filteredProducts = (() => {
    let baseList = products;
    const scoreMap = new Map<string, number>();

    if (searchQuery.trim()) {
      const ranked = rankProducts(products, searchQuery, 100);
      ranked.forEach((r) => scoreMap.set(r.id, r.score));
      baseList = products.filter((p) => scoreMap.has(p.id));
    }

    return baseList
      .filter((p) => {
        const haystack = `${p.name} ${p.slug} ${p.style || ''} ${p.fabric || ''} ${p.fit || ''}`.toLowerCase();
        const matchesType =
          selectedType === 'all' ||
          haystack.includes(selectedType.replace(/-/g, ' ')) ||
          haystack.includes(selectedType);

        return matchesType;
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
  })();

  return (
    <div className="w-full bg-[#F7F5F0] text-[#171717] min-h-screen pb-24">
      <section className="w-full bg-[#FFFFFF] border-b border-[#E5E7EB] py-10 sm:py-12">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-[#6B7280] mb-3 font-medium">
            <Link href="/" className="hover:text-[#171717]">Home</Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-[#171717]">Shop</Link>
            <span>/</span>
            <span className="text-[#171717] font-semibold">{pageTitle}</span>
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-[#171717]">
            {pageTitle}
          </h1>
          <p className="text-sm text-[#6B7280] mt-2 max-w-2xl">{pageSubtitle}</p>

          {/* Variety Filter Pills */}
          <div className="flex flex-wrap gap-2 mt-5">
            <button
              type="button"
              onClick={() => setSelectedType('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                selectedType === 'all'
                  ? 'bg-[#171717] text-white'
                  : 'bg-[#F7F5F0] border border-[#E5E7EB] text-[#171717] hover:border-[#D97745]'
              }`}
            >
              All {pageTitle}
            </button>
            {varieties.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedType(v.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  selectedType === v.id
                    ? 'bg-[#D97745] text-white'
                    : 'bg-[#F7F5F0] border border-[#E5E7EB] text-[#171717] hover:border-[#D97745]'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-8">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E5E7EB] p-4 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-grow max-w-sm">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search in ${pageTitle}...`}
              className="w-full h-10 pl-10 pr-4 rounded-xl border border-[#E5E7EB] text-xs sm:text-sm text-[#171717] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D97745] bg-[#F7F5F0]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
            <span className="text-xs text-[#6B7280] font-medium">
              {filteredProducts.length} product(s)
            </span>
            <div className="flex items-center gap-2 border-l border-[#E5E7EB] pl-3">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="h-9 px-3 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#171717] bg-[#F7F5F0] focus:outline-none"
              >
                <option value="recommended">Recommended</option>
                <option value="gsm-asc">GSM: Low to High</option>
                <option value="gsm-desc">GSM: High to Low</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-4 h-[360px] animate-pulse">
                <div className="w-full aspect-square rounded-xl bg-[#F7F5F0] mb-4" />
                <div className="h-4 w-3/4 bg-[#E5E7EB] rounded mb-2" />
                <div className="h-3 w-1/2 bg-[#F7F5F0] rounded" />
              </div>
            ))}
          </div>
        ) : apiError ? (
          <div className="py-16 text-center bg-[#FFFFFF] rounded-2xl border border-[#E5E7EB] p-8">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#171717]">Could not load {pageTitle}</h3>
            <p className="text-xs text-[#6B7280] mt-1">{apiError}</p>
            <button
              type="button"
              onClick={loadCategoryData}
              className="mt-4 px-5 py-2.5 rounded-xl bg-[#171717] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 text-center bg-[#FFFFFF] rounded-2xl border border-[#E5E7EB] p-8">
            <PackageOpen className="w-12 h-12 text-[#6B7280]/40 mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#171717]">
              No matching {pageTitle.toLowerCase()} found
            </h3>
            <p className="text-xs text-[#6B7280] mt-1 max-w-sm mx-auto">
              Try clearing your variety filter or browse the full catalog.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedType('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-[#171717] text-xs font-semibold cursor-pointer"
              >
                Show All {pageTitle}
              </button>
              <Link
                href="/shop"
                className="px-4 py-2 rounded-xl bg-[#D97745] text-white text-xs font-semibold"
              >
                Full Catalog
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>

            {filteredProducts.length >= 2 && (
              <section className="mt-12 bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 sm:p-6">
                <h2 className="font-heading text-lg font-bold text-[#171717] mb-1">
                  Compare GSM &amp; Material Options
                </h2>
                <p className="text-xs text-[#6B7280] mb-4">
                  Compare fabric weight, material, fit, and starting bulk prices across {pageTitle.toLowerCase()}.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse min-w-[520px]">
                    <thead>
                      <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                        <th className="py-2.5 pr-4 font-semibold">Specification</th>
                        {filteredProducts.slice(0, 4).map((p) => (
                          <th key={p.id} className="py-2.5 px-3 font-bold text-[#171717]">
                            <Link href={`/products/${p.slug}`} className="hover:text-[#D97745]">
                              {p.name}
                            </Link>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      <tr>
                        <td className="py-2.5 pr-4 font-medium text-[#6B7280]">GSM</td>
                        {filteredProducts.slice(0, 4).map((p) => (
                          <td key={p.id} className="py-2.5 px-3 font-mono font-semibold text-[#171717]">
                            {p.gsm ? `${p.gsm} GSM` : '—'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-medium text-[#6B7280]">Material</td>
                        {filteredProducts.slice(0, 4).map((p) => (
                          <td key={p.id} className="py-2.5 px-3 text-[#171717]">
                            {p.fabric || '—'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-medium text-[#6B7280]">Fit</td>
                        {filteredProducts.slice(0, 4).map((p) => (
                          <td key={p.id} className="py-2.5 px-3 text-[#171717]">
                            {p.fit || p.style || 'Regular Fit'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-medium text-[#6B7280]">Retail Price</td>
                        {filteredProducts.slice(0, 4).map((p) => (
                          <td key={p.id} className="py-2.5 px-3 font-mono font-bold text-[#171717]">
                            {formatINR(Number(p.base_price || p.price || 0))}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-medium text-[#6B7280]">Bulk Starting Price</td>
                        {filteredProducts.slice(0, 4).map((p) => {
                          const tiers = (p.bulk_price_tiers || []).filter((t) => t.is_active !== false);
                          const best = tiers.slice().sort((a, b) => Number(a.unit_price) - Number(b.unit_price))[0];
                          return (
                            <td key={p.id} className="py-2.5 px-3 font-semibold text-[#D97745]">
                              {best ? `From ${formatINR(best.unit_price)} (${best.min_quantity}+ pcs)` : 'On product page'}
                            </td>
                          );
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function DynamicCategoryPage({ params }: CategoryPageProps) {
  const { slug } = use(params);
  return (
    <Suspense
      fallback={
        <div className="w-full bg-[#F7F5F0] min-h-screen py-16 px-6 max-w-[1260px] mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-4 h-[360px] animate-pulse" />
            ))}
          </div>
        </div>
      }
    >
      <CategoryPageInner slug={slug} />
    </Suspense>
  );
}
