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
  hoodies: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85',
  zipHoodie: 'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?auto=format&fit=crop&w=900&q=85',
  polo: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85',
  default: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85',
};

const BAD_IMAGE_IDS = [
  'photo-1521572267360',
  'photo-1625910513413',
  'photo-1543163521',
  'photo-1556905055',
];

function sanitizeImage(url: string | undefined, category?: string, slug?: string): string {
  const isBad = !url || BAD_IMAGE_IDS.some((id) => url.includes(id));
  if (isBad) {
    if (category === 'hoodies' || slug?.includes('hoodie')) {
      return slug?.includes('zip') ? FALLBACK_BY_CAT.zipHoodie : FALLBACK_BY_CAT.hoodies;
    }
    if (slug?.includes('polo')) {
      return FALLBACK_BY_CAT.polo;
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
    product.slug
  );

  const basePrice = Number(product.base_price || product.price || 0);
  const activeTiers = (product.bulk_price_tiers || []).filter((t) => t.is_active !== false);
  const lowestBulkPrice =
    activeTiers.length > 0
      ? Math.min(...activeTiers.map((t) => Number(t.unit_price)))
      : null;

  const specParts: string[] = [];
  if (product.gsm) specParts.push(`${product.gsm} GSM`);
  if (product.fabric) specParts.push(product.fabric.split(',')[0]);
  if (product.fit || product.style) specParts.push(product.fit || product.style || '');

  return (
    <div className="bg-[#FFFFFF] rounded-2xl border border-[#E5E7EB] p-3.5 sm:p-4 flex flex-col justify-between hover:border-[#D97745] transition-colors group">
      <div>
        {/* Product Image */}
        <div className="relative w-full aspect-square rounded-xl bg-[#F7F5F0] overflow-hidden mb-3.5">
          <Link href={`/products/${product.slug || product.id}`} className="block w-full h-full">
            <Image
              src={displayImage}
              alt={product.name}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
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
                className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border transition-transform cursor-pointer ${
                  selectedColorIndex === idx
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
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <span className="text-base sm:text-lg font-bold text-[#171717] font-mono">
              {formatINR(basePrice)}
            </span>
            <span className="text-[10px] text-[#6B7280] ml-1">/ pc</span>
          </div>
          {lowestBulkPrice && lowestBulkPrice < basePrice ? (
            <span className="text-[10px] font-semibold text-[#D97745]">
              Bulk from {formatINR(lowestBulkPrice)}
            </span>
          ) : (
            <span className="text-[10px] text-[#6B7280]">Bulk tiers available</span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/products/${product.slug || product.id}`}
            className="h-9 px-2.5 rounded-xl bg-[#171717] hover:bg-[#D97745] text-white text-[11px] sm:text-xs font-semibold transition-colors inline-flex items-center justify-center"
          >
            View Product
          </Link>
          <Link
            href={`/studio?productId=${product.id}&type=${studioType}${
              currentColor?.name ? `&color=${encodeURIComponent(currentColor.name)}` : ''
            }`}
            className="h-9 px-2.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[#171717] text-[11px] sm:text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1"
          >
            <Sparkles className="w-3 h-3 text-[#D97745]" />
            <span>Customise</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
