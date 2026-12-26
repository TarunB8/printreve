'use client';

import React, { useState, useEffect, useMemo, use, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { ARTWORK_ACCEPT, validateArtworkFile } from '@/lib/artwork';
import Link from 'next/link';
import Image from 'next/image';
import {
  Check,
  AlertCircle,
  Loader2,
  PackageOpen,
  Sparkles,
  Truck,
  ShieldCheck,
  Upload,
  ZoomIn,
  ZoomOut,
  Ruler,
  Layers,
  Minus,
  Plus,
} from 'lucide-react';
import { Product } from '@/types';
import { formatINR } from '@/lib/utils';
import { useCart } from '@/context/CartContext';
import ProductCard from '@/components/catalog/ProductCard';
import RecentlyViewedSection, { recordRecentlyViewed } from '@/components/catalog/RecentlyViewedSection';
import { isSupportedApparelProduct, resolveMainCategory } from '@/lib/catalogScope';
import { calculateQuantityTierPricing, PLACEMENT_SURCHARGE } from '@/lib/pricing';
import { resolveProductThumbnail } from '@/lib/search';
import BulkPriceCalculator from '@/components/pricing/BulkPriceCalculator';

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

type CustomMode = 'none' | 'upload_artwork' | 'custom_text' | 'artwork_after_order';
type PrintPlacement = 'front' | 'back' | 'left_chest' | 'front_back';

const SIZE_CHART_TSHIRT = [
  { size: 'S', chest: '38"', length: '26.5"', shoulder: '17"' },
  { size: 'M', chest: '40"', length: '27.5"', shoulder: '18"' },
  { size: 'L', chest: '42"', length: '28.5"', shoulder: '19"' },
  { size: 'XL', chest: '44"', length: '29.5"', shoulder: '20"' },
  { size: 'XXL', chest: '46"', length: '30.5"', shoulder: '21"' },
];

const SIZE_CHART_HOODIE = [
  { size: 'S', chest: '40"', length: '26.5"', shoulder: '19"' },
  { size: 'M', chest: '42"', length: '27.5"', shoulder: '20"' },
  { size: 'L', chest: '44"', length: '28.5"', shoulder: '21"' },
  { size: 'XL', chest: '46"', length: '29.5"', shoulder: '22"' },
  { size: 'XXL', chest: '48"', length: '30.5"', shoulder: '23"' },
];

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = use(params);
  const { addItem, replaceItem, items } = useCart();
  const searchParams = useSearchParams();
  const restored = useRef<string | null>(null);

  const [product, setProduct] = useState<Product | null>(null);
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // Gallery & Zoom
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [activeView, setActiveView] = useState<'all' | 'Front' | 'Back'>('all');
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const touchStartX = React.useRef<number | null>(null);

  // Colour & Multi-Size Quantity Matrix
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [sizeQuantities, setSizeQuantities] = useState<Record<string, number>>({});

  // Optional Direct Customization
  const [customMode, setCustomMode] = useState<CustomMode>('none');
  const [placement, setPlacement] = useState<PrintPlacement>('front');
  const [customText, setCustomText] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);
  const [artworkName, setArtworkName] = useState<string | null>(null);
  const [uploadingArt, setUploadingArt] = useState(false);
  const [artError, setArtError] = useState<string | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    const id = searchParams.get('cartItem');
    const item = items.find(i => i.id === id);
    if (!id || !item || !product || item.productId !== product.id || restored.current === id) return;
    restored.current = id;
    setSelectedColor(item.selectedColor);
    setSizeQuantities(item.bulkMatrixDetails?.sizeBreakdown || {[item.selectedSize]:item.quantity});
    const d = item.customDetails;
    setPlacement((d?.placementMode || 'front') as PrintPlacement);
    setCustomMode(d?.artworkAfterOrder ? 'artwork_after_order' : item.artwork_url ? 'upload_artwork' : d?.frontDesign?.text || d?.backDesign?.text ? 'custom_text' : 'none');
    setArtworkUrl(item.artwork_url || null);
    setArtworkName(d?.frontDesign?.artworkName || d?.backDesign?.artworkName || null);
    setCustomText(d?.frontDesign?.text || d?.backDesign?.text || '');
    setCustomInstructions(item.printingInstructions || '');
  }, [searchParams, items, product]);

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      setLoading(true);
      setApiError(null);
      try {
        const res = await fetch(`/api/products/${slug}`);
        const data = await res.json();
        if (!active) return;

        if (!res.ok || !data.success || !data.product) {
          setProduct(null);
          return;
        }

        const prod: Product = data.product;
        const isPublished = !prod.status || prod.status.toLowerCase() === 'published';
        if (!isPublished || prod.is_published === false || !isSupportedApparelProduct(prod)) {
          setProduct(null);
          return;
        }

        setProduct(prod);

        const defaultColor = prod.colors?.[0]?.name || prod.variants?.[0]?.color_name || 'Black';
        setSelectedColor(defaultColor);

        const availableSizes = prod.sizes?.length ? prod.sizes : ['S', 'M', 'L', 'XL', 'XXL'];
        const initSizes: Record<string, number> = {};
        availableSizes.forEach((s, i) => {
          initSizes[s] = i === 1 || (availableSizes.length === 1 && i === 0) ? 1 : 0;
        });
        setSizeQuantities(initSizes);

        const rawImg = prod.images?.[0]?.storage_path || prod.colors?.[0]?.image;
        const mainCat = resolveMainCategory(prod);
        const cleanImg =
          rawImg && !rawImg.includes('images.unsplash.com') && !rawImg.includes('photo-1521572267360') && !rawImg.includes('photo-1625910513413')
            ? rawImg
            : mainCat === 'hoodies'
            ? '/images/apparel/hoodie-pullover-charcoal.jpg'
            : '/images/apparel/tee-combed-ivory.jpg';

        recordRecentlyViewed({
          id: prod.id,
          slug: prod.slug,
          name: prod.name,
          image: cleanImg,
          price: Number(prod.base_price || prod.price || 0),
          gsm: prod.gsm,
          category: prod.category,
        });

        // Related products from same category only
        fetch(`/api/products?category=${mainCat}&status=Published&includeDetails=true`)
          .then((r) => r.json())
          .then((allData) => {
            if (active && allData.success && Array.isArray(allData.products)) {
              setRecommendations(
                allData.products
                  .filter((p: Product) => p.id !== prod.id && resolveMainCategory(p) === mainCat)
                  .slice(0, 4)
              );
            }
          })
          .catch(() => {});
      } catch (err: any) {
        if (active) setApiError(err.message || 'Failed to load product.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProduct();
    return () => {
      active = false;
    };
  }, [slug]);

  const mainCategory = product ? resolveMainCategory(product) : 't-shirts';
  const studioType = mainCategory === 'hoodies' ? 'hoodies' : 't-shirts';

  const sizesList = useMemo(() => {
    if (!product) return ['S', 'M', 'L', 'XL', 'XXL'];
    if (Array.isArray(product.sizes) && product.sizes.length > 0) return product.sizes;
    if (product.variants?.length) {
      return Array.from(new Set(product.variants.map((v) => v.size)));
    }
    return ['S', 'M', 'L', 'XL', 'XXL'];
  }, [product]);

  const colorsList = useMemo(() => {
    if (!product) return [];
    return Array.isArray(product.colors) ? product.colors : [];
  }, [product]);

  // Gallery images: colour-linked + product_images + local studio fallbacks (no third-party stock URLs)
  const galleryImages = useMemo(() => {
    if (!product) return [];
    const list: { url: string; view: string; alt: string }[] = [];
    const isSafeUrl = (u?: string) => Boolean(u && !u.includes('images.unsplash.com'));
    const matchedColor = colorsList.find((c) => c.name === selectedColor);
    if (matchedColor?.image && isSafeUrl(matchedColor.image)) {
      list.push({ url: matchedColor.image, view: 'Front', alt: `${product.name} - ${matchedColor.name}` });
    }
    (product.images || []).forEach((img) => {
      if (isSafeUrl(img.storage_path) && !list.some((x) => x.url === img.storage_path)) {
        list.push({
          url: img.storage_path,
          view: img.view_type || 'Front',
          alt: img.alt_text || product.name,
        });
      }
    });
    if (list.length === 0) {
      const primaryUrl = resolveProductThumbnail(product);
      list.push({ url: primaryUrl, view: 'Front', alt: `${product.name} Front` });
      if (mainCategory === 'hoodies') {
        if (primaryUrl !== '/images/apparel/hoodie-oversized-sand.jpg') {
          list.push({ url: '/images/apparel/hoodie-oversized-sand.jpg', view: 'Back', alt: `${product.name} Alternate View` });
        }
      } else if (!product.slug?.includes('polo') && !product.slug?.includes('v-neck')) {
        list.push({ url: '/images/apparel/tee-roundneck-back-ivory.jpg', view: 'Back', alt: `${product.name} Back View` });
      }
    }
    if (activeView !== 'all') {
      const filtered = list.filter((i) => i.view.toLowerCase() === activeView.toLowerCase());
      if (filtered.length > 0) return filtered;
    }
    return list;
  }, [product, colorsList, selectedColor, mainCategory, activeView]);

  const activeImage = galleryImages[activeImageIndex] || galleryImages[0];

  // Stock helper per size & selected color
  const getVariantForSize = (sz: string) => {
    if (!product?.variants?.length) return null;
    return (
      product.variants.find(
        (v) => v.size === sz && (!selectedColor || v.color_name.toLowerCase() === selectedColor.toLowerCase())
      ) || null
    );
  };

  const getMaxStockForSize = (sz: string): number | null => {
    const v = getVariantForSize(sz);
    if (!v) return null;
    if (v.is_active === false) return 0;
    if (!product?.inventory_tracking_enabled || v.stock_quantity === null || v.stock_quantity === undefined) {
      return null; // untracked
    }
    return Math.max(0, Number(v.stock_quantity));
  };

  const totalQuantity = useMemo(
    () => Object.values(sizeQuantities).reduce((sum, q) => sum + (Number(q) || 0), 0),
    [sizeQuantities]
  );

  const basePrice = Number(product?.base_price || product?.price || 0);
  const activeTiers = useMemo(
    () =>
      (product?.bulk_price_tiers || [])
        .filter((t) => t.is_active !== false)
        .sort((a, b) => a.min_quantity - b.min_quantity),
    [product]
  );

  const adjustment = totalQuantity ? Object.entries(sizeQuantities).reduce((sum, [size, qty]) => sum + (Number(getVariantForSize(size)?.price_adjustment) || 0) * qty, 0) / totalQuantity : 0;
  const pricing = calculateQuantityTierPricing(basePrice, activeTiers, Math.max(1, totalQuantity), adjustment);

  const printSurchargePerUnit = customMode === 'none' ? 0 : PLACEMENT_SURCHARGE[placement] || 0;
  const effectiveUnitPrice = pricing.unitPrice + printSurchargePerUnit;
  const orderSubtotal = totalQuantity > 0 ? effectiveUnitPrice * totalQuantity : 0;

  const minTierPrice =
    activeTiers.length > 0 ? Math.min(...activeTiers.map((t) => Number(t.unit_price))) : basePrice;

  const updateSizeQty = (sz: string, nextVal: number) => {
    setFormError(null);
    const maxStock = getMaxStockForSize(sz);
    let clean = Math.max(0, Math.floor(Number(nextVal) || 0));
    if (maxStock !== null) clean = Math.min(clean, maxStock);
    setSizeQuantities((prev) => ({ ...prev, [sz]: clean }));
  };

  const applyTierPresetQuantity = (minQty: number) => {
    setFormError(null);
    const targetSize = sizesList.find((s) => getMaxStockForSize(s) !== 0) || sizesList[0];
    if (!targetSize) return;
    if (totalQuantity < minQty) {
      const diff = minQty - totalQuantity;
      const currentOnTarget = sizeQuantities[targetSize] || 0;
      updateSizeQty(targetSize, currentOnTarget + diff);
    }
  };

  const handleArtworkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const invalid = validateArtworkFile(file);
    if (invalid) { setArtError(invalid); e.target.value = ''; return; }
    setArtError(null);
    setUploadingArt(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('bucket', 'customer-designs');
      const res = await fetch('/api/upload-artwork', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data.success || !data.url) {
        throw new Error(data.error || 'Artwork upload failed.');
      }
      setArtworkUrl(data.url);
      setArtworkName(file.name);
      setCustomMode('upload_artwork');
    } catch (err: any) {
      setArtError(err.message || 'Could not upload artwork.');
    } finally {
      setUploadingArt(false);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    setFormError(null);

    if (totalQuantity < 1) {
      setFormError('Please enter quantity for at least one size.');
      return;
    }
    if (totalQuantity < Math.max(1, product.min_order_quantity || 1)) {
      setFormError(`Minimum order is ${product.min_order_quantity} pieces.`); return;
    }

    // Validate variant stock per size
    const activeBreakdown: Record<string, number> = {};
    for (const [sz, qty] of Object.entries(sizeQuantities)) {
      if (qty <= 0) continue;
      const maxStock = getMaxStockForSize(sz);
      if (maxStock !== null && qty > maxStock) {
        setFormError(`Size ${sz} only has ${maxStock} piece(s) in stock.`);
        return;
      }
      activeBreakdown[sz] = qty;
    }

    if (customMode === 'upload_artwork' && !artworkUrl) {
      setFormError('Please upload your artwork file or choose "Provide Artwork After Order".');
      return;
    }
    if (customMode === 'custom_text' && !customText.trim()) {
      setFormError('Please enter your custom print text.');
      return;
    }

    const activeSizesKeys = Object.keys(activeBreakdown);
    const sizeLabel =
      activeSizesKeys.length === 1
        ? activeSizesKeys[0]
        : activeSizesKeys.map((s) => `${s}:${activeBreakdown[s]}`).join(', ');

    const primaryVariant = activeSizesKeys.length === 1 ? getVariantForSize(activeSizesKeys[0]) : null;
    const isCustomized = customMode !== 'none';
    const selectedColorHex =
      colorsList.find((c) => c.name === selectedColor)?.hex || '#171717';
    const apparelCat = (mainCategory === 'hoodies' ? 'hoodies' : 'round-neck-t-shirts') as Product['category'];

    const cartItem: import('@/types').CartItem = {
      id: `${product.id}-${selectedColor}-${sizeLabel}-${customMode}-${placement}-${Date.now()}`,
      type: activeSizesKeys.length > 1 || isCustomized ? 'bulk_batch' : 'standard',
      productId: product.id,
      variantId: primaryVariant?.id,
      name: product.name,
      category: apparelCat,
      price: effectiveUnitPrice,
      pricingSnapshot: {basePrice, tiers:activeTiers, placement:isCustomized ? placement : 'none', adjustment},
      quantity: totalQuantity,
      selectedColor: selectedColor || 'Standard',
      selectedSize: sizeLabel,
      image: activeImage?.url || '',
      artwork_url: customMode === 'upload_artwork' ? artworkUrl || undefined : undefined,
      printingInstructions: customInstructions.trim() || undefined,
      bulkMatrixDetails: {
        source: 'product',
        rows: Object.entries(activeBreakdown).map(([size, quantity]) => ({
          id: `${selectedColor}-${size}`,
          color: selectedColor || 'Standard',
          size,
          quantity,
        })),
        sizeBreakdown: activeBreakdown,
        totalUnits: totalQuantity,
        slabApplied: pricing.activeTier
          ? {
              minQty: pricing.activeTier.min_quantity,
              maxQty: pricing.activeTier.max_quantity,
              pricePerPiece: Number(pricing.activeTier.unit_price),
              label: `${pricing.activeTier.min_quantity}${pricing.activeTier.max_quantity ? `–${pricing.activeTier.max_quantity}` : '+'} pcs`,
            }
          : {
              minQty: 1,
              maxQty: null,
              pricePerPiece: pricing.unitPrice,
              label: `${totalQuantity} pcs`,
            },
        printingType: isCustomized ? 'dtf' : 'none',
      },
      customDetails: isCustomized
        ? {
            garmentType: apparelCat,
            gsm: Number(product.gsm) || 180,
            colorHex: selectedColorHex,
            fit: product.fit || product.style,
            placementMode: placement,
            artworkAfterOrder: customMode === 'artwork_after_order',
            instructions: customInstructions.trim() || undefined,
            surcharge: printSurchargePerUnit,
            frontDesign:
              placement !== 'back'
                ? {
                    zone: placement === 'left_chest' ? 'left_chest' : 'front_chest',
                    printTechnique: 'dtf',
                    artworkUrl: customMode === 'upload_artwork' ? artworkUrl || undefined : undefined,
                    artworkName: customMode === 'upload_artwork' ? artworkName || undefined : undefined,
                    text: customMode === 'custom_text' ? customText.trim() || undefined : undefined,
                  }
                : undefined,
            backDesign:
              placement === 'back' || placement === 'front_back'
                ? {
                    zone: 'upper_back',
                    printTechnique: 'dtf',
                    artworkUrl: customMode === 'upload_artwork' ? artworkUrl || undefined : undefined,
                    artworkName: customMode === 'upload_artwork' ? artworkName || undefined : undefined,
                    text: customMode === 'custom_text' ? customText.trim() || undefined : undefined,
                  }
                : undefined,
          }
        : undefined,
    };
    if (restored.current) replaceItem(restored.current, cartItem);
    else addItem(cartItem);

    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 2500);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-[#F7F5F0] flex flex-col items-center justify-center p-6">
        <Loader2 className="w-8 h-8 text-[#D97745] animate-spin mb-3" />
        <p className="text-xs font-medium text-[#6B7280]">Loading garment details...</p>
      </div>
    );
  }

  if (apiError || !product) {
    return (
      <div className="min-h-[65vh] bg-[#F7F5F0] flex flex-col items-center justify-center p-6 text-center">
        <PackageOpen className="w-12 h-12 text-[#6B7280]/50 mb-3" />
        <h2 className="font-heading text-xl font-bold text-[#171717]">
          {apiError ? 'Could not load product' : 'Product Not Available'}
        </h2>
        <p className="text-sm text-[#6B7280] mt-1 max-w-md">
          {apiError || 'This product is unavailable or has been moved. Explore our T-shirts and hoodies catalog.'}
        </p>
        <div className="mt-5 flex gap-3">
          <Link href="/shop/t-shirts" className="px-5 py-2.5 rounded-xl bg-[#171717] text-white text-xs font-semibold">
            Shop T-Shirts
          </Link>
          <Link href="/shop/hoodies" className="px-5 py-2.5 rounded-xl bg-[#D97745] text-white text-xs font-semibold">
            Shop Hoodies
          </Link>
        </div>
      </div>
    );
  }

  const sizeChart = mainCategory === 'hoodies' ? SIZE_CHART_HOODIE : SIZE_CHART_TSHIRT;

  return (
    <div className="w-full bg-[#F7F5F0] text-[#171717] min-h-screen pb-24">
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280] mb-6 font-medium">
          <Link href="/" className="hover:text-[#171717]">Home</Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-[#171717]">Shop</Link>
          <span>/</span>
          <Link href={`/shop/${mainCategory}`} className="hover:text-[#171717] capitalize">
            {mainCategory === 'hoodies' ? 'Hoodies' : 'T-Shirts'}
          </Link>
          <span>/</span>
          <span className="text-[#171717] font-semibold truncate">{product.name}</span>
        </div>

        {/* Two-Column Product Detail */}
        <div className="product-detail-grid grid grid-cols-1 lg:grid-cols-2 gap-6 xl:gap-10 items-start">
          {/* LEFT COLUMN: Gallery, Front/Back Views & Zoom */}
          <div className="product-gallery min-w-0 space-y-4">
            <div
              onTouchStart={(e) => {
                touchStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartX.current === null || galleryImages.length <= 1) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
                const diff = touchStartX.current - endX;
                if (Math.abs(diff) > 36) {
                  setActiveImageIndex((idx) =>
                    diff > 0
                      ? (idx + 1) % galleryImages.length
                      : (idx - 1 + galleryImages.length) % galleryImages.length
                  );
                }
                touchStartX.current = null;
              }}
              onMouseMove={(e) => {
                if (!isZoomed) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setZoomOrigin({
                  x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100,
                  y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100,
                });
              }}
              onClick={() => setIsZoomed((z) => !z)}
              className="relative aspect-[4/5] sm:aspect-square w-full bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl overflow-hidden cursor-zoom-in touch-pan-y"
            >
              {activeImage && (
                <Image
                  src={activeImage.url}
                  alt={activeImage.alt}
                  fill
                  priority
                  className="object-cover transition-transform duration-300"
                  style={
                    isZoomed
                      ? { transform: 'scale(1.65)', transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` }
                      : undefined
                  }
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsZoomed((z) => !z);
                }}
                aria-label={isZoomed ? 'Zoom out' : 'Zoom in'}
                className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-[#FFFFFF]/95 border border-[#E5E7EB] text-[#171717] flex items-center justify-center shadow-xs cursor-pointer"
              >
                {isZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
              </button>

              {/* View Switcher */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-4 left-4 flex items-center gap-1.5 bg-[#FFFFFF]/95 border border-[#E5E7EB] rounded-xl p-1 shadow-xs"
              >
                {(['all', 'Front', 'Back'] as const).map((view) => (
                  <button
                    key={view}
                    type="button"
                    onClick={() => {
                      setActiveView(view);
                      setActiveImageIndex(0);
                    }}
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      activeView === view
                        ? 'bg-[#171717] text-white'
                        : 'text-[#6B7280] hover:text-[#171717]'
                    }`}
                  >
                    {view === 'all' ? 'All Views' : `${view} View`}
                  </button>
                ))}
              </div>
            </div>

            {/* Thumbnails */}
            {galleryImages.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {galleryImages.map((img, idx) => (
                  <button
                    key={`${img.url}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-20 h-20 rounded-xl overflow-hidden border shrink-0 bg-[#FFFFFF] cursor-pointer ${
                      activeImageIndex === idx ? 'border-[#D97745] ring-2 ring-[#D97745]/30' : 'border-[#E5E7EB]'
                    }`}
                  >
                    <Image src={img.url} alt={img.alt} fill className="object-cover" sizes="80px" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Configuration, Slabs, Multi-Size Matrix, Customization & Summary */}
          <div className="min-w-0 space-y-6">
          <div className="mb-4 rounded-2xl border border-[#D97745]/40 p-4 space-y-2">
            <h2 className="font-bold text-[var(--ink-primary)]">Preview your logo</h2>
            <p className="text-xs text-[var(--ink-muted)]">Design on this garment or choose to share artwork later.</p>
            <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#E88758]">
              <Link href={`/studio?${new URLSearchParams({productId:product.id, type:studioType, color:selectedColor, sizes:JSON.stringify(sizeQuantities)})}`}>Design myself →</Link>
              <button type="button" onClick={() => {setCustomMode('artwork_after_order'); document.getElementById('branding-options')?.scrollIntoView({behavior:'smooth', block:'center'});}}>Send artwork later / need help →</button>
            </div>
          </div>
            {/* Title & Specs */}
            <div id="branding-options" className="scroll-mt-32 bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                {product.gsm && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] border border-[#E5E7EB] text-[#171717] font-mono">
                    {product.gsm} GSM
                  </span>
                )}
                {product.fabric && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] border border-[#E5E7EB] text-[#6B7280]">
                    {product.fabric}
                  </span>
                )}
                {(product.fit || product.style) && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] border border-[#E5E7EB] text-[#6B7280]">
                    {product.fit || product.style}
                  </span>
                )}
              </div>

              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] leading-tight">
                {product.name}
              </h1>

              {product.description && (
                <p className="text-sm text-[#6B7280] leading-relaxed">{product.description}</p>
              )}

              <div className="flex items-baseline gap-2 pt-2 border-t border-[#E5E7EB]">
                <span className="font-mono text-2xl font-bold text-[#171717]">
                  {minTierPrice < basePrice
                    ? `${formatINR(minTierPrice)} – ${formatINR(basePrice)}`
                    : formatINR(basePrice)}
                </span>
                <span className="text-xs text-[#6B7280]">per piece (ex-customization)</span>
              </div>
            </div>

            {/* Colour Selector */}
            {colorsList.length > 0 && (
              <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-6 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#171717]">1. Select Colour</span>
                  <span className="font-semibold text-[#D97745]">{selectedColor}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {colorsList.map((c) => {
                    const active = selectedColor === c.name;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => {
                          setSelectedColor(c.name);
                          setActiveImageIndex(0);
                        }}
                        className={`h-10 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#171717] bg-[#F7F5F0] font-bold text-[#171717]'
                            : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#6B7280] hover:border-[#D97745]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-[#E5E7EB]"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. Multiple-Size Quantity Matrix */}
            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                  2. Select Quantities by Size
                </span>
                <span className="font-mono text-xs font-bold text-[#D97745]">
                  Total: {totalQuantity} {totalQuantity === 1 ? 'piece' : 'pieces'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {sizesList.map((sz) => {
                  const qty = sizeQuantities[sz] || 0;
                  const maxStock = getMaxStockForSize(sz);
                  const outOfStock = maxStock === 0;
                  return (
                    <div
                      key={sz}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                        qty > 0 ? 'border-[#171717] bg-[#F7F5F0]' : 'border-[#E5E7EB] bg-[#FFFFFF]'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-[#171717]">Size {sz}</div>
                        {maxStock !== null && (
                          <div className={`text-[10px] ${outOfStock ? 'text-rose-600 font-semibold' : 'text-[#6B7280]'}`}>
                            {outOfStock ? 'Out of stock' : `${maxStock} available`}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={outOfStock || qty <= 0}
                          onClick={() => updateSizeQty(sz, qty - 1)}
                          aria-label={`Decrease ${sz} quantity`}
                          className="w-7 h-7 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] flex items-center justify-center text-[#171717] disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={maxStock ?? undefined}
                          disabled={outOfStock}
                          value={qty}
                          onChange={(e) => updateSizeQty(sz, Math.max(0, parseInt(e.target.value, 10) || 0))}
                          aria-label={`Quantity for size ${sz}`}
                          className="w-12 h-7 text-center font-mono text-xs font-bold rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#171717]"
                        />
                        <button
                          type="button"
                          disabled={outOfStock || (maxStock !== null && qty >= maxStock)}
                          onClick={() => updateSizeQty(sz, qty + 1)}
                          aria-label={`Increase ${sz} quantity`}
                          className="w-7 h-7 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] flex items-center justify-center text-[#171717] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {Number(product.min_order_quantity || 1) > 1 && (
                <p className="text-[11px] text-[#6B7280]">
                  Minimum order quantity for this garment: <strong>{product.min_order_quantity} pieces</strong>.
                </p>
              )}
            </div>

            {/* 3. Product-Specific Bulk Pricing Table (Auto-highlighted by totalQuantity) */}
            {activeTiers.length > 0 && (
              <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                    3. Quantity-Based Pricing Table
                  </span>
                  <span className="text-[11px] text-[#6B7280]">Updates automatically</span>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] text-xs">
                  <div className="grid grid-cols-3 px-3.5 py-2 bg-[#F7F5F0] border-b border-[#E5E7EB] font-semibold text-[#6B7280]">
                    <span>Quantity Range</span>
                    <span>Price / Piece</span>
                    <span className="text-right">Status</span>
                  </div>
                  <div className="divide-y divide-[#E5E7EB]">
                    {activeTiers.map((tier) => {
                      const isActive = totalQuantity > 0 && pricing.activeTier?.id === tier.id;
                      return (
                        <div
                          key={tier.id}
                          className={`grid grid-cols-3 px-3.5 py-2.5 items-center transition-colors ${
                            isActive ? 'bg-[#D97745]/10 font-bold text-[#171717]' : 'bg-[#FFFFFF] text-[#171717]'
                          }`}
                        >
                          <span>
                            {tier.min_quantity}
                            {tier.max_quantity ? `–${tier.max_quantity}` : '+'} pcs
                          </span>
                          <span className="font-mono">{formatINR(tier.unit_price)}</span>
                          <span className="text-right">
                            {isActive ? (
                              <span className="inline-block px-2 py-0.5 rounded-full bg-[#D97745] text-white text-[10px] font-semibold">
                                Active Tier
                              </span>
                            ) : (
                              <span className="text-[11px] text-[#6B7280]">—</span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live Pricing Summary immediately below table */}
                <div className="bg-[#F7F5F0] border border-[#E5E7EB] rounded-2xl p-4 space-y-2 text-xs">
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Total Selected Quantity</span>
                    <span className="font-mono font-bold text-[#171717]">{totalQuantity} pcs</span>
                  </div>
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Retail Price / Piece</span>
                    <span className="font-mono text-[#171717]">{formatINR(basePrice)}</span>
                  </div>
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Applicable Bulk Price / Piece</span>
                    <span className="font-mono font-bold text-[#171717]">
                      {totalQuantity > 0 ? formatINR(pricing.unitPrice) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Product Subtotal</span>
                    <span className="font-mono font-bold text-[#171717]">
                      {formatINR(totalQuantity > 0 ? pricing.subtotal : 0)}
                    </span>
                  </div>
                  {printSurchargePerUnit > 0 && totalQuantity > 0 && (
                    <div className="flex justify-between text-[#6B7280]">
                      <span>Printing Charges ({placement.replace(/_/g, ' ')})</span>
                      <span className="font-mono font-bold text-[#171717]">
                        +{formatINR(printSurchargePerUnit * totalQuantity)}
                      </span>
                    </div>
                  )}
                  {pricing.bulkSavings > 0 && totalQuantity > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Total Savings vs Retail</span>
                      <span className="font-mono">-{formatINR(pricing.bulkSavings)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-[#171717] pt-2 border-t border-[#E5E7EB]">
                    <span>Estimated Order Total</span>
                    <span className="font-mono text-[#D97745]">
                      {formatINR(totalQuantity > 0 ? orderSubtotal : 0)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6B7280]">
                    Shipping &amp; applicable taxes are calculated at checkout.
                  </p>
                </div>

                {totalQuantity > 0 && pricing.nextTier && pricing.unitsToNextTier > 0 && (
                  <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#D97745]/35 text-xs text-[#171717]">
                    Add <strong>{pricing.unitsToNextTier}</strong> more piece
                    {pricing.unitsToNextTier === 1 ? '' : 's'} to unlock{' '}
                    <strong className="text-[#D97745]">{formatINR(pricing.nextTier.unit_price)}/piece</strong>{' '}
                    (estimated garment total at {pricing.nextTier.min_quantity} pcs:{' '}
                    {formatINR(pricing.nextTier.min_quantity * Number(pricing.nextTier.unit_price))}).
                  </div>
                )}
              </div>
            )}

            {/* Optional Direct Branding & Customization */}
            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                  4. Branding &amp; Customization (Optional)
                </span>
                <Link
                  href={`/studio?productId=${product.id}&type=${studioType}${
                    selectedColor ? `&color=${encodeURIComponent(selectedColor)}` : ''
                  }`}
                  className="text-xs font-bold text-[#D97745] hover:underline inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Design Your Product (3D)</span>
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'none', label: 'Plain / No Print' },
                  { id: 'upload_artwork', label: 'Upload Artwork' },
                  { id: 'custom_text', label: 'Custom Text' },
                  { id: 'artwork_after_order', label: 'Send Art Later' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCustomMode(opt.id as CustomMode)}
                    className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer ${
                      customMode === opt.id
                        ? 'border-[#171717] bg-[#171717] text-white'
                        : 'border-[#E5E7EB] bg-[#F7F5F0] text-[#171717] hover:border-[#D97745]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {customMode !== 'none' && (
                <div className="space-y-3 pt-2 border-t border-[#E5E7EB]">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6B7280] mb-1.5">
                      Print Placement
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'front', label: 'Front Printing (+₹60/pc)' },
                        { id: 'back', label: 'Back Printing (+₹60/pc)' },
                        { id: 'left_chest', label: 'Left Chest Logo (+₹45/pc)' },
                        { id: 'front_back', label: 'Front & Back (+₹110/pc)' },
                      ].map((pl) => (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => setPlacement(pl.id as PrintPlacement)}
                          className={`px-3 py-2 rounded-xl border text-[11px] font-semibold text-left cursor-pointer ${
                            placement === pl.id
                              ? 'border-[#D97745] bg-[#F7F5F0] text-[#171717]'
                              : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#6B7280]'
                          }`}
                        >
                          {pl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {customMode === 'upload_artwork' && (
                    <div>
                      <label className="block text-[11px] font-semibold text-[#6B7280] mb-1.5">
                        Upload Logo / Artwork (PNG, SVG, PDF, JPG)
                      </label>
                      <label className="flex items-center justify-center gap-2 h-11 px-4 rounded-xl border border-dashed border-[#D97745] bg-[#F7F5F0] text-xs font-semibold text-[#171717] cursor-pointer">
                        {uploadingArt ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#D97745]" />
                        ) : (
                          <Upload className="w-4 h-4 text-[#D97745]" />
                        )}
                        <span>{artworkName ? `Uploaded: ${artworkName}` : 'Choose Artwork File'}</span>
                        <input
                          type="file"
                          accept={ARTWORK_ACCEPT}
                          onChange={handleArtworkUpload}
                          className="hidden"
                        />
                      </label>
                      {artError && <p className="text-[11px] text-rose-600 mt-1">{artError}</p>}
                    </div>
                  )}

                  {customMode === 'custom_text' && (
                    <div>
                      <label className="block text-[11px] font-semibold text-[#6B7280] mb-1.5">
                        Custom Print Text (max 40 characters)
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={customText}
                        onChange={(e) => setCustomText(e.target.value)}
                        placeholder="e.g. TECH FEST 2026"
                        className="w-full h-10 px-3.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-xs text-[#171717]"
                      />
                    </div>
                  )}

                  {customMode === 'artwork_after_order' && (
                    <p className="text-xs text-[#6B7280] bg-[#F7F5F0] p-3 rounded-xl border border-[#E5E7EB]">
                      You can complete your order now and share your logo or design files with our proofing team after checkout.
                    </p>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold text-[#6B7280] mb-1.5">
                      Custom Instructions (optional)
                    </label>
                    <textarea
                      rows={2}
                      value={customInstructions}
                      onChange={(e) => setCustomInstructions(e.target.value)}
                      placeholder="Placement size notes, Pantone/colour preferences, or mock-up notes..."
                      className="w-full p-3 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-xs text-[#171717]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Live Order Summary & Add to Cart */}
            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-6 space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                Live Order Summary
              </h2>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[#6B7280]">
                  <span>Total Quantity</span>
                  <span className="font-mono font-bold text-[#171717]">{totalQuantity} pcs</span>
                </div>
                <div className="flex justify-between text-[#6B7280]">
                  <span>Garment Price / Piece</span>
                  <span className="font-mono font-bold text-[#171717]">{formatINR(pricing.unitPrice)}</span>
                </div>
                {printSurchargePerUnit > 0 && (
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Customization ({placement.replace(/_/g, ' ')})</span>
                    <span className="font-mono font-bold text-[#171717]">+{formatINR(printSurchargePerUnit)} / pc</span>
                  </div>
                )}
                {pricing.bulkSavings > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Volume Slab Savings</span>
                    <span className="font-mono">-{formatINR(pricing.bulkSavings)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-[#171717] pt-3 border-t border-[#E5E7EB]">
                  <span>Estimated Subtotal</span>
                  <span className="font-mono text-[#D97745]">{formatINR(orderSubtotal)}</span>
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={totalQuantity < Math.max(1, Number(product.min_order_quantity || 1))}
                  className="w-full h-12 rounded-xl bg-[#171717] hover:bg-[#D97745] disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {justAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Added {totalQuantity} Piece(s) to Cart</span>
                    </>
                  ) : totalQuantity < Math.max(1, Number(product.min_order_quantity || 1)) ? (
                    <span>Select at least {Math.max(1, Number(product.min_order_quantity || 1))} pc</span>
                  ) : (
                    <span>Add to Cart — {formatINR(orderSubtotal)}</span>
                  )}
                </button>
                <Link
                  href="/bulk-orders#bulk-quote-form"
                  className="w-full h-12 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[#171717] font-semibold text-sm flex items-center justify-center transition-colors"
                >
                  Request Bulk Quote
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Below Main Section: Specs, Size Chart, Printing & Care, Shipping */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2">
              <Ruler className="w-5 h-5 text-[#D97745]" />
              <h2 className="font-heading text-lg font-bold text-[#171717]">
                Size Chart ({mainCategory === 'hoodies' ? 'Hoodies' : 'T-Shirts'})
              </h2>
            </div>
            <p className="text-xs text-[#6B7280]">General reference measurements. Confirm the size chart for this specific garment with the team before ordering.</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                    <th className="py-2 pr-4">Size</th>
                    <th className="py-2 pr-4">Chest</th>
                    <th className="py-2 pr-4">Length</th>
                    <th className="py-2">Shoulder</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {sizeChart.map((row) => (
                    <tr key={row.size}>
                      <td className="py-2.5 pr-4 font-bold text-[#171717]">{row.size}</td>
                      <td className="py-2.5 pr-4 font-mono text-[#6B7280]">{row.chest}</td>
                      <td className="py-2.5 pr-4 font-mono text-[#6B7280]">{row.length}</td>
                      <td className="py-2.5 font-mono text-[#6B7280]">{row.shoulder}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-3xl p-6 sm:p-8 space-y-4 text-xs text-[#6B7280] leading-relaxed">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#D97745]" />
              <h2 className="font-heading text-lg font-bold text-[#171717]">
                Printing, Wash Care &amp; Delivery
              </h2>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#D97745] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#171717]">Printing Methods:</strong> {product.printing_options?.length ? product.printing_options.join(', ') : 'Confirm available printing methods with the team.'}
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-[#D97745] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#171717]">Washing Instructions:</strong> Wash inside out in cold water with mild detergent. Do not bleach or iron directly over the print.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#D97745] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#171717]">Dispatch &amp; Delivery:</strong> Check your order status in My Account. Contact the team for a delivery estimate.
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Bulk Price Estimator */}
        <section className="mt-10">
          <BulkPriceCalculator fixedProduct={product} initialQuantity={Math.max(10, totalQuantity)} />
        </section>

        {/* Related Products (Same Category Only) */}
        {recommendations.length > 0 && (
          <section className="mt-14">
            <h2 className="font-heading text-2xl font-bold text-[#171717] mb-6">
              Related {mainCategory === 'hoodies' ? 'Hoodies' : 'T-Shirts'}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {recommendations.map((rec) => (
                <ProductCard key={rec.id} product={rec} />
              ))}
            </div>
          </section>
        )}

        <RecentlyViewedSection />
      </div>

      {/* Sticky Mobile Checkout Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFFFF]/95 border-t border-[#E5E7EB] px-4 py-3 backdrop-blur-md flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] text-[#6B7280] font-medium">
            {totalQuantity} {totalQuantity === 1 ? 'piece' : 'pieces'} · {formatINR(effectiveUnitPrice)}/pc
          </div>
          <div className="font-mono text-base font-bold text-[#171717]">
            {formatINR(orderSubtotal)}
          </div>
        </div>
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={totalQuantity < 1}
          className="h-11 px-5 rounded-xl bg-[#171717] hover:bg-[#D97745] disabled:opacity-50 text-white text-xs font-semibold shrink-0 cursor-pointer"
        >
          {justAdded ? 'Added to Cart' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}
