'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { Product } from '@/types';
import { formatINR } from '@/lib/utils';

interface ProductCardProps {
  product: Product;
}

const FALLBACK_BY_CAT: Record<string, string> = {
  hoodies: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85',
  caps: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=85',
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
      return slug?.includes('zip')
        ? 'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?auto=format&fit=crop&w=900&q=85'
        : 'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=900&q=85';
    }
    if (category === 'caps' || slug?.includes('cap')) return FALLBACK_BY_CAT.caps;
    if (slug?.includes('polo')) {
      return 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85';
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
  const displayImage = sanitizeImage(
    currentColor?.image || primaryGalleryImg,
    product.category_rel?.slug || product.category,
    product.slug
  );

  const unitPrice = product.base_price || product.price || 0;
  const isCap = product.category === 'caps' || product.category_rel?.slug === 'caps';
  const studioType = isCap
    ? 'caps'
    : product.category === 'hoodies' || product.category_rel?.slug === 'hoodies'
    ? 'hoodies'
    : 't-shirts';

  const specParts: string[] = [];
  if (product.gsm && !isCap) specParts.push(`${product.gsm} GSM`);
  if (product.fabric) specParts.push(product.fabric.split(',')[0]);
  if (product.fit || product.style) specParts.push(product.fit || product.style || '');

  return (
    <div className="bg-white rounded-2xl border border-[rgba(23,23,23,0.08)] p-4 flex flex-col justify-between hover:border-[rgba(217,119,69,0.45)] hover:shadow-md transition-all duration-200 group">
      <div>
        {/* Product Image */}
        <div className="relative w-full aspect-[4/4] rounded-xl bg-[#F4F1EA] overflow-hidden mb-4">
          <Link href={`/products/${product.slug || product.id}`} className="absolute inset-0 z-0">
            <Image
              src={displayImage}
              alt={product.name}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          </Link>

          {/* Quality / Style Badge */}
          {(product.quality_level || product.badge) && (
            <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-md bg-[#171717]/85 backdrop-blur-md text-white text-[11px] font-semibold">
              {product.quality_level || product.badge}
            </span>
          )}

          {/* GSM Badge (T-Shirts & Hoodies only) */}
          {product.gsm && !isCap && (
            <span className="absolute bottom-3 left-3 z-10 px-2.5 py-1 rounded-md bg-white/95 text-[#171717] text-[11px] font-mono font-bold shadow-xs">
              {product.gsm} GSM
            </span>
          )}

          {/* Quick Customise Link */}
          <Link
            href={`/studio?productId=${product.id}&type=${studioType}${
              currentColor?.name ? `&color=${encodeURIComponent(currentColor.name)}` : ''
            }`}
            className="absolute bottom-3 right-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-200 px-3 py-1.5 rounded-lg bg-[#171717]/90 hover:bg-[#D97745] text-white text-[11px] font-semibold flex items-center gap-1 shadow-md"
          >
            <Sparkles className="w-3 h-3" />
            Customise
          </Link>
        </div>

        {/* Name & Specs */}
        <Link href={`/products/${product.slug || product.id}`} className="block">
          <h3 className="font-heading text-[16px] font-bold text-[#171717] group-hover:text-[#D97745] transition-colors leading-snug">
            {product.name}
          </h3>
        </Link>

        {specParts.length > 0 && (
          <p className="text-[12px] text-[rgba(23,23,23,0.65)] mt-1 line-clamp-2">
            {specParts.join(' | ')}
          </p>
        )}

        {/* Colour Swatches */}
        {colors.length > 0 && (
          <div className="flex items-center gap-1.5 mt-3">
            {colors.slice(0, 6).map((c, idx) => (
              <button
                key={c.name}
                type="button"
                title={c.name}
                onClick={() => setSelectedColorIndex(idx)}
                className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                  selectedColorIndex === idx
                    ? 'border-[#171717] scale-110 ring-1 ring-[#171717]/30'
                    : 'border-slate-300 hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Price & View Product CTA */}
      <div className="pt-4 mt-4 border-t border-[rgba(23,23,23,0.06)] flex items-center justify-between gap-3">
        <div>
          <span className="text-[18px] font-bold text-[#171717] font-mono">
            {formatINR(unitPrice)}
          </span>
        </div>

        <Link
          href={`/products/${product.slug || product.id}`}
          className="h-9 px-4 rounded-xl bg-[#171717] hover:bg-[#D97745] text-white text-[12px] font-semibold transition-colors inline-flex items-center justify-center"
        >
          View Product
        </Link>
      </div>
    </div>
  );
}
