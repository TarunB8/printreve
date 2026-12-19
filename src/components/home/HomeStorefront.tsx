'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Layers,
  MessageCircle,
  PackageCheck,
  Palette,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Product } from '@/types';
import ProductCard from '@/components/catalog/ProductCard';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { ProductSkeleton } from '@/components/ui/ProductSkeleton';
import { HOODIE_VARIETIES, TSHIRT_VARIETIES, resolveMainCategory } from '@/lib/catalogScope';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { startScroll } from '@/lib/scroll';
import { DtfStoryZone } from '@/components/landing/DtfStoryZone';

const LazyHero3DScene = dynamic(() => import('@/components/3d/Hero3DScene'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[360px] sm:h-[420px] lg:h-[460px] rounded-3xl bg-[#F7F5F0] border border-[#E5E7EB] grid grid-cols-2 gap-3 p-4">
      <div className="relative rounded-2xl overflow-hidden">
        <Image
          src="/images/apparel/tee-combed-ivory.jpg"
          alt="Custom T-Shirt"
          fill
          priority
          className="object-cover"
          sizes="25vw"
        />
      </div>
      <div className="relative rounded-2xl overflow-hidden">
        <Image
          src="/images/apparel/hoodie-pullover-charcoal.jpg"
          alt="Custom Hoodie"
          fill
          priority
          className="object-cover"
          sizes="25vw"
        />
      </div>
    </div>
  ),
});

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

const BULK_SLABS_PREVIEW = [
  { range: '1–4 pcs', note: 'Single & sample orders' },
  { range: '5–9 pcs', note: 'Small team starter' },
  { range: '10–24 pcs', note: 'Club & startup batches' },
  { range: '25–49 pcs', note: 'Department & event runs' },
  { range: '50–99 pcs', note: 'College fest & corporate' },
  { range: '100+ pcs', note: 'Wholesale factory rates' },
];

const ORDER_STEPS = [
  {
    step: '01',
    title: 'Choose T-Shirt or Hoodie',
    body: 'Pick your fabric GSM, fit, and colourway from our T-shirt and hoodie catalog.',
  },
  {
    step: '02',
    title: 'Split Sizes & Quantity',
    body: 'Enter quantities across S, M, L, XL, and XXL to unlock automatic volume pricing.',
  },
  {
    step: '03',
    title: 'Add Artwork or Text',
    body: 'Upload your logo, add custom text, choose chest/back placement, or open the optional 3D Studio.',
  },
  {
    step: '04',
    title: 'Approve Proof & Receive',
    body: 'Review your digital proof before production and track delivery straight from your account.',
  },
];

const WHY_PRINTREVE = [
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
    q: 'Do I have to use the 3D Studio before buying?',
    a: 'No. You can configure colours, multi-size quantities, print placement, and upload artwork directly on any product page. The 3D Studio is available whenever you want an interactive preview.',
  },
  {
    q: 'How should custom printed T-shirts and hoodies be washed?',
    a: 'Turn the garment inside out, wash in cold water with mild detergent, do not bleach, and avoid ironing directly over the printed artwork.',
  },
];

export default function HomeStorefront() {
  const reducedMotion = useReducedMotion();
  const [tshirts, setTshirts] = useState<Product[]>([]);
  const [hoodies, setHoodies] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [contactSent, setContactSent] = useState(false);

  useEffect(() => {
    return startScroll(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    let active = true;
    async function loadFeatured() {
      setLoadingCatalog(true);
      setCatalogError(null);
      try {
        const res = await fetch('/api/products?status=Published&includeDetails=true');
        const data = await res.json();
        if (!active) return;

        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Could not load catalog');
        }

        const all: Product[] = Array.isArray(data.products) ? data.products : [];
        setTshirts(all.filter((p) => resolveMainCategory(p) === 't-shirts').slice(0, 4));
        setHoodies(all.filter((p) => resolveMainCategory(p) === 'hoodies').slice(0, 4));
      } catch (err: any) {
        if (active) setCatalogError(err.message || 'Unable to load products right now.');
      } finally {
        if (active) setLoadingCatalog(false);
      }
    }
    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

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
      {/* 3. Cinematic 3D Hero Banner */}
      <section className="w-full bg-[#FFFFFF] border-b border-[#E5E7EB]">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7F5F0] border border-[#E5E7EB] text-[11px] font-semibold text-[#D97745] uppercase tracking-wider">
              Custom T-Shirts &amp; Hoodies
            </span>
            <h1 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight text-[#171717] leading-[1.12]">
              Your Style. Your Statement.
            </h1>
            <p className="text-sm sm:text-base text-[#6B7280] leading-relaxed max-w-xl">
              Create apparel that represents who you are. Premium quality, personalized designs, and endless possibilities — with multi-size bulk pricing for teams, events, and brands.
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3 pt-1">
              <Link
                href="/shop"
                className="h-12 px-4 sm:px-6 rounded-xl bg-[#171717] hover:bg-[#2c2c2c] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-xs"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/studio"
                className="h-12 px-4 sm:px-6 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-xs"
              >
                <Sparkles className="w-4 h-4" />
                <span>Customize Your Own</span>
              </Link>
              <Link
                href="/shop/t-shirts"
                className="h-11 px-4 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[#171717] text-xs font-semibold inline-flex items-center justify-center"
              >
                Shop T-Shirts
              </Link>
              <Link
                href="/shop/hoodies"
                className="h-11 px-4 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[#171717] text-xs font-semibold inline-flex items-center justify-center"
              >
                Shop Hoodies
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#E5E7EB] text-xs">
              <div>
                <div className="font-bold text-[#171717]">160–400 GSM</div>
                <div className="text-[#6B7280] mt-0.5">Cotton &amp; Fleece Blanks</div>
              </div>
              <div>
                <div className="font-bold text-[#171717]">Multi-Size Split</div>
                <div className="text-[#6B7280] mt-0.5">Combined Volume Pricing</div>
              </div>
              <div>
                <div className="font-bold text-[#171717]">Digital Proof</div>
                <div className="text-[#6B7280] mt-0.5">Checked Before Press</div>
              </div>
            </div>
          </div>

          {/* Interactive 3D Floating T-Shirt & Hoodie Scene (with static fallback) */}
          <div className="lg:col-span-6">
            <LazyHero3DScene />
          </div>
        </div>
      </section>

      {/* 4. T-Shirts & Hoodies Category Showcase */}
      <section className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-12 sm:pt-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#D97745]">Shop by Category</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] mt-1">
              T-Shirts &amp; Hoodies
            </h2>
          </div>
          <Link href="/shop" className="text-xs font-semibold text-[#D97745] hover:underline inline-flex items-center gap-1">
            <span>View Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* T-Shirts Category Card */}
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              <div className="relative w-full sm:w-40 aspect-square rounded-xl overflow-hidden bg-[#F7F5F0] shrink-0">
                <Image
                  src="/images/apparel/tee-combed-ivory.jpg"
                  alt="Custom T-Shirts"
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, 160px"
                />
              </div>
              <div className="space-y-2">
                <h3 className="font-heading text-xl font-bold text-[#171717]">Custom T-Shirts</h3>
                <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
                  Regular round-neck, promotional, combed cotton, heavyweight, oversized, polo, full-sleeve, and sports dry-fit tees.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {TSHIRT_VARIETIES.slice(0, 6).map((v) => (
                    <Link
                      key={v.id}
                      href={v.href}
                      className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[11px] font-medium text-[#171717] transition-colors"
                    >
                      {v.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
            <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between">
              <span className="text-xs text-[#6B7280]">160–240 GSM · S to XXL+</span>
              <Link
                href="/shop/t-shirts"
                className="text-xs font-bold text-[#D97745] hover:underline inline-flex items-center gap-1"
              >
                <span>Shop T-Shirts</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Hoodies Category Card */}
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              <div className="relative w-full sm:w-40 aspect-square rounded-xl overflow-hidden bg-[#F7F5F0] shrink-0">
                <Image
                  src="/images/apparel/hoodie-pullover-charcoal.jpg"
                  alt="Custom Hoodies"
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, 160px"
                />
              </div>
              <div className="space-y-2">
                <h3 className="font-heading text-xl font-bold text-[#171717]">Custom Hoodies</h3>
                <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
                  Lightweight, classic pullover, premium fleece, heavyweight 400 GSM, oversized streetwear, and zip-up hoodies.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {HOODIE_VARIETIES.map((v) => (
                    <Link
                      key={v.id}
                      href={v.href}
                      className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[11px] font-medium text-[#171717] transition-colors"
                    >
                      {v.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
            <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between">
              <span className="text-xs text-[#6B7280]">280–400 GSM · S to XXL+</span>
              <Link
                href="/shop/hoodies"
                className="text-xs font-bold text-[#D97745] hover:underline inline-flex items-center gap-1"
              >
                <span>Shop Hoodies</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Featured T-Shirts */}
      <section className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#D97745]">Featured T-Shirts</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] mt-1">
              Ready-to-Print T-Shirts
            </h2>
          </div>
          <Link
            href="/shop/t-shirts"
            className="text-xs font-semibold text-[#171717] hover:text-[#D97745] inline-flex items-center gap-1"
          >
            <span>All T-Shirts</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loadingCatalog ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-4 h-[360px] animate-pulse">
                <div className="w-full aspect-square rounded-xl bg-[#F7F5F0] mb-4" />
                <div className="h-4 w-3/4 bg-[#E5E7EB] rounded mb-2" />
                <div className="h-3 w-1/2 bg-[#F7F5F0] rounded" />
              </div>
            ))}
          </div>
        ) : catalogError ? (
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 text-xs text-[#6B7280] flex items-center justify-between">
            <span>{catalogError}</span>
            <Link href="/shop/t-shirts" className="font-bold text-[#D97745] hover:underline">
              Open T-Shirts Catalog &rarr;
            </Link>
          </div>
        ) : tshirts.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-8 text-center text-xs text-[#6B7280]">
            No published T-shirts found yet.{' '}
            <Link href="/shop/t-shirts" className="font-bold text-[#D97745] hover:underline">
              Browse T-Shirts
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {tshirts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* 6. Featured Hoodies */}
      <section className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#D97745]">Featured Hoodies</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] mt-1">
              Heavyweight &amp; Fleece Hoodies
            </h2>
          </div>
          <Link
            href="/shop/hoodies"
            className="text-xs font-semibold text-[#171717] hover:text-[#D97745] inline-flex items-center gap-1"
          >
            <span>All Hoodies</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loadingCatalog ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-4 h-[360px] animate-pulse">
                <div className="w-full aspect-square rounded-xl bg-[#F7F5F0] mb-4" />
                <div className="h-4 w-3/4 bg-[#E5E7EB] rounded mb-2" />
                <div className="h-3 w-1/2 bg-[#F7F5F0] rounded" />
              </div>
            ))}
          </div>
        ) : hoodies.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-8 text-center text-xs text-[#6B7280]">
            No published hoodies found yet.{' '}
            <Link href="/shop/hoodies" className="font-bold text-[#D97745] hover:underline">
              Browse Hoodies
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {hoodies.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* 7. Bulk Order Promotional Section */}
      <section className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-14">
        <div className="bg-[#171717] text-white rounded-3xl p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#E88758] text-[11px] font-bold uppercase tracking-wider">
              Volume &amp; Team Pricing
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold leading-tight">
              Ordering for a Team, Startup, or College Event?
            </h2>
            <p className="text-sm text-white/75 leading-relaxed">
              Combine sizes from S to XXL in a single order to unlock lower per-piece pricing automatically—or request a dedicated corporate quote for 50+ pieces.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/bulk-orders"
                className="h-11 px-5 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Request Bulk Quote</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/shop"
                className="h-11 px-5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Configure Multi-Size Order</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {BULK_SLABS_PREVIEW.map((slab) => (
              <div
                key={slab.range}
                className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1"
              >
                <div className="font-mono text-sm font-bold text-[#E88758]">{slab.range}</div>
                <div className="text-xs text-white/75">{slab.note}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Custom Printing Services */}
      <section className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-14">
        <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D97745]">
              Custom Printing Services
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717]">
              DTF Printing, Screen Printing &amp; Embroidery
            </h2>
            <p className="text-sm text-[#6B7280] leading-relaxed">
              Upload your logo or design directly on any product page, add custom text, or use our optional 3D Custom Studio to preview placements before ordering.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
              <div className="p-3.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB]">
                <div className="font-bold text-[#171717]">DTF Transfers</div>
                <div className="text-[#6B7280] mt-1">Full-colour artwork from 1 piece</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB]">
                <div className="font-bold text-[#171717]">Screen Printing</div>
                <div className="text-[#6B7280] mt-1">Cost-effective bulk team runs</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB]">
                <div className="font-bold text-[#171717]">Embroidery</div>
                <div className="text-[#6B7280] mt-1">Left-chest branding on Polos &amp; Hoodies</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3">
            <Link
              href="/printing-services"
              className="h-12 px-5 rounded-xl bg-[#171717] hover:bg-[#2c2c2c] text-white text-xs font-semibold flex items-center justify-between transition-colors"
            >
              <span>View Printing Specifications &amp; File Guide</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/studio"
              className="h-12 px-5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[#171717] text-xs font-semibold flex items-center justify-between transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D97745]" />
                Optional: Design Your Product in 3D Studio
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 9. Simple Ordering Process */}
      <section className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-14">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D97745]">How It Works</p>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] mt-1">
            Simple 4-Step Ordering Process
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {ORDER_STEPS.map((s) => (
            <div
              key={s.step}
              className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 space-y-2.5"
            >
              <span className="inline-block font-mono text-xs font-bold text-[#D97745]">{s.step}</span>
              <h3 className="font-heading text-base font-bold text-[#171717]">{s.title}</h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. Why Choose PrintReve */}
      <section className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-14 pb-10">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D97745]">Why PrintReve</p>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] mt-1">
            Built for Reliable Apparel Quality
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {WHY_PRINTREVE.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] flex items-center justify-center text-[#D97745]">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-heading text-sm font-bold text-[#171717]">{item.title}</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 10b. Interactive 3D DTF Printing Process Showcase */}
      <DtfStoryZone />

      {/* 12. Frequently Asked Questions */}
      <section id="faq" className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-14">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D97745]">FAQ</p>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] mt-1 mb-6">
            Common Questions
          </h2>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-[#171717]">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#6B7280] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-[#6B7280] leading-relaxed border-t border-[#E5E7EB] pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 13. Contact Section */}
      <section id="contact" className="max-w-[1260px] mx-auto px-4 sm:px-6 py-14">
        <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D97745]">Contact Us</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717]">
              Need Help with Sizing, Fabrics, or Artwork?
            </h2>
            <p className="text-sm text-[#6B7280] leading-relaxed">
              Share your garment variety, quantity, and print placement. Our production desk will reply with fabric guidance and digital mockups.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <a
                href={buildWhatsAppUrl('Hi PrintReve! I would like assistance with a custom T-shirt/hoodie order.')}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-4 rounded-xl bg-[#171717] hover:bg-[#2c2c2c] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#E88758]" />
                <span>Chat on WhatsApp</span>
              </a>
              <Link
                href="/bulk-orders"
                className="h-10 px-4 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[#171717] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Open Bulk Quote Form</span>
              </Link>
            </div>
          </div>

          <form onSubmit={handleContactSubmit} className="lg:col-span-6 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                placeholder="Your Name *"
                className="h-10 px-3.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-[#171717] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D97745]"
              />
              <input
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                placeholder="Email (optional)"
                className="h-10 px-3.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-[#171717] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D97745]"
              />
            </div>
            <textarea
              rows={3}
              required
              value={contactForm.message}
              onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
              placeholder="Tell us what you need (e.g. 30 Oversized T-Shirts, front + back print)..."
              className="w-full p-3.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-[#171717] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D97745]"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Send Inquiry</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            {contactSent && (
              <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Inquiry opened in WhatsApp.
              </p>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}
