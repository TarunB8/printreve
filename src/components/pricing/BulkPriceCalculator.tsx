'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Calculator, Layers, Sparkles, Tag, ArrowRight } from 'lucide-react';
import { Product } from '@/types';
import { formatINR } from '@/lib/utils';
import {
  calculateQuantityTierPricing,
  PLACEMENT_SURCHARGE,
  PRINT_METHOD_SURCHARGE,
} from '@/lib/pricing';

interface BulkPriceCalculatorProps {
  products?: Product[];
  fixedProduct?: Product;
  initialQuantity?: number;
  compact?: boolean;
  onQuoteAction?: (summary: {
    productId: string;
    sizeBreakdown?: Record<string, number>;
    productName: string;
    quantity: number;
    unitPrice: number;
    printCostPerPiece: number;
    total: number;
    printMethod: string;
    placement: string;
  }) => void;
}

const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

export default function BulkPriceCalculator({
  products = [],
  fixedProduct,
  initialQuantity = 25,
  compact = false,
  onQuoteAction,
}: BulkPriceCalculatorProps) {
  const selectableProducts = fixedProduct ? [fixedProduct] : products;
  const [selectedProductId, setSelectedProductId] = useState<string>(
    fixedProduct?.id || products[0]?.id || ''
  );

  const activeProduct = useMemo(() => {
    if (fixedProduct) return fixedProduct;
    return selectableProducts.find((p) => p.id === selectedProductId) || selectableProducts[0] || null;
  }, [fixedProduct, selectableProducts, selectedProductId]);

  const [sizeDist, setSizeDist] = useState<Record<string, number>>(() => {
    const base = Math.max(1, Math.floor(initialQuantity / 5));
    const rem = Math.max(0, initialQuantity - base * 5);
    return { S: base, M: base + rem, L: base, XL: base, XXL: base };
  });

  const [useSizeMatrix, setUseSizeMatrix] = useState(false);
  const [manualQty, setManualQty] = useState<number>(initialQuantity);
  const [printMethod, setPrintMethod] = useState<'dtf' | 'screen' | 'embroidery'>('dtf');
  const [placement, setPlacement] = useState<'none' | 'front' | 'back' | 'left_chest' | 'front_back'>('front');
  const [colorCount, setColorCount] = useState<number>(1);

  const matrixTotal = useMemo(
    () => SIZES.reduce((sum, s) => sum + (Number(sizeDist[s]) || 0), 0),
    [sizeDist]
  );

  const effectiveQuantity = useSizeMatrix ? Math.max(1, matrixTotal) : Math.max(1, manualQty);

  const pricing = useMemo(() => {
    const basePrice = Number(activeProduct?.base_price ?? activeProduct?.price ?? 0);
    const tiers = activeProduct?.bulk_price_tiers || [];
    return calculateQuantityTierPricing(basePrice, tiers, effectiveQuantity);
  }, [activeProduct, effectiveQuantity]);

  const printCostPerPiece =
    placement === 'none'
      ? 0
      : (PLACEMENT_SURCHARGE[placement] || 0) + (PRINT_METHOD_SURCHARGE[printMethod] || 0);

  const allInUnit = pricing.unitPrice + printCostPerPiece;
  const totalEstimate = allInUnit * effectiveQuantity;

  const sizeBreakdownSummary = SIZES.filter((s) => (sizeDist[s] || 0) > 0)
    .map((s) => `${s}:${sizeDist[s]}`)
    .join(', ');

  return (
    <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#D97745]/10 text-[#D97745] flex items-center justify-center">
            <Calculator className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#171717]">Real-Time Bulk Price Calculator</h3>
            <p className="text-xs text-[#6B7280]">
              Estimate garment slabs, multi-size splits, and branding cost per piece.
            </p>
          </div>
        </div>
        {pricing.bulkSavings > 0 && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <Tag className="w-3.5 h-3.5" />
            Save {formatINR(pricing.bulkSavings)} vs retail
          </span>
        )}
      </div>

      <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-12'} gap-5`}>
        {/* Controls */}
        <div className={`${compact ? '' : 'lg:col-span-7'} space-y-4`}>
          {!fixedProduct && selectableProducts.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1.5">
                Select Product
              </label>
              <select
                value={activeProduct?.id || ''}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-sm text-[#171717] focus:outline-none focus:border-[#D97745]"
              >
                {selectableProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — Base {formatINR(Number(p.base_price || p.price || 0))}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Quantity or Multi-Size Split */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#171717]">
                Order Quantity ({effectiveQuantity} pieces)
              </label>
              <button
                type="button"
                onClick={() => setUseSizeMatrix((prev) => !prev)}
                className="text-xs font-semibold text-[#D97745] hover:underline cursor-pointer"
              >
                {useSizeMatrix ? 'Use quick quantity' : 'Split across S–XXL sizes'}
              </button>
            </div>

            {!useSizeMatrix ? (
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={manualQty}
                    onChange={(e) => setManualQty(Math.max(1, Number(e.target.value) || 1))}
                    className="w-28 h-10 px-3 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-sm font-semibold text-[#171717] focus:outline-none focus:border-[#D97745]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[1, 5, 10, 25, 50, 100].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setManualQty(preset)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                          manualQty === preset
                            ? 'bg-[#171717] text-white border-[#171717]'
                            : 'bg-[#F7F5F0] text-[#6B7280] border-[#E5E7EB] hover:border-[#D97745]'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {SIZES.map((s) => (
                  <div key={s} className="bg-[#F7F5F0] border border-[#E5E7EB] rounded-xl p-2 text-center">
                    <span className="block text-[11px] font-bold text-[#6B7280] mb-1">{s}</span>
                    <input
                      type="number"
                      min={0}
                      max={2000}
                      value={sizeDist[s] || 0}
                      onChange={(e) =>
                        setSizeDist((prev) => ({
                          ...prev,
                          [s]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-full h-8 text-center rounded-lg bg-[#FFFFFF] border border-[#E5E7EB] text-xs font-semibold text-[#171717]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Print Method & Placement */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1.5">
                Print Method
              </label>
              <select
                value={printMethod}
                onChange={(e) => setPrintMethod(e.target.value as any)}
                className="w-full h-9 px-2.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-xs text-[#171717]"
              >
                <option value="dtf">DTF Full-Colour</option>
                <option value="screen">Screen Print (Bulk)</option>
                <option value="embroidery">Logo Embroidery (+₹40)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1.5">
                Print Location
              </label>
              <select
                value={placement}
                onChange={(e) => setPlacement(e.target.value as any)}
                className="w-full h-9 px-2.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-xs text-[#171717]"
              >
                <option value="none">Blank (No Print)</option>
                <option value="left_chest">Left Chest (+₹45)</option>
                <option value="front">Front Print (+₹60)</option>
                <option value="back">Back Print (+₹60)</option>
                <option value="front_back">Front + Back (+₹110)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1.5">
                Garment Colours
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={colorCount}
                onChange={(e) => setColorCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full h-9 px-3 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-xs font-semibold text-[#171717]"
              />
            </div>
          </div>

          {/* Tier quick reference */}
          {activeProduct?.bulk_price_tiers && activeProduct.bulk_price_tiers.length > 0 && (
            <div className="pt-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-2">
                Product Quantity Slabs
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeProduct.bulk_price_tiers
                  .slice()
                  .sort((a, b) => a.min_quantity - b.min_quantity)
                  .map((t) => {
                    const isCurrent = pricing.activeTier?.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setUseSizeMatrix(false);
                          setManualQty(t.min_quantity);
                        }}
                        className={`px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                          isCurrent
                            ? 'bg-[#D97745]/10 border-[#D97745] text-[#D97745] font-bold'
                            : 'bg-[#F7F5F0] border-[#E5E7EB] text-[#171717]'
                        }`}
                      >
                        {t.min_quantity}
                        {t.max_quantity ? `–${t.max_quantity}` : '+'} pcs: {formatINR(t.unit_price)}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
        </div>

        {/* Summary Card */}
        <div className={`${compact ? '' : 'lg:col-span-5'} bg-[#F7F5F0] border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-4`}>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between text-[#6B7280]">
              <span>Applied Slab</span>
              <span className="font-semibold text-[#171717]">
                {pricing.activeTier
                  ? `${pricing.activeTier.min_quantity}${pricing.activeTier.max_quantity ? `–${pricing.activeTier.max_quantity}` : '+'} pcs`
                  : 'Standard Retail (1+)'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#6B7280]">
              <span>Garment Price / Piece</span>
              <span className="font-semibold text-[#171717]">{formatINR(pricing.unitPrice)}</span>
            </div>
            <div className="flex items-center justify-between text-[#6B7280]">
              <span>Printing Cost / Piece</span>
              <span className="font-semibold text-[#171717]">
                {printCostPerPiece > 0 ? formatINR(printCostPerPiece) : '₹0 (Blank)'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#6B7280]">
              <span>All-In Rate / Piece</span>
              <span className="font-bold text-[#D97745]">{formatINR(allInUnit)}</span>
            </div>
            {useSizeMatrix && sizeBreakdownSummary && (
              <div className="flex items-center justify-between text-[#6B7280]">
                <span>Size Split</span>
                <span className="font-mono text-[11px] text-[#171717]">{sizeBreakdownSummary}</span>
              </div>
            )}
            <div className="border-t border-[#E5E7EB] pt-2.5 flex items-center justify-between">
              <span className="text-sm font-bold text-[#171717]">Estimated Subtotal</span>
              <span className="text-lg font-bold text-[#171717]">{formatINR(totalEstimate)}</span>
            </div>
            <p className="text-[11px] text-[#6B7280]">
              Shipping &amp; applicable taxes are calculated at checkout.
            </p>
          </div>

          {pricing.nextTier && pricing.unitsToNextTier > 0 && (
            <div className="bg-[#FFFFFF] border border-[#D97745]/30 rounded-xl p-2.5 text-[11px] text-[#171717] flex items-start gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#D97745] shrink-0 mt-0.5" />
              <span>
                Add <strong>{pricing.unitsToNextTier}</strong> more piece{pricing.unitsToNextTier === 1 ? '' : 's'} to unlock the{' '}
                <strong>{formatINR(pricing.nextTier.unit_price)}/piece</strong> garment tier.
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {onQuoteAction ? (
              <button
                type="button"
                onClick={() =>
                  onQuoteAction({
                    productId: activeProduct?.id || '',
                    sizeBreakdown: useSizeMatrix ? sizeDist : undefined,
                    productName: activeProduct?.name || 'Custom Apparel',
                    quantity: effectiveQuantity,
                    unitPrice: pricing.unitPrice,
                    printCostPerPiece,
                    total: totalEstimate,
                    printMethod,
                    placement,
                  })
                }
                className="w-full h-10 rounded-xl bg-[#D97745] hover:bg-[#c56736] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Pre-fill Bulk Quote Form</span>
              </button>
            ) : activeProduct ? (
              <Link
                href={`/products/${activeProduct.slug}`}
                className="w-full h-10 rounded-xl bg-[#171717] hover:bg-[#2c2c2c] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <span>Configure &amp; Order {activeProduct.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
