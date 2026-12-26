'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Trash2,
  Upload,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  FileText,
  AlertCircle,
  HelpCircle,
  Loader2,
  Layers,
  ChevronRight,
  Calendar,
} from 'lucide-react';
import { ApparelCategory, BulkMatrixRow, CartItem, Product } from '@/types';
import { calculateCatalogLine, PLACEMENT_SURCHARGE, PRINT_METHOD_SURCHARGE } from '@/lib/pricing';
import { formatINR } from '@/lib/utils';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { getAuthHeaders } from '@/lib/supabase';
import BulkPriceCalculator from '@/components/pricing/BulkPriceCalculator';
import { ARTWORK_ACCEPT, validateArtworkFile } from '@/lib/artwork';
import { validateSizeRows } from '@/lib/size-validation';

interface ProductOption {
  id: string;
  name: string;
  slug: string;
  category_id: string;
  base_price: number;
}

export default function BulkOrdersPage() {
  const router = useRouter();
  const { addItem, replaceItem, items } = useCart();
  const [editingId, setEditingId] = useState<string | null>(null);
  const pendingRows = useRef<BulkMatrixRow[] | null>(null);
  const { user, openAuthModal } = useAuth();

  // 1. Category & Product Selection
  const [category, setCategory] = useState<ApparelCategory>('round-neck-t-shirts');
  const [liveProducts, setLiveProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const currentColors = selectedProduct?.variants?.length
    ? [...new Set(selectedProduct.variants.filter(v => v.is_active !== false).map(v => v.color_name))]
    : (selectedProduct?.colors || []).map(c => c.name);
  const availableSizes = selectedProduct?.variants?.length
    ? [...new Set(selectedProduct.variants.filter(v => v.is_active !== false).map(v => v.size))]
    : selectedProduct?.sizes || [];

  // 2. Matrix rows: multi-color and size quantities
  const [rows, setRows] = useState<BulkMatrixRow[]>([]);
  // 3. Artwork & Customization
  const [printPosition, setPrintPosition] = useState<'front' | 'back' | 'both' | 'left_chest' | 'none'>('front');
  const [printTechnique, setPrintTechnique] = useState<'dtf' | 'screen' | 'embroidery'>('dtf');
  const [artworkFile, setArtworkFile] = useState<File | null>(null);
  const [artworkPreview, setArtworkPreview] = useState<string | null>(null);
  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);
  const [uploadingArtwork, setUploadingArtwork] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Saved 3D designs integration
  const [savedDesigns, setSavedDesigns] = useState<any[]>([]);
  const [selectedDesignId, setSelectedDesignId] = useState<string>('');
  const [restoredLayers, setRestoredLayers] = useState<NonNullable<CartItem['customDetails']>['layers']>();

  // 4. Quote Submission Form State
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [targetDeliveryDate, setTargetDeliveryDate] = useState('');
  const [specialNotes, setSpecialNotes] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [quoteSuccessNumber, setQuoteSuccessNumber] = useState<string | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  // Cart Toast
  const [orderAdded, setOrderAdded] = useState(false);

  // Fetch real catalogue products with bulk_tiers
  useEffect(() => {
    async function loadCatalog() {
      try {
        const res = await fetch('/api/products?status=published&includeDetails=true');
        const json = await res.json();
        const data: Product[] = json.products || [];
        const matching = data.filter(p => p.category === category && p.in_stock !== false);
        setLiveProducts(matching);
        setSelectedProduct(matching[0] || null);
      } catch (e) {
        console.warn('Catalogue load note:', e);
      }
    }
    loadCatalog();
  }, [category]);

  // Load saved 3D designs for authenticated user
  useEffect(() => {
    if (!user) return;
    async function fetchDesigns() {
      try {
        const res = await fetch(`/api/customer/customizations?userId=${user?.id}`, {headers: await getAuthHeaders()});
        const data = await res.json();
        if (data.success && data.designs) {
          setSavedDesigns(data.designs);
        }
      } catch (e) { }
    }
    fetchDesigns();

    if (user.email && !contactEmail) setContactEmail(user.email);
    if (user.user_metadata?.full_name && !contactName) setContactName(user.user_metadata.full_name);
  }, [user]);

  // Reset only when the selected catalog product changes.
  useEffect(() => {
    if (pendingRows.current) {
      setRows(pendingRows.current);
      pendingRows.current = null;
      return;
    }
    const color = selectedProduct?.variants?.find(v => v.is_active !== false)?.color_name || selectedProduct?.colors?.[0]?.name;
    const size = selectedProduct?.variants?.find(v => v.is_active !== false)?.size || selectedProduct?.sizes?.[0];
    setRows(color && size ? [{id: 'row-1', color, size, quantity: Math.max(1, selectedProduct?.min_order_quantity || 1)}] : []);
  }, [selectedProduct?.id]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('cartItem');
    const item = items.find(i => i.id === id && i.type === 'bulk_batch');
    if (item && category !== item.category) { setCategory(item.category); return; }
    const product = liveProducts.find(p => p.id === item?.productId);
    if (!item || !product || editingId === id) return;
    setEditingId(id);
    setSelectedProduct(product);
    setCategory(product.category);
  }, [items, liveProducts, editingId, category]);

  useEffect(() => {
    const item = items.find(i => i.id === editingId);
    if (!item || selectedProduct?.id !== item.productId) return;
    setRows(item.bulkMatrixDetails?.rows || []);
    setPrintPosition(item.customDetails?.placementMode === 'front_back' ? 'both' : item.customDetails?.placementMode === 'back' ? 'back' : item.customDetails?.placementMode === 'left_chest' ? 'left_chest' : item.customDetails?.placementMode === 'none' ? 'none' : 'front');
    setPrintTechnique((item.bulkMatrixDetails?.printingType || 'dtf') as 'dtf' | 'screen' | 'embroidery');
    setArtworkUrl(item.artwork_url || item.customDetails?.frontDesign?.artworkUrl || null);
    setArtworkPreview(item.customDetails?.previewUrl || item.artwork_url || null);
    setRestoredLayers(item.customDetails?.layers);
  }, [editingId, selectedProduct?.id]);

  // Add / Remove rows in the size matrix
  const addRow = () => {
    setRows([
      ...rows,
      {
        id: `row-${Date.now()}`,
        color: currentColors[0],
        size: availableSizes[0] || '',
        quantity: 10,
      },
    ]);
  };

  const removeRow = (id: string) => {
    if (rows.length === 1) return;
    setRows(rows.filter((r) => r.id !== id));
  };

  const updateRow = (id: string, updates: Partial<BulkMatrixRow>) => {
    setRows(rows.map((r) => (r.id === id ? { ...r, ...updates } : r)));
  };

  // Use the same catalog tiers and variant adjustments as checkout.
  const totalUnits = rows.reduce((acc, r) => acc + Math.max(0, Number(r.quantity) || 0), 0);
  const placement = printPosition === 'both' ? 'front_back' : printPosition;
  const adjustment = totalUnits ? rows.reduce((sum, row) => {
    const variant = selectedProduct?.variants?.find(v => v.color_name === row.color && v.size === row.size);
    return sum + (Number(variant?.price_adjustment) || 0) * row.quantity;
  }, 0) / totalUnits : 0;
  const basePrice = Number(selectedProduct?.base_price ?? selectedProduct?.price ?? 0);
  const pricing = calculateCatalogLine(basePrice, selectedProduct?.bulk_price_tiers, totalUnits, placement, adjustment, printTechnique);
  const pricePerPiece = pricing.unitPrice - pricing.printFee;
  const printChargePerPiece = pricing.printFee;
  const effectiveUnitCost = Math.round(pricing.unitPrice * 100) / 100;
  const grossTotal = effectiveUnitCost * totalUnits;
  const slab = {label: pricing.activeTier ? `From ${pricing.activeTier.min_quantity} pieces` : 'Base price'};
  const nextSlab = pricing.nextTier ? {label: `From ${pricing.nextTier.min_quantity} pieces`, pricePerPiece: pricing.nextTier.unit_price} : null;
  const unitsNeededForNextTier = pricing.unitsToNextTier;
  const totalSavings = pricing.bulkSavings;

  // Handle artwork upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateArtworkFile(file);
    if (validation) { setQuoteError(validation); e.target.value = ''; return; }
    setQuoteError(null);
    setArtworkUrl(null);

    setArtworkFile(file);
    setArtworkPreview(URL.createObjectURL(file));
    setSelectedDesignId('');
    setRestoredLayers(undefined);

    setUploadingArtwork(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('bucket', 'customer-designs');

      const res = await fetch('/api/upload-artwork', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.url) {
        setArtworkUrl(data.url);
      } else setQuoteError(data.error || 'Artwork upload failed. Please retry.');
    } catch (err) {
      console.warn('Artwork upload note:', err);
      setQuoteError('Artwork upload failed. Please retry.');
    } finally {
      setUploadingArtwork(false);
    }
  };

  // Handle selecting a saved 3D design
  const handleSelectSavedDesign = (designId: string) => {
    setSelectedDesignId(designId);
    setRestoredLayers(undefined);
    setArtworkFile(null);
    const found = savedDesigns.find((d) => d.id === designId);
    if (found) {
      setArtworkUrl(found.artwork_url || null);
      setArtworkPreview(found.preview_image_url || null);
      if (found.print_technique) setPrintTechnique(found.print_technique as any);
    }
  };

  // 1. Add Bulk Batch to Cart
  const handleAddBatchToCart = () => {
    if (!selectedProduct || totalUnits < (selectedProduct.min_order_quantity || 1)) {
      alert('Please enter at least 1 unit in the size matrix.');
      return;
    }
    if (placement === 'none' && (artworkUrl || selectedDesignId || restoredLayers?.artworks.length || restoredLayers?.textItems.length)) {
      setQuoteError('Choose a print position or remove the artwork for a plain garment.');
      return;
    }

    const batchItem: CartItem = {
      id: editingId || `bulk-batch-${Date.now()}`,
      type: 'bulk_batch',
      productId: selectedProduct?.id,
      name: `Bulk ${selectedProduct?.name || category.replace('-', ' ')} Merch Batch`,
      category,
      image: category === 'hoodies' ? '/assets/hoodie.jpg' : '/assets/tee.jpg',
      price: effectiveUnitCost,
      quantity: totalUnits,
      artwork_url: artworkUrl || undefined,
      selectedColor: `${rows.length} Mixed Colorways`,
      selectedSize: `${totalUnits} Mixed Sizes`,
      pricingSnapshot: {basePrice, tiers:selectedProduct.bulk_price_tiers || [], placement, adjustment, method:printTechnique},
      bulkMatrixDetails: {
        source: 'bulk_desk',
        rows,
        totalUnits,
        printingType: printTechnique,
      },
      customDetails: {
        garmentType: category,
        placementMode: placement,
        layers: selectedDesignId ? {
          artworks: savedDesigns.find(d => d.id === selectedDesignId)?.customization_config?.artworks || [],
          textItems: savedDesigns.find(d => d.id === selectedDesignId)?.text_elements || [],
        } : restoredLayers,
        gsm: category === 'hoodies' ? 380 : 240,
        colorHex: '#171717',
        frontDesign: placement === 'none' || placement === 'back' ? undefined : {
          zone: 'front_chest',
          printTechnique,
          artworkUrl: artworkUrl || artworkPreview || undefined,
        },
        backDesign: placement === 'back' || placement === 'front_back' ? {
          zone: 'upper_back', printTechnique, artworkUrl: artworkUrl || artworkPreview || undefined,
        } : undefined,
        surcharge: printChargePerPiece,
      },
    };

    if (uploadingArtwork || (artworkFile && !artworkUrl)) { setQuoteError('Wait for the artwork upload to finish or retry it.'); return; }
    if (placement === 'none' && (artworkUrl || selectedDesignId || restoredLayers?.artworks.length || restoredLayers?.textItems.length)) {
      setQuoteError('Choose a print position or remove the artwork for a plain garment.');
      return;
    }
    try { validateSizeRows(batchItem, selectedProduct, selectedProduct.variants || []); }
    catch (error) { setQuoteError(error instanceof Error ? error.message : 'Check the size matrix.'); return; }
    if (editingId) replaceItem(editingId, batchItem);
    else addItem(batchItem);
    setOrderAdded(true);
    setTimeout(() => setOrderAdded(false), 3500);
  };

  // 2. Submit Bulk Quotation Request
  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuoteError(null);
    setQuoteSuccessNumber(null);

    if (!selectedProduct || totalUnits < (selectedProduct.min_order_quantity || 1)) {
      setQuoteError('Please specify quantities in the size matrix before submitting a quote.');
      return;
    }

    if (!companyName.trim() || !contactName.trim() || !contactEmail.trim()) {
      setQuoteError('Please fill in organization name, contact name, and email address.');
      return;
    }
    if (uploadingArtwork || (artworkFile && !artworkUrl)) { setQuoteError('Wait for the artwork upload to finish or retry it.'); return; }

    setSubmittingQuote(true);

    try {
      const payload = {
        userId: user?.id || null,
        companyName: companyName.trim(),
        contactName: contactName.trim(),
        email: contactEmail.trim().toLowerCase(),
        phone: contactPhone.trim(),
        productCategory: category,
        productId: selectedProduct?.id || null,
        sizeRows: rows,
        designConfig: selectedDesignId ? {
          ...savedDesigns.find(d => d.id === selectedDesignId)?.customization_config,
          textItems: savedDesigns.find(d => d.id === selectedDesignId)?.text_elements || [],
        } : restoredLayers,
        quantity: totalUnits,
        printTechnique,
        printPosition,
        artworkUrl: artworkUrl || null,
        targetDeliveryDate,
        estimatedPrice: grossTotal,
        notes: specialNotes.trim(),
        sizeBreakdown: rows.map((r) => `${r.color} / Size ${r.size}: ${r.quantity} pcs`),
      };

      const res = await fetch('/api/bulk-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...await getAuthHeaders() },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to submit quotation.');
      }

      setQuoteSuccessNumber(data.quoteNumber || 'PR-BQ-CONFIRMED');
    } catch (err: any) {
      setQuoteError(err.message || 'Error submitting quotation request.');
    } finally {
      setSubmittingQuote(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#F7F5F0] py-10 font-sans text-slate-900">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
        {/* Header Row */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D97745]/10 border border-[#D97745]/25 text-[#D97745] text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>High-Volume Production Desk</span>
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight">
            Bulk Orders &amp; Custom Merch Batches
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
            Order for colleges, corporate teams, hackathons, and conferences with transparent tier pricing, size-wise splits, and official quotation tracking.
          </p>
        </div>

        {/* Real-Time Database-Driven Bulk Price Calculator */}
        {liveProducts.length > 0 && (
          <div className="mb-8">
            <BulkPriceCalculator
              products={liveProducts}
              initialQuantity={25}
              onQuoteAction={(summary) => {
                const product = liveProducts.find(p => p.id === summary.productId);
                if (!product) return;
                setSelectedProduct(product);
                const color = product.variants?.find(v => v.is_active !== false)?.color_name || product.colors?.[0]?.name;
                const size = product.variants?.find(v => v.is_active !== false)?.size || product.sizes?.[0];
                if (color && size) {
                  const entries = Object.entries(summary.sizeBreakdown || {}).filter(([s,n]) => n > 0 && (!product.sizes?.length || product.sizes.includes(s)));
                  const nextRows = entries.length ? entries.map(([s,n],i) => ({id:`calc-${i}`,color,size:s,quantity:n})) : [{id:'calc-0',color,size,quantity:summary.quantity}];
                  if (selectedProduct?.id !== product.id) pendingRows.current = nextRows;
                  setRows(nextRows);
                }
                setPrintPosition(summary.placement === 'front_back' ? 'both' : summary.placement === 'back' ? 'back' : summary.placement === 'left_chest' ? 'left_chest' : summary.placement === 'none' ? 'none' : 'front');
                if (['dtf','screen','embroidery'].includes(summary.printMethod)) setPrintTechnique(summary.printMethod as 'dtf' | 'screen' | 'embroidery');
                setSpecialNotes(
                  `Calculator Estimate: ${summary.productName} | Qty: ${summary.quantity} | Print: ${summary.printMethod.toUpperCase()} (${summary.placement}) | Est. Total: ₹${summary.total.toLocaleString('en-IN')}`
                );
                document.getElementById('bulk-quote-form')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
          </div>
        )}

        {/* Global Notifications */}
        {orderAdded && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Bulk batch added to your shopping cart! ({totalUnits} pcs total)</span>
            </div>
            <Link href="/cart" className="font-bold underline text-emerald-900">
              View Cart &rarr;
            </Link>
          </div>
        )}

        {quoteSuccessNumber && (
          <div className="mb-6 p-6 rounded-3xl bg-white border border-emerald-200 text-xs text-emerald-900 shadow-sm space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-emerald-700">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Quotation Request Submitted Successfully!</span>
            </div>
            <p className="text-slate-600">
              Your quotation reference is <strong>{quoteSuccessNumber}</strong>. The team can review your artwork and size requirements using this reference.
            </p>
            <div className="pt-2 flex gap-3">
              <Link href="/account" className="font-bold text-[#D97745] underline">
                Track in My Account &rarr;
              </Link>
              <button
                type="button"
                onClick={() => setQuoteSuccessNumber(null)}
                className="text-slate-500 hover:text-slate-700"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Category Selector Tabs */}
        <div className="flex gap-2 p-1.5 bg-white border border-slate-200/80 rounded-2xl mb-8 max-w-md shadow-xs">
          {[
            { id: 'round-neck-t-shirts', label: 'T-Shirts (240 GSM)' },
            { id: 'polo-t-shirts', label: 'Polos (230 GSM)' },
            { id: 'hoodies', label: 'Hoodies (380 GSM)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id as ApparelCategory)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${category === tab.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ============================================================= */}
        {/* MAIN 2-COLUMN DESK LAYOUT                                     */}
        {/* ============================================================= */}
        <div className="mb-4">
          <label className="text-sm font-semibold">Catalog product
            <select className="ml-3 rounded-lg border p-2" value={selectedProduct?.id || ''} onChange={e => setSelectedProduct(liveProducts.find(p => p.id === e.target.value) || null)}>
              {!liveProducts.length && <option value="">No available products</option>}
              {liveProducts.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT 7 COLS: SIZE MATRIX & ARTWORK */}
          <div className="min-w-0 lg:col-span-7 space-y-6">
            {/* 1. Size-Wise Quantity Matrix Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h2 className="font-heading text-base font-bold text-slate-900">
                    1. Size &amp; Colour Breakdown Matrix
                  </h2>
                  <p className="text-xs text-slate-500">
                    Split your batch across different sizes and colors
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Row
                </button>
              </div>

              {/* Matrix Rows */}
              <div className="space-y-3">
                {rows.map((row, index) => (
                  <div
                    key={row.id}
                    className="flex flex-col sm:flex-row items-center gap-3 p-3 rounded-2xl bg-[#FAF9F5] border border-slate-200/80"
                  >
                    <span className="text-xs font-mono font-bold text-slate-400 w-6 text-center">
                      #{index + 1}
                    </span>

                    {/* Color Picker */}
                    <div className="min-w-0 flex-1 w-full sm:w-auto">
                      <label className="block text-[10px] font-bold text-slate-500 mb-0.5 sm:hidden">
                        Colour
                      </label>
                      <select
                        value={row.color}
                        onChange={(e) => updateRow(row.id, { color: e.target.value })}
                        className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none"
                      >
                        {currentColors.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Size Picker */}
                    <div className="w-full sm:w-28">
                      <label className="block text-[10px] font-bold text-slate-500 mb-0.5 sm:hidden">
                        Size
                      </label>
                      <select
                        value={row.size}
                        onChange={(e) => updateRow(row.id, { size: e.target.value })}
                        className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none"
                      >
                        {availableSizes.map((s) => (
                          <option key={s} value={s}>
                            Size {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Quantity Input */}
                    <div className="w-full sm:w-28">
                      <label className="block text-[10px] font-bold text-slate-500 mb-0.5 sm:hidden">
                        Quantity
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={row.quantity}
                        onChange={(e) =>
                          updateRow(row.id, { quantity: Math.max(1, parseInt(e.target.value) || 1) })
                        }
                        className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold font-mono text-slate-900 focus:outline-none text-center"
                      />
                    </div>

                    {/* Remove Row Button */}
                    <button
                      type="button"
                      disabled={rows.length === 1}
                      onClick={() => removeRow(row.id)}
                      className="p-2 text-rose-500 hover:text-rose-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Total Units Summary */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <span className="font-semibold text-slate-600">Total Merch Units:</span>
                <span className="font-heading font-black text-lg text-slate-900">
                  {totalUnits} Pieces
                </span>
              </div>
            </div>

            {/* 2. Custom Artwork & Saved 3D Design Selector */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <h2 className="font-heading text-base font-bold text-slate-900 pb-2 border-b border-slate-100">
                2. Artwork &amp; Proofing
              </h2>

              {/* Option A: Select from Saved 3D Designs */}
              {savedDesigns.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Select from Your Saved 3D Designs (Optional)
                  </label>
                  <select
                    value={selectedDesignId}
                    onChange={(e) => handleSelectSavedDesign(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-medium text-slate-800 focus:outline-none"
                  >
                    <option value="">-- Choose a saved 3D design or upload new artwork below --</option>
                    {savedDesigns.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.color_name}, Size {d.size})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Option B: Upload Artwork */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Upload Vector / High-Res Design File
                </label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".png,.jpg,.jpeg,.webp,.svg,.pdf"
                  className="hidden"
                />

                {!artworkPreview ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingArtwork}
                    className="w-full h-24 border-2 border-dashed border-slate-300 hover:border-slate-400 rounded-2xl flex flex-col items-center justify-center gap-1.5 bg-[#FAF9F5] text-slate-600 cursor-pointer transition-colors"
                  >
                    {uploadingArtwork ? (
                      <>
                        <Loader2 className="w-5 h-5 text-[#D97745] animate-spin" />
                        <span className="text-xs font-semibold">Validating and uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-slate-400" />
                        <span className="text-xs font-bold text-slate-800">Choose Artwork File</span>
                        <span className="text-[10px] text-slate-400">PNG, JPG, SVG, PDF up to 20MB</span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF9F5] border border-slate-200">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                        <img src={artworkPreview} alt="Artwork preview" className="w-full h-full object-contain" />
                      </div>
                      <div className="text-xs">
                        <span className="font-bold text-slate-800 block truncate max-w-xs">
                          {artworkFile?.name || 'Saved 3D Artwork Attached'}
                        </span>
                        <span className="text-emerald-700 font-semibold text-[11px]">Ready for proofing</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setArtworkFile(null);
                        setArtworkPreview(null);
                        setArtworkUrl(null);
                        setSelectedDesignId('');
                        setRestoredLayers(undefined);
                      }}
                      className="text-rose-600 hover:text-rose-800 text-xs font-semibold p-1"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {/* Print Technique & Positions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Print Technique</label>
                  <select
                    value={printTechnique}
                    onChange={(e) => setPrintTechnique(e.target.value as any)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-semibold"
                  >
                    <option value="dtf">DTF Printing (High-Def Full Color)</option>
                    <option value="screen">Screen printing</option>
                    <option value="embroidery">Embroidery</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Print Position</label>
                  <select
                    value={printPosition}
                    onChange={(e) => setPrintPosition(e.target.value as any)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-semibold"
                  >
                    <option value="front">Front Chest Only</option>
                    <option value="none">Plain garment</option>
                    <option value="back">Back Only</option>
                    <option value="left_chest">Left Chest</option>
                    <option value="both">Both Front &amp; Back (+₹{(PLACEMENT_SURCHARGE.front_back - PLACEMENT_SURCHARGE.front)}/pc)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT 5 COLS: TIER VISUALIZER & ACTIONS */}
          <div className="min-w-0 lg:col-span-5 space-y-6">
            {/* Live Pricing Breakdown Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <h2 className="font-heading text-lg font-bold text-slate-900 pb-2 border-b border-slate-100">
                Transparent Tier Pricing
              </h2>

              {/* Active Tier Stepper / Visualizer */}
              <div className="p-4 rounded-2xl bg-[#FAF9F5] border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Active Tier:</span>
                  <span className="font-bold text-slate-900 px-2 py-0.5 rounded-full bg-slate-900 text-white text-[11px]">
                    {slab.label}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Base Unit Rate:</span>
                  <span className="font-bold text-slate-900">{formatINR(pricePerPiece)}/pc</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Print Surcharges:</span>
                  <span className="font-bold text-slate-900">+{formatINR(printChargePerPiece)}/pc</span>
                </div>

                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">Effective Unit Price:</span>
                  <span className="font-mono text-base font-extrabold text-slate-900">
                    {formatINR(effectiveUnitCost)}
                  </span>
                </div>

                {nextSlab && unitsNeededForNextTier > 0 && (
                  <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-900 flex items-start gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#D97745] shrink-0 mt-0.5" />
                    <span>
                      Add <strong>{unitsNeededForNextTier} more units</strong> to unlock the {nextSlab.label} tier at{' '}
                      <strong>{formatINR(nextSlab.pricePerPiece)}/pc</strong>!
                    </span>
                  </div>
                )}
              </div>

              {/* Pricing Totals */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Batch Units:</span>
                  <span className="font-bold">{totalUnits} pieces</span>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-xs text-emerald-400">
                    <span>Wholesale Bulk Savings:</span>
                    <span>-{formatINR(totalSavings)}</span>
                  </div>
                )}
                <div className="h-[1px] bg-slate-800 my-1" />
                <div className="flex justify-between items-baseline">
                  <span className="text-xs text-slate-300">Estimated Total:</span>
                  <span className="font-heading text-2xl font-black text-[#D97745]">
                    {formatINR(grossTotal)}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  *Transparent volume manufacturing estimate excluding shipping and separately calculated taxes.
                </p>
              </div>

              {/* Action 1: Add Batch to Cart */}
              <button
                type="button"
                onClick={handleAddBatchToCart}
                className="w-full h-12 rounded-2xl bg-[#171717] hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" /> Add Merch Batch to Shopping Cart
              </button>
            </div>

            {/* Action 2: Formal Quotation Submission Form */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <div>
                <h3 className="font-heading text-base font-bold text-slate-900">
                  Submit Official Quotation Request
                </h3>
                <p className="text-xs text-slate-500">
                  Need custom GST invoices, purchase orders, or bespoke fabric sampling? Submit for a formal quote.
                </p>
              </div>

              {quoteError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{quoteError}</span>
                </div>
              )}

              <form id="bulk-quote-form" onSubmit={handleSubmitQuote} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Company / Organization *</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Acme Innovations Corp"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Contact Person *</label>
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Your Full Name"
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Official Email Address *</label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Delivery Date</label>
                  <input
                    type="date"
                    value={targetDeliveryDate}
                    onChange={(e) => setTargetDeliveryDate(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] focus:outline-none text-slate-700"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Special Instructions / Notes</label>
                  <textarea
                    rows={2}
                    value={specialNotes}
                    onChange={(e) => setSpecialNotes(e.target.value)}
                    placeholder="e.g., Specific pantone codes, sleeve branding, individual polybagging..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-[#FAF9F5] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingQuote}
                  className="w-full h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {submittingQuote ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Recording Quotation Request...
                    </>
                  ) : (
                    <>
                      <FileText className="w-4 h-4 text-[#D97745]" /> Submit for Formal Quotation &rarr;
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
