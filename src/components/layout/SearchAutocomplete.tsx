'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2, Search, Tag, X } from 'lucide-react';
import { formatINR } from '@/lib/utils';
import type { SearchCategorySuggestion, SearchProductResult } from '@/lib/search';

interface SearchAutocompleteProps {
  className?: string;
  onNavigate?: () => void;
}

const RECENT_STORAGE_KEY = 'printreve_recent_searches';

export default function SearchAutocomplete({ className = '', onNavigate }: SearchAutocompleteProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<SearchCategorySuggestion[]>([]);
  const [products, setProducts] = useState<SearchProductResult[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [popularTerms, setPopularTerms] = useState<string[]>([
    'Round Neck T-Shirts',
    'V-Neck T-Shirts',
    'Oversized',
    'Polo T-Shirts',
    'Pullover Hoodies',
  ]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(RECENT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setRecentSearches(parsed.slice(0, 4));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}&limit=6`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Search unavailable');
        }
        setCategories(data.categories || []);
        setProducts(data.products || []);
        setSuggestions(data.suggestions || []);
        if (Array.isArray(data.popularTerms) && data.popularTerms.length > 0) {
          setPopularTerms(data.popularTerms);
        }
        setActiveIndex(-1);
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setError('Unable to load suggestions right now.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, query.trim() ? 180 : 0);

    return () => {
      clearTimeout(timer);
    };
  }, [query, isOpen]);

  const recordRecent = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    try {
      const next = [clean, ...recentSearches.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 4);
      setRecentSearches(next);
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const logSearchAnalytics = (payload: {
    term?: string;
    resultCount?: number;
    clickedSlug?: string;
    clickedCategory?: string;
  }) => {
    fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {});
  };

  const navigateTo = (href: string, analytics?: { clickedSlug?: string; clickedCategory?: string }) => {
    if (query.trim()) recordRecent(query.trim());
    logSearchAnalytics({
      term: query.trim(),
      resultCount: products.length,
      ...analytics,
    });
    setIsOpen(false);
    onNavigate?.();
    router.push(href);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (activeIndex >= 0) {
      const totalItems = categories.length + products.length;
      if (activeIndex < categories.length) {
        const cat = categories[activeIndex];
        navigateTo(cat.href, { clickedCategory: cat.label });
        return;
      }
      if (activeIndex < totalItems) {
        const prod = products[activeIndex - categories.length];
        navigateTo(`/products/${prod.slug}`, { clickedSlug: prod.slug });
        return;
      }
    }
    if (clean) {
      recordRecent(clean);
      logSearchAnalytics({ term: clean, resultCount: products.length });
    }
    setIsOpen(false);
    onNavigate?.();
    router.push(clean ? `/shop?q=${encodeURIComponent(clean)}` : '/shop');
  };

  const totalNavigable = categories.length + products.length;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }
    if (e.key === 'ArrowDown' && totalNavigable > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % totalNavigable);
    } else if (e.key === 'ArrowUp' && totalNavigable > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? totalNavigable - 1 : prev - 1));
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="relative flex items-center" role="search">
        <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 pointer-events-none" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search T-shirts, V-neck, hoodies..."
          aria-label="Search products and categories"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          className="w-full h-9 pl-8 pr-8 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-xs text-[#171717] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D97745] transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 text-[#6B7280] hover:text-[#171717] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 right-0 md:left-auto md:w-[420px] top-full mt-2 bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl shadow-xl z-50 overflow-hidden"
        >
          {loading && (
            <div className="px-4 py-3 text-xs text-[#6B7280] flex items-center gap-2 border-b border-[#E5E7EB]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D97745]" />
              <span>Searching catalog...</span>
            </div>
          )}

          {error && (
            <div className="p-4 text-xs text-rose-600">{error}</div>
          )}

          {!error && !query.trim() && (
            <div className="p-4 space-y-3">
              {recentSearches.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mb-1.5">
                    Recent Searches
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[11px] font-medium text-[#171717] cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mb-1.5">
                  Popular Categories
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {popularTerms.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[11px] font-medium text-[#171717] cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!error && query.trim() && (
            <div className="max-h-[70vh] overflow-y-auto divide-y divide-[#E5E7EB]">
              {/* Suggested Categories */}
              {categories.length > 0 && (
                <div className="p-2.5">
                  <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Categories
                  </p>
                  {categories.map((cat, idx) => (
                    <button
                      key={`${cat.mainCategory}-${cat.id}`}
                      type="button"
                      onClick={() => navigateTo(cat.href, { clickedCategory: cat.label })}
                      className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${
                        activeIndex === idx ? 'bg-[#F7F5F0] text-[#D97745]' : 'text-[#171717] hover:bg-[#F7F5F0]'
                      }`}
                    >
                      <span className="font-semibold flex items-center gap-2">
                        <Tag className="w-3 h-3 text-[#D97745]" />
                        <span>{cat.label}</span>
                      </span>
                      {cat.gsmHint && (
                        <span className="text-[10px] font-mono text-[#6B7280]">{cat.gsmHint}</span>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {/* Matching Products */}
              {products.length > 0 && (
                <div className="p-2.5">
                  <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Products
                  </p>
                  <div className="space-y-1">
                    {products.map((prod, pIdx) => {
                      const flatIndex = categories.length + pIdx;
                      return (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => navigateTo(`/products/${prod.slug}`, { clickedSlug: prod.slug })}
                          className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-3 transition-colors cursor-pointer ${
                            activeIndex === flatIndex ? 'bg-[#F7F5F0]' : 'hover:bg-[#F7F5F0]'
                          }`}
                        >
                          <div className="relative w-11 h-11 rounded-lg bg-[#F7F5F0] border border-[#E5E7EB] overflow-hidden shrink-0">
                            <Image
                              src={prod.image}
                              alt={prod.name}
                              fill
                              className="object-cover"
                              sizes="44px"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#171717] truncate">{prod.name}</p>
                            <p className="text-[11px] text-[#6B7280] truncate">
                              {prod.fabricLabel || prod.categoryLabel}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-bold font-mono text-[#171717]">
                              {formatINR(prod.basePrice)}
                            </p>
                            {prod.lowestBulkPrice && prod.minBulkQty && (
                              <p className="text-[10px] font-semibold text-[#D97745]">
                                {formatINR(prod.lowestBulkPrice)} ({prod.minBulkQty}+)
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Empty state when no products or categories matched */}
              {!loading && categories.length === 0 && products.length === 0 && (
                <div className="p-4 space-y-2.5 text-center">
                  <p className="text-xs font-semibold text-[#171717]">
                    No exact matches for &ldquo;{query}&rdquo;
                  </p>
                  {suggestions.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setQuery(s)}
                          className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[11px] font-medium text-[#171717] cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* View All Results Footer */}
              <div className="p-2 bg-[#F7F5F0]">
                <button
                  type="button"
                  onClick={() => navigateTo(`/shop?q=${encodeURIComponent(query.trim())}`)}
                  className="w-full py-2 px-3 rounded-xl text-xs font-bold text-[#D97745] hover:bg-[#FFFFFF] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span>View all results for &ldquo;{query.trim()}&rdquo;</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
