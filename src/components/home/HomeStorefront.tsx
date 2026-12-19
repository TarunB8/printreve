'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Layers,
  MessageCircle,
  PackageCheck,
  Palette,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { Product } from '@/types';
import ProductCard from '@/components/catalog/ProductCard';
import GoogleReviewsSection from '@/components/home/GoogleReviewsSection';
import { ProductSkeleton } from '@/components/ui/ProductSkeleton';
import {
  HOODIE_VARIETIES,
  PURPOSE_SEGMENTS,
  TSHIRT_VARIETIES,
  resolveMainCategory,
} from '@/lib/catalogScope';
import { formatINR } from '@/lib/utils';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

const HERO_GALLERY = [
  {
    src: '/images/apparel/tee-combed-ivory.jpg',
    label: 'Combed Cotton Round-Neck',
    sub: '180–240 GSM · Front Chest Print',
  },
  {
    src: '/images/apparel/hoodie-pullover-charcoal.jpg',
    label: 'Premium Fleece Hoodies',
    sub: '320–400 GSM · Pullover Fleece',
  },
  {
    src: '/images/apparel/tee-oversized-black.jpg',
    label: 'Oversized & Back-Print Tees',
    sub: 'Heavyweight Streetwear Cotton',
  },
  {
    src: '/images/apparel/hoodie-zipup-navy.jpg',
    label: 'Zip-Up & Team Hoodies',
    sub: 'Custom Brand & Event Layering',
  },
];

const BUDGET_BANDS = [
  {
    label: 'Under ₹199',
    note: 'Bulk 100+ promotional & event tees',
    href: '/shop?maxPrice=199',
    tag: 'Bulk Slab Rate',
  },
  {
    label: '₹199 – ₹299',
    note: 'Team runs & college fest cotton tees',
    href: '/shop?minPrice=199&maxPrice=299',
    tag: 'Volume Savings',
  },
  {
    label: '₹299 – ₹499',
    note: 'Single-piece & small-batch combed tees',
    href: '/shop?minPrice=299&maxPrice=499',
    tag: 'Retail & Small Batch',
  },
  {
    label: 'Above ₹499',
    note: 'Heavyweight oversized tees & fleece hoodies',
    href: '/shop?minPrice=499',
    tag: 'Heavyweight & Fleece',
  },
];

const ORDER_STEPS = [
  {
    step: '01',
    title: 'Choose Your Product',
    body: 'Pick your T-shirt or hoodie style, fabric GSM, and fit from our catalog.',
  },
  {
    step: '02',
    title: 'Select Quantity, Colors & Sizes',
    body: 'Split quantities across S, M, L, XL, and XXL to unlock automatic volume pricing.',
  },
  {
    step: '03',
    title: 'Upload or Customize Your Design',
    body: 'Upload your logo, add custom text, select chest/back placement, or use the optional studio.',
  },
  {
    step: '04',
    title: 'Review Pricing & Place Order',
    body: 'Confirm your transparent per-piece breakdown and receive a digital proof before printing.',
  },
];

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Consistent Combed Cotton & Fleece',
    body: 'Bio-washed T-shirts (160–240 GSM) and brushed fleece hoodies (280–400 GSM) built for regular wear.',
  },
  {
    icon: Layers,
    title: 'Multi-Size Bulk Ordering',
    body: 'Mix S through XXL in one order on a single product page and get combined quantity slab pricing.',
  },
  {
    icon: Palette,
    title: 'DTF, Screen & Embroidery',
    body: 'Full-colour DTF transfers, bulk screen prints, and logo embroidery matched to your fabric.',
  },
  {
    icon: PackageCheck,
    title: 'Digital Proof Before Printing',
    body: 'We verify artwork resolution and share a proof link before your garments go to heat press.',
  },
];

const FAQS = [
  {
    q: 'Can I split sizes (e.g., S, M, L, XL) and still get bulk pricing?',
    a: 'Yes. On every T-shirt and hoodie product page, you can enter quantities per size. Your total piece count automatically unlocks the matching quantity-based price slab.',
  },
  {
    q: 'What artwork files can I upload for custom printing?',
    a: 'High-resolution PNG (transparent background at 300 DPI), SVG, PDF, or AI files work best. You can also add custom text or choose to share artwork after placing your order.',
  },
  {
    q: 'Do you print both T-shirts and hoodies for single pieces as well as bulk orders?',
    a: 'Yes. You can order from 1 sample piece up to 100+ unit corporate, college fest, or brand runs.',
  },
  {
    q: 'How do printing charges work alongside garment bulk prices?',
    a: 'Garment base prices drop as your order quantity increases. Optional branding (left chest, front, back, or front & back) is added transparently per piece based on your selected placement and print method.',
  },
];

export default function HomeStorefront() {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [contactSent, setContactSent] = useState(false);

  const loadFeatured = async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      const res = await fetch('/api/products?status=Published&includeDetails=true');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not load catalog');
      }
      setAllProducts(Array.isArray(data.products) ? data.products : []);
    } catch (err: any) {
      setCatalogError(err.message || 'Unable to load products right now.');
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    loadFeatured();
  }, []);

  const tshirts = useMemo(
    () => allProducts.filter((p) => resolveMainCategory(p) === 't-shirts').slice(0, 4),
    [allProducts]
  );

  const hoodies = useMemo(
    () => allProducts.filter((p) => resolveMainCategory(p) === 'hoodies').slice(0, 4),
    [allProducts]
  );

  const bulkShowcaseProducts = useMemo(() => {
    const withTiers = allProducts.filter((p) => (p.bulk_price_tiers?.length || 0) > 0);
    return (withTiers.length > 0 ? withTiers : allProducts).slice(0, 3);
  }, [allProducts]);

  const lowestTeePrice = useMemo(() => {
    const prices = tshirts.map((p) => Number(p.base_price)).filter((n) => n > 0);
    return prices.length > 0 ? Math.min(...prices) : null;
  }, [tshirts]);

  const lowestHoodiePrice = useMemo(() => {
    const prices = hoodies.map((p) => Number(p.base_price)).filter((n) => n > 0);
    return prices.length > 0 ? Math.min(...prices) : null;
  }, [hoodies]);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.message.trim()) return;
    const msg = [
      `Hi PrintReve Team,`,
      `Name: ${contactForm.name}`,
      contactForm.email ? `Email: ${contactForm.email}` : '',
      `Requirement: ${contactForm.message}`,
    ]
      .filter(Boolean)
      .join('\n');
    setContactSent(true);
    window.open(buildWhatsAppUrl(msg), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="w-full bg-[#F7F5F0] text-[#171717]">
      {/* SECTION C: Commercial Static Hero */}
      <section className="w-full bg-[#FFFFFF] border-b border-[#E5E7EB]">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4 sm:space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7F5F0] border border-[#E5E7EB] text-[11px] font-semibold text-[#D97745] uppercase tracking-wider">
              Custom T-Shirts &amp; Hoodies
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-tight text-[#171717] leading-[1.12]">
              Custom Apparel. Better Prices. Every Quantity.
            </h1>
            <p className="text-sm sm:text-base text-[#6B7280] leading-relaxed max-w-xl">
              Premium T-shirts and hoodies for individuals, teams, colleges, businesses, and events. Customize your design and unlock lower per-piece pricing with bulk orders.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <Link
                href="/shop"
                className="h-11 px-5 rounded-xl bg-[#171717] hover:bg-[#2c2c2c] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Explore Products</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/#bulk-pricing"
                className="h-11 px-5 rounded-xl bg-[#F7F5F0] hover:bg-[#eeeae2] border border-[#E5E7EB] text-[#171717] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>View Bulk Pricing</span>
              </Link>
              <Link
                href="/bulk-orders"
                className="h-11 px-5 rounded-xl bg-[#D97745] hover:bg-[#c56736] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Get a Bulk Quote</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[#E5E7EB] text-xs">
              <div>
                <p className="font-bold text-[#171717]">1 to 500+ Pieces</p>
                <p className="text-[#6B7280]">Sample or bulk batches</p>
              </div>
              <div>
                <p className="font-bold text-[#171717]">Multi-Size Splits</p>
                <p className="text-[#6B7280]">Combine S–XXL in 1 slab</p>
              </div>
              <div>
                <p className="font-bold text-[#171717]">Digital Proof</p>
                <p className="text-[#6B7280]">Verified before printing</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="grid grid-cols-2 gap-3 bg-[#F7F5F0] border border-[#E5E7EB] rounded-3xl p-3 sm:p-4">
              {HERO_GALLERY.map((item, idx) => (
                <div
                  key={item.src}
                  className="relative aspect-[4/3] sm:aspect-square rounded-2xl overflow-hidden bg-[#FFFFFF] border border-[#E5E7EB]"
                >
                  <Image
                    src={item.src}
                    alt={item.label}
                    fill
                    priority={idx < 2}
                    className="object-cover"
                    sizes="(max-width: 1024px) 45vw, 24vw"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-2.5 sm:p-3 text-white">
                    <p className="text-[11px] sm:text-xs font-bold leading-tight">{item.label}</p>
                    <p className="text-[10px] text-white/80 hidden sm:block">{item.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION D: Shop by Category & Subcategories */}
      <section className="max-w-[1260px] mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D97745]">
              Shop by Category
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] mt-1">
              T-Shirts &amp; Hoodies Built for Custom Printing
            </h2>
          </div>
          <Link href="/shop" className="text-xs font-semibold text-[#D97745] hover:underline">
            View Full Catalog &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* T-Shirts Card */}
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="relative w-full sm:w-36 h-40 sm:h-36 rounded-2xl overflow-hidden bg-[#F7F5F0] border border-[#E5E7EB] shrink-0">
                <Image
                  src="/images/apparel/tee-combed-ivory.jpg"
                  alt="Custom T-Shirts"
                  fill
                  className="object-cover"
                  sizes="160px"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xl font-bold text-[#171717]">T-Shirts</h3>
                  {lowestTeePrice !== null && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F7F5F0] border border-[#E5E7EB] text-[11px] font-semibold text-[#171717]">
                      Single piece from {formatINR(lowestTeePrice)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Round-neck cotton, oversized streetwear, polos, full-sleeve, V-neck, sports dry-fit, corporate, and promotional tees.
                </p>
                <Link
                  href="/shop/t-shirts"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D97745] hover:underline pt-1"
                >
                  <span>Shop All T-Shirts</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-3 border-t border-[#E5E7EB]">
              {TSHIRT_VARIETIES.map((v) => (
                <Link
                  key={v.id}
                  href={v.href}
                  className="px-3 py-2 rounded-xl bg-[#F7F5F0] hover:bg-[#eeeae2] border border-[#E5E7EB] text-[11px] font-semibold text-[#171717] transition-colors flex items-center justify-between gap-1"
                >
                  <span className="truncate">{v.label.replace(' T-Shirts', '')}</span>
                  <ArrowRight className="w-3 h-3 text-[#6B7280] shrink-0" />
                </Link>
              ))}
            </div>
          </div>

          {/* Hoodies Card */}
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="relative w-full sm:w-36 h-40 sm:h-36 rounded-2xl overflow-hidden bg-[#F7F5F0] border border-[#E5E7EB] shrink-0">
                <Image
                  src="/images/apparel/hoodie-pullover-charcoal.jpg"
                  alt="Custom Hoodies"
                  fill
                  className="object-cover"
                  sizes="160px"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xl font-bold text-[#171717]">Hoodies</h3>
                  {lowestHoodiePrice !== null && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F7F5F0] border border-[#E5E7EB] text-[11px] font-semibold text-[#171717]">
                      Single piece from {formatINR(lowestHoodiePrice)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Classic pullover fleece, heavyweight 380+ GSM, oversized drop-shoulder, and full zip-up hoodies for teams and winter drops.
                </p>
                <Link
                  href="/shop/hoodies"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D97745] hover:underline pt-1"
                >
                  <span>Shop All Hoodies</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#E5E7EB]">
              {HOODIE_VARIETIES.map((v) => (
                <Link
                  key={v.id}
                  href={v.href}
                  className="px-3 py-2.5 rounded-xl bg-[#F7F5F0] hover:bg-[#eeeae2] border border-[#E5E7EB] text-xs font-semibold text-[#171717] transition-colors flex items-center justify-between gap-2"
                >
                  <span className="truncate">{v.label}</span>
                  {v.gsmHint && <span className="text-[10px] text-[#6B7280] font-mono shrink-0">{v.gsmHint}</span>}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION E: Shop by Budget */}
      <section className="max-w-[1260px] mx-auto px-4 sm:px-6 pb-12">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#D97745]">
            Shop by Budget
          </p>
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#171717] mt-1">
            Find Apparel by Price Band
          </h2>
          <p className="text-xs text-[#6B7280] mt-1">
            Single-piece retail prices apply to 1–4 units. Lower per-piece bands apply when ordering higher bulk quantities.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {BUDGET_BANDS.map((band) => (
            <Link
              key={band.label}
              href={band.href}
              className="bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#D97745] rounded-2xl p-4 sm:p-5 transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-[#D97745] mb-1">
                  {band.tag}
                </span>
                <p className="text-lg sm:text-xl font-bold text-[#171717]">{band.label}</p>
                <p className="text-xs text-[#6B7280] mt-1">{band.note}</p>
              </div>
              <span className="text-xs font-semibold text-[#171717] inline-flex items-center gap-1 pt-2">
                <span>Browse</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#D97745]" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION F: Bulk Order Pricing Showcase */}
      <section id="bulk-pricing" className="w-full bg-[#FFFFFF] border-y border-[#E5E7EB] py-12 scroll-mt-24">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D97745]">
                Transparent Volume Slabs
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] mt-1">
                The More You Order, The More You Save.
              </h2>
              <p className="text-xs sm:text-sm text-[#6B7280] mt-1.5">
                Live quantity-based pricing from our catalog. Garment unit prices drop automatically as your total size split grows. Optional printing charges (₹45–₹110/pc depending on placement) are calculated transparently.
              </p>
            </div>
            <Link
              href="/bulk-orders"
              className="h-10 px-4 rounded-xl bg-[#D97745] hover:bg-[#c56736] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Open Bulk Calculator</span>
            </Link>
          </div>

          {loadingCatalog ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, idx) => (
                <ProductSkeleton key={idx} />
              ))}
            </div>
          ) : bulkShowcaseProducts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {bulkShowcaseProducts.map((product) => {
                const basePrice = Number(product.base_price || product.price || 0);
                const tiers = (product.bulk_price_tiers || [])
                  .filter((t) => t.is_active !== false)
                  .sort((a, b) => a.min_quantity - b.min_quantity);
                const imgPath =
                  product.images?.[0]?.storage_path ||
                  (resolveMainCategory(product) === 'hoodies'
                    ? '/images/apparel/hoodie-pullover-charcoal.jpg'
                    : '/images/apparel/tee-combed-ivory.jpg');

                return (
                  <div
                    key={product.id}
                    className="bg-[#F7F5F0] border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-[#FFFFFF] border border-[#E5E7EB] shrink-0">
                          <Image src={imgPath} alt={product.name} fill className="object-cover" sizes="64px" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#171717] truncate">{product.name}</h3>
                          <p className="text-xs text-[#6B7280]">
                            Single-piece price: <strong className="text-[#171717]">{formatINR(basePrice)}</strong>
                          </p>
                        </div>
                      </div>

                      {tiers.length > 0 ? (
                        <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl overflow-hidden text-xs">
                          <div className="grid grid-cols-3 px-3 py-2 bg-[#F7F5F0] border-b border-[#E5E7EB] font-semibold text-[#6B7280]">
                            <span>Quantity</span>
                            <span>Price / pc</span>
                            <span className="text-right">Savings</span>
                          </div>
                          {tiers.slice(0, 4).map((t) => {
                            const pct =
                              basePrice > 0
                                ? Math.max(0, Math.round(((basePrice - Number(t.unit_price)) / basePrice) * 100))
                                : 0;
                            return (
                              <div
                                key={t.id}
                                className="grid grid-cols-3 px-3 py-2 border-b last:border-b-0 border-[#E5E7EB]"
                              >
                                <span className="font-medium text-[#171717]">
                                  {t.min_quantity}
                                  {t.max_quantity ? `–${t.max_quantity}` : '+'}
                                </span>
                                <span className="font-bold text-[#171717]">{formatINR(t.unit_price)}</span>
                                <span className="text-right font-semibold text-emerald-700">
                                  {pct > 0 ? `Save ${pct}%` : 'Base'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-3 text-xs text-[#6B7280]">
                          Contact us for custom volume slabs starting from 10+ pieces.
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href={`/products/${product.slug}`}
                        className="h-9 rounded-xl bg-[#171717] hover:bg-[#2c2c2c] text-white text-xs font-semibold inline-flex items-center justify-center"
                      >
                        View Product
                      </Link>
                      <Link
                        href="/bulk-orders"
                        className="h-9 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#D97745] text-[#171717] text-xs font-semibold inline-flex items-center justify-center"
                      >
                        Get Bulk Quote
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>

      {/* SECTION G: Shop by Purpose */}
      <section className="max-w-[1260px] mx-auto px-4 sm:px-6 py-12">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#D97745]">
            Shop by Purpose
          </p>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] mt-1">
            Apparel Matched to Your Requirement
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {PURPOSE_SEGMENTS.map((seg) => (
            <Link
              key={seg.id}
              href={seg.href}
              className="bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#D97745] rounded-2xl p-4 transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <h3 className="text-sm font-bold text-[#171717]">{seg.label}</h3>
                <p className="text-xs text-[#6B7280] mt-1">{seg.desc}</p>
              </div>
              <span className="text-[11px] font-semibold text-[#D97745] inline-flex items-center gap-1 pt-1">
                <span>Explore</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION H: Featured T-Shirts & Hoodies */}
      <section className="w-full bg-[#FFFFFF] border-y border-[#E5E7EB] py-12">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 space-y-10">
          {catalogError ? (
            <div className="bg-[#F7F5F0] border border-[#E5E7EB] rounded-2xl p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-[#171717]">{catalogError}</p>
              <button
                type="button"
                onClick={loadFeatured}
                className="px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-semibold cursor-pointer"
              >
                Retry Loading Products
              </button>
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-end justify-between gap-4 mb-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#D97745]">
                      Featured T-Shirts
                    </p>
                    <h2 className="font-heading text-2xl font-bold text-[#171717] mt-1">
                      Customisable T-Shirts
                    </h2>
                  </div>
                  <Link href="/shop/t-shirts" className="text-xs font-semibold text-[#D97745] hover:underline">
                    All T-Shirts &rarr;
                  </Link>
                </div>

                {loadingCatalog ? (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <ProductSkeleton key={i} />
                    ))}
                  </div>
                ) : tshirts.length > 0 ? (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {tshirts.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#6B7280]">No published T-shirts available yet.</p>
                )}
              </div>

              <div>
                <div className="flex items-end justify-between gap-4 mb-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#D97745]">
                      Featured Hoodies
                    </p>
                    <h2 className="font-heading text-2xl font-bold text-[#171717] mt-1">
                      Customisable Fleece Hoodies
                    </h2>
                  </div>
                  <Link href="/shop/hoodies" className="text-xs font-semibold text-[#D97745] hover:underline">
                    All Hoodies &rarr;
                  </Link>
                </div>

                {loadingCatalog ? (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <ProductSkeleton key={i} />
                    ))}
                  </div>
                ) : hoodies.length > 0 ? (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {hoodies.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#6B7280]">No published hoodies available yet.</p>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* SECTION I: How It Works */}
      <section id="how-it-works" className="max-w-[1260px] mx-auto px-4 sm:px-6 py-12 scroll-mt-24">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#D97745]">
            How It Works
          </p>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] mt-1">
            Four Simple Steps to Custom Apparel
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ORDER_STEPS.map((s) => (
            <div
              key={s.step}
              className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 space-y-2.5"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#D97745]/10 text-[#D97745] text-xs font-bold font-mono">
                {s.step}
              </span>
              <h3 className="text-sm font-bold text-[#171717]">{s.title}</h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Authentic Google Reviews (Colorflu) */}
      <GoogleReviewsSection />

      {/* SECTION J: Bulk Order CTA */}
      <section className="max-w-[1260px] mx-auto px-4 sm:px-6 pb-12">
        <div className="bg-[#171717] text-[#F7F5F0] rounded-3xl p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#E88758]">
              <Tag className="w-3.5 h-3.5" />
              <span>Colleges · Companies · Organizations · Events</span>
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold">
              Planning a Bulk Order for Your Team or Event?
            </h2>
            <p className="text-xs sm:text-sm text-[#D1D5DB] leading-relaxed">
              Use our real-time bulk calculator to estimate multi-size pricing or submit an official quotation request with your artwork.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/bulk-orders"
              className="h-11 px-5 rounded-xl bg-[#D97745] hover:bg-[#c56736] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
            >
              <Calculator className="w-4 h-4" />
              <span>Calculate Bulk Pricing</span>
            </Link>
            <Link
              href="/bulk-orders#bulk-quote-form"
              className="h-11 px-5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 border border-white/15"
            >
              <span>Request a Quotation</span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION K: Trust, Quality & FAQ */}
      <section className="w-full bg-[#FFFFFF] border-t border-[#E5E7EB] py-12">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 space-y-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TRUST_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="bg-[#F7F5F0] border border-[#E5E7EB] rounded-2xl p-5 space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] text-[#D97745] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-[#171717]">{item.title}</h3>
                  <p className="text-xs text-[#6B7280] leading-relaxed">{item.body}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* FAQ */}
            <div id="faq" className="lg:col-span-6 space-y-3 scroll-mt-24">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D97745]">
                Frequently Asked Questions
              </p>
              <h2 className="font-heading text-2xl font-bold text-[#171717]">
                Printing, Sizing &amp; Orders
              </h2>
              <div className="space-y-2.5 pt-2">
                {FAQS.map((item, i) => {
                  const isOpen = openFaq === i;
                  return (
                    <div key={item.q} className="bg-[#F7F5F0] border border-[#E5E7EB] rounded-2xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : i)}
                        className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-[#171717] cursor-pointer"
                      >
                        <span>{item.q}</span>
                        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3.5 text-xs text-[#6B7280] leading-relaxed">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Contact Us */}
            <div id="contact" className="lg:col-span-6 bg-[#F7F5F0] border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-4 scroll-mt-24">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#D97745]">
                  Contact Us
                </p>
                <h2 className="font-heading text-2xl font-bold text-[#171717] mt-1">
                  Tell Us What You Want to Print
                </h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  Share your quantity, garment preference, and deadline to connect with our production team on WhatsApp.
                </p>
              </div>

              {contactSent && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Opening WhatsApp with your inquiry details.</span>
                </div>
              )}

              <form onSubmit={handleContactSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={contactForm.name}
                    onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Your Name *"
                    className="h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] text-xs text-[#171717]"
                  />
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="Email (optional)"
                    className="h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] text-xs text-[#171717]"
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  value={contactForm.message}
                  onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                  placeholder="E.g. 50 round-neck T-shirts (S–XL) with front & back print..."
                  className="w-full p-3 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] text-xs text-[#171717]"
                />
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#D97745] hover:bg-[#c56736] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send Inquiry via WhatsApp</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
