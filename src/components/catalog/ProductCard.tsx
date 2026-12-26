'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { Product } from '@/types';
import { formatINR } from '@/lib/utils';
import { resolveMainCategory } from '@/lib/catalogScope';

interface ProductCardProps {
  product: Product;
}

const FALLBACK_BY_CAT = {
  hoodies: '/images/apparel/hoodie-pullover-charcoal.jpg',
  zipHoodie: '/images/apparel/hoodie-zipup-navy.jpg',
  oversizedHoodie: '/images/apparel/hoodie-oversized-sand.jpg',
  oversizedTee: '/images/apparel/tee-oversized-black.jpg',
  vneck: '/images/apparel/tee-vneck-charcoal.jpg',
  polo: '/images/apparel/tee-polo-navy.jpg',
  fullsleeve: '/images/apparel/tee-fullsleeve-olive.jpg',
  sports: '/images/apparel/tee-sports-cobalt.jpg',
  default: '/images/apparel/tee-combed-ivory.jpg',
};

const THIRD_PARTY_OR_BAD = [
  'images.unsplash.com',
  'photo-1521572267360',
  'photo-1625910513413',
  'photo-1543163521',
  'photo-1556905055',
];

function sanitizeImage(url: string | undefined, category?: string, slug?: string, name?: string): string {
  const isThirdPartyOrBad = !url || THIRD_PARTY_OR_BAD.some((id) => url.includes(id));
  if (isThirdPartyOrBad) {
    const hay = `${slug || ''} ${name || ''} ${category || ''}`.toLowerCase();
    if (category === 'hoodies' || hay.includes('hoodie')) {
      if (hay.includes('zip')) return FALLBACK_BY_CAT.zipHoodie;
      if (hay.includes('oversized')) return FALLBACK_BY_CAT.oversizedHoodie;
      return FALLBACK_BY_CAT.hoodies;
    }
    if (hay.includes('v-neck') || hay.includes('vneck') || hay.includes('v neck')) {
      return FALLBACK_BY_CAT.vneck;
    }
    if (hay.includes('polo') || hay.includes('pique')) {
      return FALLBACK_BY_CAT.polo;
    }
    if (hay.includes('full-sleeve') || hay.includes('full sleeve')) {
      return FALLBACK_BY_CAT.fullsleeve;
    }
    if (hay.includes('sport') || hay.includes('dry-fit') || hay.includes('dryfit') || hay.includes('jersey')) {
      return FALLBACK_BY_CAT.sports;
    }
    if (hay.includes('oversized') || hay.includes('architect')) {
      return FALLBACK_BY_CAT.oversizedTee;
    }
    return FALLBACK_BY_CAT.default;
  }
  return url;
}

export default function ProductCard({ product }: ProductCardProps) {
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);

  const primaryGalleryImg =
    product.images?.find((img) => img.is_primary)?.storage_path ||
    product.images?.[0]?.storage_path;

  const colors = Array.isArray(product.colors) ? product.colors : [];
  const currentColor = colors[selectedColorIndex] || colors[0];
  const mainCat = resolveMainCategory(product);
  const studioType = mainCat === 'hoodies' ? 'hoodies' : 't-shirts';

  const displayImage = sanitizeImage(
    currentColor?.image || primaryGalleryImg,
    studioType,
    product.slug,
    product.name
  );

  const secondaryGalleryImg =
    product.images?.find((img) => img.storage_path !== primaryGalleryImg)?.storage_path ||
    (studioType === 't-shirts' && !product.slug?.includes('polo') && !product.slug?.includes('v-neck')
      ? '/images/apparel/tee-roundneck-back-ivory.jpg'
      : undefined);

  const basePrice = Number(product.base_price || product.price || 0);
  const rawTiers = product.bulk_price_tiers || [];
  const activeTiers = rawTiers.filter((t) => t.is_active !== false);
  const bestBulkTier =
    activeTiers.length > 0
      ? activeTiers.slice().sort((a, b) => Number(a.unit_price) - Number(b.unit_price))[0]
      : null;
  const lowestBulkPrice = bestBulkTier ? Number(bestBulkTier.unit_price) : null;
  const minBulkQty = bestBulkTier ? Number(bestBulkTier.min_quantity) : null;

  const specParts: string[] = [];
  if (product.gsm) specParts.push(`${product.gsm} GSM`);
  if (product.fabric) specParts.push(product.fabric.split(',')[0]);
  if (product.fit || product.style) specParts.push(product.fit || product.style || '');

  return (
    <div className="bg-[#FFFFFF] rounded-2xl border border-[#E5E7EB] p-3.5 sm:p-4 flex flex-col justify-between hover:border-[#D97745] transition-colors group">
      <div>
        {/* Product Image */}
        <div className="relative w-full aspect-[4/5] rounded-xl bg-[#F7F5F0] overflow-hidden mb-3.5">
          <Link href={`/products/${product.slug || product.id}`} className="block w-full h-full">
            <Image
              src={displayImage}
              alt={product.name}
              fill
              className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
            {secondaryGalleryImg && secondaryGalleryImg !== displayImage && (
              <Image
                src={secondaryGalleryImg}
                alt={`${product.name} alternate view`}
                fill
                className="object-cover opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              />
            )}
          </Link>

          {product.gsm && (
            <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#FFFFFF]/95 border border-[#E5E7EB] text-[#171717] text-[10px] font-mono font-bold">
              {product.gsm} GSM
            </span>
          )}
        </div>

        {/* Name & Specs */}
        <Link href={`/products/${product.slug || product.id}`} className="block">
          <h3 className="font-heading text-sm sm:text-[15px] font-bold text-[#171717] group-hover:text-[#D97745] transition-colors leading-snug line-clamp-2">
            {product.name}
          </h3>
        </Link>

        {specParts.length > 0 && (
          <p className="text-[11px] sm:text-xs text-[#6B7280] mt-1 line-clamp-1">
            {specParts.join(' · ')}
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#6B7280]">
          {Number(product.min_order_quantity) > 0 && <span>Min. {product.min_order_quantity} pcs</span>}
          {product.reviews_count > 0 && product.rating > 0 && <span>{Number(product.rating).toFixed(1)} / 5 · {product.reviews_count} reviews</span>}
        </div>

        {/* Colour Swatches */}
        {colors.length > 0 && (
          <div className="flex items-center gap-1.5 mt-2.5">
            {colors.slice(0, 6).map((c, idx) => (
              <button
                key={`${c.name}-${idx}`}
                type="button"
                title={c.name}
                aria-label={`Select colour ${c.name}`}
                onClick={() => setSelectedColorIndex(idx)}
                className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border transition-transform cursor-pointer ${selectedColorIndex === idx
                  ? 'border-[#171717] scale-110 ring-1 ring-[#171717]/30'
                  : 'border-[#E5E7EB] hover:scale-105'
                  }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Price, Bulk Hint & Actions */}
      <div className="pt-3.5 mt-3.5 border-t border-[#E5E7EB] space-y-2.5">
        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-medium text-[#6B7280]">Retail Price</span>
            <span className="text-base font-bold text-[#171717] font-mono">
              {formatINR(basePrice)}
              <span className="text-[10px] font-normal text-[#6B7280]"> / pc</span>
            </span>
          </div>
          {lowestBulkPrice && lowestBulkPrice < basePrice ? (
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-medium text-[#D97745]">Bulk Price</span>
              <span className="text-xs font-bold text-[#D97745]">
                From {formatINR(lowestBulkPrice)}/pc at {minBulkQty}+ pcs
              </span>
            </div>
          ) : (
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] text-[#6B7280]">Bulk Tiers</span>
              <span className="text-[11px] text-[#6B7280]">Available on product page</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Link
            href={`/products/${product.slug || product.id}`}
            className="h-10 sm:h-9 px-2.5 rounded-xl bg-[#171717] hover:bg-[#D97745] text-white text-xs font-semibold transition-colors inline-flex items-center justify-center"
          >
            View Product
          </Link>
          <Link
            href={`/studio?productId=${product.id}&type=${studioType}${currentColor?.name ? `&color=${encodeURIComponent(currentColor.name)}` : ''
              }`}
            className="h-10 sm:h-9 px-2.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[#171717] text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#D97745]" />
            <span>Preview logo</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
