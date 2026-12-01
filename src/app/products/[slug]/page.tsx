'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
  ShieldCheck,
  Sparkles,
  Truck,
  RotateCcw,
  Layers,
  ChevronRight,
  ArrowLeft,
  Check,
  AlertCircle,
  Loader2,
  PackageOpen,
  DollarSign,
  Info,
  Boxes
} from 'lucide-react';
import { Product, ProductVariant, ProductImage, BulkPriceTier } from '@/types';
import { formatINR } from '@/lib/utils';
import { useCart } from '@/context/CartContext';
import ProductCard from '@/components/catalog/ProductCard';
import RecentlyViewedSection, { recordRecentlyViewed } from '@/components/catalog/RecentlyViewedSection';

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = use(params);
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Variant Selection State
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      try {
        const res = await fetch(`/api/products/${slug}`);
        const data = await res.json();

        if (data.success && data.product) {
          const prod: Product = data.product;

          // Only allow viewing published products publicly
          if (prod.status && prod.status !== 'Published') {
            setProduct(null);
            setLoading(false);
            return;
          }

          setProduct(prod);

          // Initialize default selections
          const defaultColor = prod.colors?.[0]?.name || prod.variants?.[0]?.color_name || 'Standard';
          const defaultSize = prod.sizes?.[0] || prod.variants?.[0]?.size || 'M';
          setSelectedColor(defaultColor);
          setSelectedSize(defaultSize);

          // Record in Recently Viewed
          const rawImg = prod.images?.[0]?.storage_path || prod.colors?.[0]?.image;
          const cleanImg =
            rawImg && !rawImg.includes('photo-1521572267360') && !rawImg.includes('photo-1625910513413')
              ? rawImg
              : 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85';
          recordRecentlyViewed({
            id: prod.id,
            slug: prod.slug,
            name: prod.name,
            image: cleanImg,
            price: Number(prod.base_price || prod.price || 0),
            gsm: prod.gsm,
            category: prod.category,
          });

          // Load product recommendations
          fetch('/api/products?status=Published&includeDetails=true')
            .then((r) => r.json())
            .then((allData) => {
              if (allData.success && Array.isArray(allData.products)) {
                const recs = allData.products
                  .filter((p: Product) => p.id !== prod.id && (p.status === 'Published' || !p.status))
                  .slice(0, 3);
                setRecommendations(recs);
              }
            })
            .catch(() => { });
        } else {
          setProduct(null);
        }
      } catch (err) {
        console.error('Error fetching product details:', err);
      } finally {
        setLoading(false);
      }
    }

    loadProduct();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-[#F7F5F0] flex flex-col items-center justify-center text-center p-6">
        <Loader2 className="w-8 h-8 text-[#D97745] animate-spin mb-3" />
        <p className="text-sm font-medium text-slate-600">Loading garment details from Supabase...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[70vh] bg-[#F7F5F0] flex flex-col items-center justify-center text-center p-6">
        <PackageOpen className="w-12 h-12 text-slate-300 mb-3" />
        <h2 className="text-2xl font-bold text-slate-900">Product Not Found</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-md">
          The requested garment is either unavailable or has been archived.
        </p>
        <Link
          href="/shop"
          className="mt-5 px-5 py-2.5 rounded-xl bg-[#171717] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
        >
          &larr; Return to Apparel Catalog
        </Link>
      </div>
    );
  }

  // Derive unique colors and sizes from variants & legacy arrays
  const variantList: ProductVariant[] = product.variants || [];
  const uniqueColors = Array.from(new Set([
    ...(product.colors?.map(c => c.name) || []),
    ...variantList.map(v => v.color_name)
  ])).filter(Boolean);

  const uniqueSizes = Array.from(new Set([
    ...(product.sizes || []),
    ...variantList.map(v => v.size)
  ])).filter(Boolean);

  // Find exact matching variant for selected color & size
  const matchingVariant = variantList.find(
    v => v.color_name.toLowerCase() === selectedColor.toLowerCase() &&
      v.size.toLowerCase() === selectedSize.toLowerCase()
  );

  // Price adjustment logic
  const basePrice = Number(product.base_price || product.price || 0);
  const priceAdjustment = Number(matchingVariant?.price_adjustment || 0);
  const calculatedPrice = basePrice + priceAdjustment;

  // Stock availability check
  const isInventoryTracked = Boolean(product.inventory_tracking_enabled);
  const stockQuantity = matchingVariant?.stock_quantity;
  const isAvailable = matchingVariant
    ? (matchingVariant.is_active && (!isInventoryTracked || stockQuantity === null || stockQuantity === undefined || stockQuantity > 0))
    : true;

  // Image list: Combine product_images table + product colors images (sanitized)
  const isCap = product.category === 'caps' || product.category_rel?.slug === 'caps';
  const studioType = isCap
    ? 'caps'
    : product.category === 'hoodies' || product.category_rel?.slug === 'hoodies'
      ? 'hoodies'
      : 't-shirts';

  const fallbackImg = isCap
    ? 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=85'
    : studioType === 'hoodies'
      ? 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85'
      : 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85';

  const BAD_IMAGE_IDS = [
    'photo-1521572267360',
    'photo-1625910513413',
    'photo-1543163521',
    'photo-1556905055',
  ];
  const dbImages: string[] = (product.images || []).map(img => img.storage_path);
  const colorImages: string[] = (product.colors || []).map(c => c.image);
  const allImages = Array.from(new Set([...dbImages, ...colorImages]))
    .filter((u) => Boolean(u) && !BAD_IMAGE_IDS.some((id) => u.includes(id)));
  if (allImages.length === 0) allImages.push(fallbackImg);
  const activeImage = allImages[activeImageIndex] || allImages[0];

  const bulkTiers: BulkPriceTier[] = product.bulk_price_tiers || [];

  const handleAddToCart = () => {
    addItem({
      id: `${product.id}-${selectedSize}-${selectedColor}-${Date.now()}`,
      productId: product.id,
      variantId: matchingVariant?.id,
      type: 'standard',
      name: product.name,
      category: product.category,
      image: activeImage,
      price: calculatedPrice,
      quantity: 1,
      selectedColor,
      selectedSize,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
  };

  return (
    <div className="w-full bg-[#F7F5F0] min-h-screen py-8 sm:py-12">
      <div className="max-w-[1240px] mx-auto px-6">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-8 font-medium">
          <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-slate-900 transition-colors">Shop</Link>
          <span>/</span>
          {product.category_rel && (
            <>
              <Link href={`/shop/${product.category_rel.slug}`} className="hover:text-slate-900 transition-colors">
                {product.category_rel.name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-slate-900 font-semibold truncate max-w-xs">{product.name}</span>
        </div>

        {/* Product Showcase Grid: Image Gallery Left, Details Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 bg-white p-6 sm:p-10 rounded-3xl border border-[rgba(23,23,23,0.08)] shadow-sm">
          {/* LEFT: Multi-Image Gallery */}
          <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-4">
            {/* Thumbnails */}
            {allImages.length > 1 && (
              <div className="flex md:flex-col gap-2.5 overflow-x-auto shrink-0 max-h-[540px]">
                {allImages.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 bg-slate-50 transition-all ${activeImageIndex === idx ? 'border-[#D97745] shadow-sm' : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                  >
                    <Image src={img} alt="Thumbnail" fill className="object-cover" sizes="80px" />
                  </button>
                ))}
              </div>
            )}

            {/* Main Stage */}
            <div className="relative aspect-[4/4] w-full rounded-2xl overflow-hidden bg-[#FAF9F5] border border-slate-100 flex items-center justify-center">
              <Image
                src={activeImage}
                alt={product.name}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 55vw"
              />

              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-2 z-10">
                {product.badge && (
                  <span className="px-3 py-1 rounded-lg bg-[#171717]/85 backdrop-blur-md text-white text-xs font-semibold tracking-wide">
                    {product.badge}
                  </span>
                )}
                {product.gsm && !isCap && (
                  <span className="px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-md text-slate-900 text-xs font-mono font-bold shadow-sm">
                    {product.gsm} GSM
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Product Specs & Variant Selection */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div>
              {/* Category & Style */}
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold text-[#D97745] uppercase tracking-wider">
                  {product.category_rel?.name || product.category}
                </span>
                {product.style && (
                  <span className="text-xs text-slate-400 font-medium">• {product.style}</span>
                )}
              </div>

              {/* Title */}
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
                {product.name}
              </h1>

              {/* Dynamic Price Display */}
              <div className="mt-4 flex items-baseline gap-3">
                <span className="font-mono text-3xl font-black text-slate-900">
                  {formatINR(calculatedPrice)}
                </span>
                {product.original_price && product.original_price > calculatedPrice && (
                  <span className="font-mono text-base text-slate-400 line-through">
                    {formatINR(product.original_price)}
                  </span>
                )}
                <span className="text-xs text-slate-500 font-medium">/ unit (base retail)</span>
              </div>

              {/* Description */}
              <p className="mt-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {product.description || 'Engineered heavyweight apparel blank designed for durability and high-definition printing.'}
              </p>

              {/* Key Specs Card */}
              <div className="mt-5 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Fabric Specification:</span>
                  <span className="font-semibold text-slate-900 text-right">{product.fabric || '100% Supercombed Cotton'}</span>
                </div>
                {product.gsm && !isCap && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Fabric Weight:</span>
                    <span className="font-semibold text-slate-900">{product.gsm} GSM</span>
                  </div>
                )}
                {(product.fit || product.style) && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">{isCap ? 'Cap Style:' : 'Fit:'}</span>
                    <span className="font-semibold text-slate-900">{product.fit || product.style}</span>
                  </div>
                )}
                {matchingVariant?.sku && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Variant SKU:</span>
                    <span className="font-mono font-semibold text-slate-700">{matchingVariant.sku}</span>
                  </div>
                )}
                {isInventoryTracked && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Stock Availability:</span>
                    <span className={`font-semibold ${isAvailable ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {isAvailable ? (stockQuantity !== null ? `${stockQuantity} units available` : 'In Stock') : 'Sold Out'}
                    </span>
                  </div>
                )}
              </div>

              {/* Verified Product Features */}
              {Array.isArray(product.features) && product.features.length > 0 && (
                <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600">
                  {product.features.map((feat, i) => (
                    <li key={i} className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#D97745] shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* 5. VARIANT SELECTION: COLOR & SIZE */}
              <div className="mt-6 space-y-5">
                {/* Colour Selection */}
                {uniqueColors.length > 0 && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold text-slate-800">
                        Select Colour: <span className="font-normal text-slate-600">{selectedColor}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {uniqueColors.map((colorName) => {
                        const colObj = product.colors?.find(c => c.name === colorName);
                        const isSelected = selectedColor.toLowerCase() === colorName.toLowerCase();
                        return (
                          <button
                            key={colorName}
                            type="button"
                            onClick={() => setSelectedColor(colorName)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-all ${isSelected
                              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                              style={{ backgroundColor: colObj?.hex || '#171717' }}
                            />
                            <span>{colorName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Size Selection */}
                {uniqueSizes.length > 0 && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold text-slate-800">
                        Select Size: <span className="font-normal text-slate-600">{selectedSize}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {uniqueSizes.map((sizeName) => {
                        const isSelected = selectedSize.toLowerCase() === sizeName.toLowerCase();
                        return (
                          <button
                            key={sizeName}
                            type="button"
                            onClick={() => setSelectedSize(sizeName)}
                            className={`w-11 h-10 rounded-xl text-xs font-bold font-mono transition-all border ${isSelected
                              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                          >
                            {sizeName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons: Add to Cart & Customize */}
            <div className="pt-6 border-t border-slate-100 space-y-3">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!isAvailable}
                className={`w-full h-12 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-sm ${!isAvailable
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : justAdded
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#171717] hover:bg-slate-800 text-white'
                  }`}
              >
                {justAdded ? (
                  <>
                    <Check className="w-4 h-4" /> Added to Shopping Cart
                  </>
                ) : !isAvailable ? (
                  'Currently Out of Stock'
                ) : (
                  <>Add to Cart • {formatINR(calculatedPrice)}</>
                )}
              </button>

              <Link
                href={`/studio?productId=${product.id}&type=${studioType}${selectedColor ? `&color=${encodeURIComponent(selectedColor)}` : ''
                  }`}
                className="w-full h-11 rounded-xl bg-[rgba(217,119,69,0.1)] hover:bg-[rgba(217,119,69,0.18)] text-[#D97745] text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-[rgba(217,119,69,0.25)]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Start Customisation
              </Link>

              {/* Trust & Support Summary */}
              <div className="pt-3 grid grid-cols-1 gap-2 text-[11.5px] text-slate-600">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#D97745] shrink-0" />
                  <span>Secure checkout via Razorpay (UPI, Cards) or PrintReve Wallet.</span>
                </div>
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#D97745] shrink-0" />
                  <span>Supports high-definition DTF Printing.</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#D97745] shrink-0" />
                  <span>Pan-India shipping. Support: hello@printreve.in · +91 98765 43210</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 6. BULK PRICING TABLE (Dynamically retrieved from Supabase bulk_price_tiers) */}
        {bulkTiers.length > 0 && (
          <div className="mt-12 bg-white p-6 sm:p-8 rounded-3xl border border-[rgba(23,23,23,0.08)] shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div>
                <span className="text-[11px] font-bold text-[#D97745] uppercase tracking-wider block mb-1">
                  Volume Manufacturing
                </span>
                <h3 className="font-heading text-xl font-bold text-slate-900">
                  Bulk Wholesale Slabs for {product.name}
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Discounts apply automatically in bulk order batch calculations.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] bg-slate-50/70">
                    <th className="py-3 px-4 rounded-l-lg">Quantity Bracket</th>
                    <th className="py-3 px-4">Discounted Unit Price</th>
                    <th className="py-3 px-4">Savings per Garment</th>
                    <th className="py-3 px-4 rounded-r-lg">Application</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bulkTiers.map((tier) => {
                    const savings = basePrice - tier.unit_price;
                    return (
                      <tr key={tier.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                          {tier.min_quantity} – {tier.max_quantity ? `${tier.max_quantity} pieces` : 'and above (100+)'}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-emerald-700 text-sm">
                          {formatINR(tier.unit_price)} <span className="text-xs font-normal text-slate-400">/ unit</span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-[#D97745]">
                          {savings > 0 ? `Save ${formatINR(savings)} per piece` : 'Wholesale Base'}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500">
                          Automatic tier discount
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Product Recommendations */}
        {recommendations.length > 0 && (
          <section className="mt-14 pt-10 border-t border-[rgba(23,23,23,0.08)]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-heading text-xl font-bold text-[#171717]">
                You May Also Like
              </h2>
              <Link href="/shop" className="text-xs font-semibold text-[#D97745] hover:underline">
                View All &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommendations.map((rec) => (
                <ProductCard key={rec.id} product={rec} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed Products */}
        <RecentlyViewedSection excludeId={product.id} />
      </div>
    </div>
  );
}
