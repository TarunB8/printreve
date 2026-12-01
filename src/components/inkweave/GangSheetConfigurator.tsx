'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Grid,
  Upload,
  Plus,
  Trash2,
  RotateCw,
  Maximize2,
  Copy,
  ShoppingBag,
  MessageCircle,
  Sparkles,
  Check,
  Move,
  Layers,
} from 'lucide-react';
import { DTF_DESIGNS, DtfDesignAsset, GangFilmType } from './data';
import { formatINR } from '@/lib/utils';

export interface PlacedGangItem {
  instanceId: string;
  designId: string;
  name: string;
  src: string;
  // Position in inches on 22" x 36" sheet (top-left origin)
  xIn: number;
  yIn: number;
  widthIn: number;
  heightIn: number;
  rotation: number;
}

interface GangSheetConfiguratorProps {
  accentHex: string;
  externalDesignToAdd?: DtfDesignAsset | null;
  onExternalDesignHandled?: () => void;
  uploadTriggerCount?: number;
  onAddGangSheetToCart: (config: {
    filmType: GangFilmType;
    items: PlacedGangItem[];
    totalPrice: number;
    wastePercent: number;
  }) => void;
}

const SHEET_W_IN = 22;
const SHEET_H_IN = 36;
const TOTAL_SHEET_AREA = SHEET_W_IN * SHEET_H_IN; // 792 sq in

const INITIAL_ITEMS: PlacedGangItem[] = [
  {
    instanceId: 'gang-init-1',
    designId: DTF_DESIGNS[0].id,
    name: DTF_DESIGNS[0].name,
    src: DTF_DESIGNS[0].svgMarkup,
    xIn: 1.5,
    yIn: 1.5,
    widthIn: 9,
    heightIn: 11,
    rotation: 0,
  },
  {
    instanceId: 'gang-init-2',
    designId: DTF_DESIGNS[2].id,
    name: DTF_DESIGNS[2].name,
    src: DTF_DESIGNS[2].svgMarkup,
    xIn: 12,
    yIn: 2,
    widthIn: 8.5,
    heightIn: 8.5,
    rotation: 0,
  },
  {
    instanceId: 'gang-init-3',
    designId: DTF_DESIGNS[3].id,
    name: DTF_DESIGNS[3].name,
    src: DTF_DESIGNS[3].svgMarkup,
    xIn: 2,
    yIn: 15,
    widthIn: 10,
    heightIn: 10,
    rotation: 0,
  },
];

export default function GangSheetConfigurator({
  accentHex,
  externalDesignToAdd,
  onExternalDesignHandled,
  uploadTriggerCount = 0,
  onAddGangSheetToCart,
}: GangSheetConfiguratorProps) {
  const [filmType, setFilmType] = useState<GangFilmType>('Hot Peel');
  const [items, setItems] = useState<PlacedGangItem[]>(INITIAL_ITEMS);
  const [selectedId, setSelectedId] = useState<string | null>(INITIAL_ITEMS[0].instanceId);
  const [showGrid, setShowGrid] = useState(true);
  const [addedToast, setAddedToast] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragStateRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origXIn: number;
    origYIn: number;
  } | null>(null);

  // Trigger file picker when Hero [Upload Your Art] is clicked
  useEffect(() => {
    if (uploadTriggerCount > 0) {
      fileInputRef.current?.click();
    }
  }, [uploadTriggerCount]);

  // Add external design when sent from Virtual Try-On or Rail
  useEffect(() => {
    if (!externalDesignToAdd) return;
    addDesignToSheet(externalDesignToAdd);
    onExternalDesignHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalDesignToAdd]);

  const addDesignToSheet = (design: DtfDesignAsset, dropXIn?: number, dropYIn?: number) => {
    const w = design.defaultWidthIn;
    const h = design.defaultHeightIn;
    const offsetIndex = items.length % 5;
    const xIn =
      typeof dropXIn === 'number'
        ? Math.max(0, Math.min(SHEET_W_IN - w, dropXIn - w / 2))
        : Math.min(SHEET_W_IN - w, 1.5 + offsetIndex * 2.2);
    const yIn =
      typeof dropYIn === 'number'
        ? Math.max(0, Math.min(SHEET_H_IN - h, dropYIn - h / 2))
        : Math.min(SHEET_H_IN - h, 2 + offsetIndex * 4.5);

    const newItem: PlacedGangItem = {
      instanceId: `gang-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      designId: design.id,
      name: design.name,
      src: design.svgMarkup,
      xIn: Number(xIn.toFixed(1)),
      yIn: Number(yIn.toFixed(1)),
      widthIn: w,
      heightIn: h,
      rotation: 0,
    };

    setItems((prev) => [...prev, newItem]);
    setSelectedId(newItem.instanceId);
  };

  const handleUploadCustomArt = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const newItem: PlacedGangItem = {
        instanceId: `custom-${Date.now()}`,
        designId: `upload-${Date.now()}`,
        name: file.name.replace(/\.[^/.]+$/, ''),
        src: dataUrl,
        xIn: 6,
        yIn: 8,
        widthIn: 9,
        heightIn: 9,
        rotation: 0,
      };
      setItems((prev) => [...prev, newItem]);
      setSelectedId(newItem.instanceId);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const selectedItem = items.find((i) => i.instanceId === selectedId) || null;

  const updateSelectedItem = (updates: Partial<PlacedGangItem>) => {
    if (!selectedId) return;
    setItems((prev) =>
      prev.map((item) => {
        if (item.instanceId !== selectedId) return item;
        const next = { ...item, ...updates };
        next.xIn = Math.max(0, Math.min(SHEET_W_IN - next.widthIn, next.xIn));
        next.yIn = Math.max(0, Math.min(SHEET_H_IN - next.heightIn, next.yIn));
        return next;
      })
    );
  };

  const duplicateSelected = () => {
    if (!selectedItem) return;
    const clone: PlacedGangItem = {
      ...selectedItem,
      instanceId: `gang-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      xIn: Math.min(SHEET_W_IN - selectedItem.widthIn, selectedItem.xIn + 1.5),
      yIn: Math.min(SHEET_H_IN - selectedItem.heightIn, selectedItem.yIn + 1.5),
    };
    setItems((prev) => [...prev, clone]);
    setSelectedId(clone.instanceId);
  };

  const removeSelected = () => {
    if (!selectedId) return;
    setItems((prev) => prev.filter((i) => i.instanceId !== selectedId));
    setSelectedId(null);
  };

  // Pointer Drag inside 22" x 36" sheet
  const handleItemPointerDown = (e: React.PointerEvent, item: PlacedGangItem) => {
    e.stopPropagation();
    setSelectedId(item.instanceId);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      id: item.instanceId,
      startX: e.clientX,
      startY: e.clientY,
      origXIn: item.xIn,
      origYIn: item.yIn,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent) => {
    if (!dragStateRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const pxPerInX = rect.width / SHEET_W_IN;
    const pxPerInY = rect.height / SHEET_H_IN;

    const dxIn = (e.clientX - dragStateRef.current.startX) / pxPerInX;
    const dyIn = (e.clientY - dragStateRef.current.startY) / pxPerInY;

    const targetId = dragStateRef.current.id;
    const origX = dragStateRef.current.origXIn;
    const origY = dragStateRef.current.origYIn;

    setItems((prev) =>
      prev.map((item) => {
        if (item.instanceId !== targetId) return item;
        const clampedX = Math.max(0, Math.min(SHEET_W_IN - item.widthIn, origX + dxIn));
        const clampedY = Math.max(0, Math.min(SHEET_H_IN - item.heightIn, origY + dyIn));
        return {
          ...item,
          xIn: Math.round(clampedX * 4) / 4,
          yIn: Math.round(clampedY * 4) / 4,
        };
      })
    );
  };

  const handleCanvasPointerUp = () => {
    dragStateRef.current = null;
  };

  // HTML5 Drag & Drop from Design Palette onto Sheet
  const handleDropOnCanvas = (e: React.DragEvent) => {
    e.preventDefault();
    const designId = e.dataTransfer.getData('text/plain');
    const found = DTF_DESIGNS.find((d) => d.id === designId);
    if (!found || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const dropXIn = ((e.clientX - rect.left) / rect.width) * SHEET_W_IN;
    const dropYIn = ((e.clientY - rect.top) / rect.height) * SHEET_H_IN;
    addDesignToSheet(found, dropXIn, dropYIn);
  };

  // Live Price & Waste % Calculation
  const usedArea = items.reduce((acc, item) => acc + item.widthIn * item.heightIn, 0);
  const usedPercent = Math.min(100, Math.round((usedArea / TOTAL_SHEET_AREA) * 100));
  const wastePercent = Math.max(0, 100 - usedPercent);

  const baseSheetPrice = 499;
  const filmModifier = filmType === 'UV DTF' ? 200 : filmType === 'Cold Peel' ? 50 : 0;
  const perDesignFee = 99;
  const designSurcharge = items.length * perDesignFee;
  const totalPrice = baseSheetPrice + filmModifier + designSurcharge;

  const handleAddToCartClick = () => {
    onAddGangSheetToCart({
      filmType,
      items,
      totalPrice,
      wastePercent,
    });
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 3000);
  };

  const whatsappSummary = encodeURIComponent(
    `Hi INKWEAVE / PrintReve! I built a custom 22"x36" Gang Sheet:\n- Film Type: ${filmType}\n- Total Designs: ${items.length}\n- Sheet Utilization: ${usedPercent}% (${wastePercent}% waste)\n- Total Price: ₹${totalPrice}`
  );

  return (
    <section
      id="gang-sheet-configurator"
      className="py-24 bg-[#0B0B0B] text-[#F5F1E8] border-t border-white/10 relative overflow-hidden"
    >
      {/* Subtle Neon Ambient Glow */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] rounded-full blur-[160px] opacity-20 pointer-events-none"
        style={{ backgroundColor: accentHex }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#FF4D00] flex items-center gap-2">
              <Layers className="w-3.5 h-3.5" />
              09 // INTERACTIVE GANG SHEET CONFIGURATOR
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight mt-2">
              Three Films, One Gang Sheet.
            </h2>
            <p className="text-sm text-[#F5F1E8]/65 mt-2 max-w-2xl">
              Drag &amp; drop designs onto your <span className="text-[#F5F1E8] font-bold">22&quot; × 36&quot;</span> film sheet, resize, rotate, and minimize waste before pressing.
            </p>
          </div>

          {/* Top Film Type Selector */}
          <div className="flex flex-wrap items-center gap-2 bg-[#141414] p-1.5 rounded-2xl border border-white/15">
            {(['Hot Peel', 'Cold Peel', 'UV DTF'] as GangFilmType[]).map((ft) => {
              const active = filmType === ft;
              return (
                <button
                  key={ft}
                  type="button"
                  onClick={() => setFilmType(ft)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'text-white shadow-lg'
                      : 'text-[#F5F1E8]/65 hover:text-white hover:bg-white/5'
                  }`}
                  style={{
                    backgroundColor: active ? accentHex : undefined,
                  }}
                >
                  {ft}
                  <span className="ml-1.5 text-[10px] opacity-80 font-mono">
                    {ft === 'Hot Peel' ? 'Base' : ft === 'Cold Peel' ? '+₹50' : '+₹200'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 3-Column Configurator Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT RAIL: Design Palette + Upload */}
          <div className="lg:col-span-3 rounded-3xl border border-white/12 bg-[#121212] p-4 sm:p-5 space-y-5">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-[#F5F1E8]/60 mb-2.5">
                1. Upload Your Art
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.svg"
                onChange={handleUploadCustomArt}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3.5 px-4 rounded-2xl border-2 border-dashed border-white/20 hover:border-[#FF4D00] bg-white/[0.03] hover:bg-white/[0.06] text-xs font-bold flex flex-col items-center gap-1.5 transition-all cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#FF4D00]" />
                <span>Upload PNG / SVG</span>
                <span className="text-[10px] font-mono text-[#F5F1E8]/45">300 DPI Transparent</span>
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-mono uppercase tracking-wider text-[#F5F1E8]/60">
                  2. Drag or Tap to Add
                </span>
                <span className="text-[10px] font-mono text-[#FF4D00]">8 PRO ASSETS</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                {DTF_DESIGNS.map((design) => (
                  <div
                    key={design.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', design.id)}
                    onClick={() => addDesignToSheet(design)}
                    className="group p-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 hover:border-[#FF4D00] transition-all cursor-grab active:cursor-grabbing flex flex-col items-center text-center"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={design.svgMarkup}
                      alt={design.name}
                      className="w-14 h-14 object-contain group-hover:scale-105 transition-transform"
                    />
                    <div className="text-[11px] font-bold text-[#F5F1E8] truncate w-full mt-1.5">
                      {design.name}
                    </div>
                    <div className="text-[9px] font-mono text-[#F5F1E8]/50 flex items-center gap-1 mt-0.5">
                      <Plus className="w-2.5 h-2.5 text-[#FF4D00]" />
                      {design.defaultWidthIn}&quot;×{design.defaultHeightIn}&quot;
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Selected Layer Quick Transform Controls */}
            {selectedItem && (
              <div className="pt-4 border-t border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase text-[#FF4D00] font-bold truncate max-w-[140px]">
                    {selectedItem.name}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={duplicateSelected}
                      title="Duplicate"
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-xs cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={removeSelected}
                      title="Delete"
                      className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 text-xs cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Size Slider */}
                <div>
                  <div className="flex justify-between text-[10px] font-mono text-[#F5F1E8]/60 mb-1">
                    <span className="flex items-center gap-1">
                      <Maximize2 className="w-3 h-3" /> Width
                    </span>
                    <span>
                      {selectedItem.widthIn.toFixed(1)}&quot; × {selectedItem.heightIn.toFixed(1)}&quot;
                    </span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="20"
                    step="0.5"
                    value={selectedItem.widthIn}
                    onChange={(e) => {
                      const newW = parseFloat(e.target.value);
                      const ratio = selectedItem.heightIn / (selectedItem.widthIn || 1);
                      updateSelectedItem({
                        widthIn: newW,
                        heightIn: Math.min(24, Math.max(2, Number((newW * ratio).toFixed(1)))),
                      });
                    }}
                    className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#FF4D00]"
                  />
                </div>

                {/* Rotation Slider */}
                <div>
                  <div className="flex justify-between text-[10px] font-mono text-[#F5F1E8]/60 mb-1">
                    <span className="flex items-center gap-1">
                      <RotateCw className="w-3 h-3" /> Rotate
                    </span>
                    <span>{selectedItem.rotation}°</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="15"
                    value={selectedItem.rotation}
                    onChange={(e) => updateSelectedItem({ rotation: Number(e.target.value) })}
                    className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#FF4D00]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* CENTER: 22" x 36" Interactive Gang Sheet Canvas */}
          <div className="lg:col-span-5 flex flex-col items-center">
            {/* Sheet Toolbar */}
            <div className="w-full flex items-center justify-between mb-3 px-2">
              <div className="flex items-center gap-2 text-xs font-mono text-[#F5F1E8]/70">
                <Move className="w-3.5 h-3.5 text-[#FF4D00]" />
                <span>22&quot; × 36&quot; Printable Film</span>
              </div>
              <button
                type="button"
                onClick={() => setShowGrid(!showGrid)}
                className={`px-3 py-1 rounded-full text-[11px] font-mono border flex items-center gap-1.5 transition-colors cursor-pointer ${
                  showGrid
                    ? 'bg-white/10 border-white/25 text-white'
                    : 'bg-transparent border-white/10 text-[#F5F1E8]/50'
                }`}
              >
                <Grid className="w-3 h-3" />
                {showGrid ? 'Grid ON' : 'Grid OFF'}
              </button>
            </div>

            {/* 22:36 Aspect Ratio Sheet */}
            <div
              ref={canvasRef}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={handleCanvasPointerUp}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDropOnCanvas}
              onClick={() => setSelectedId(null)}
              className="relative w-full max-w-[440px] rounded-2xl border-2 border-white/25 bg-[#0E0E0E] shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden select-none touch-none"
              style={{
                aspectRatio: '22 / 36',
                backgroundImage: showGrid
                  ? 'linear-gradient(to right, rgba(245,241,232,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,241,232,0.08) 1px, transparent 1px)'
                  : undefined,
                backgroundSize: showGrid ? `${100 / 22}% ${100 / 36}%` : undefined,
              }}
            >
              {/* Margin Safe Area Guide */}
              <div className="absolute inset-2 border border-dashed border-white/10 rounded-xl pointer-events-none" />

              {/* Ruler Badges */}
              <div className="absolute top-1.5 left-2.5 text-[9px] font-mono text-[#F5F1E8]/40 pointer-events-none">
                0&quot;
              </div>
              <div className="absolute top-1.5 right-2.5 text-[9px] font-mono text-[#F5F1E8]/40 pointer-events-none">
                22&quot; W
              </div>
              <div className="absolute bottom-1.5 left-2.5 text-[9px] font-mono text-[#F5F1E8]/40 pointer-events-none">
                36&quot; H
              </div>

              {/* Placed Designs */}
              {items.map((item) => {
                const isSelected = selectedId === item.instanceId;
                return (
                  <div
                    key={item.instanceId}
                    onPointerDown={(e) => handleItemPointerDown(e, item)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(item.instanceId);
                    }}
                    className={`absolute cursor-move flex items-center justify-center transition-shadow ${
                      isSelected
                        ? 'ring-2 ring-[#FF4D00] bg-[#FF4D00]/10 z-20'
                        : 'hover:ring-1 hover:ring-white/40 z-10'
                    }`}
                    style={{
                      left: `${(item.xIn / SHEET_W_IN) * 100}%`,
                      top: `${(item.yIn / SHEET_H_IN) * 100}%`,
                      width: `${(item.widthIn / SHEET_W_IN) * 100}%`,
                      height: `${(item.heightIn / SHEET_H_IN) * 100}%`,
                      transform: `rotate(${item.rotation}deg)`,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.src}
                      alt={item.name}
                      draggable={false}
                      className="w-full h-full object-contain pointer-events-none"
                    />
                    {isSelected && (
                      <span className="absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-[#FF4D00] text-[9px] font-mono font-bold text-white whitespace-nowrap">
                        {item.widthIn.toFixed(1)}&quot;×{item.heightIn.toFixed(1)}&quot;
                      </span>
                    )}
                  </div>
                );
              })}

              {items.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 text-[#F5F1E8]/40 pointer-events-none">
                  <Sparkles className="w-8 h-8 mb-2 text-[#FF4D00]" />
                  <p className="text-xs font-bold">Drop designs here to build your Gang Sheet</p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANEL: Live Price Calculator & Waste % Meter */}
          <div className="lg:col-span-4 rounded-3xl border border-white/15 bg-[#121212] p-6 space-y-6">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#FF4D00] font-bold">
                LIVE TELEMETRY &amp; PRICING
              </span>
              <h3 className="text-2xl font-black mt-1">Gang Sheet Summary</h3>
            </div>

            {/* Key Specs */}
            <div className="space-y-3 text-xs p-4 rounded-2xl bg-[#0A0A0A] border border-white/10">
              <div className="flex justify-between">
                <span className="text-[#F5F1E8]/55">Sheet Size</span>
                <span className="font-mono font-bold text-[#F5F1E8]">22&quot; × 36&quot; (792 sq.in)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#F5F1E8]/55">Total Designs</span>
                <span className="font-mono font-bold text-[#F5F1E8]">{items.length} placed</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#F5F1E8]/55">Film Type</span>
                <span className="font-mono font-bold" style={{ color: accentHex }}>
                  {filmType}
                </span>
              </div>
            </div>

            {/* Waste % Meter */}
            <div className="p-4 rounded-2xl bg-[#0A0A0A] border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono uppercase text-[#F5F1E8]/60">Sheet Efficiency</span>
                <span
                  className={`font-mono font-bold ${
                    wastePercent <= 45 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {usedPercent}% Used · {wastePercent}% Waste
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  animate={{ width: `${usedPercent}%` }}
                  transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                  className="h-full rounded-full"
                  style={{
                    background:
                      wastePercent <= 45
                        ? 'linear-gradient(90deg, #10B981, #34D399)'
                        : `linear-gradient(90deg, ${accentHex}, #FF2E88)`,
                  }}
                />
              </div>
              <p className="text-[11px] text-[#F5F1E8]/50">
                {wastePercent > 50
                  ? 'Tip: Pack more chest logos or neck tags into empty grid space to maximize value.'
                  : 'Great packing! Minimal film waste on this press sheet.'}
              </p>
            </div>

            {/* Price Breakdown in ₹ */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-[#F5F1E8]/65">
                <span>Base Sheet (22&quot; × 36&quot;)</span>
                <span className="font-mono">{formatINR(baseSheetPrice)}</span>
              </div>
              <div className="flex justify-between text-[#F5F1E8]/65">
                <span>Designs ({items.length} × ₹{perDesignFee})</span>
                <span className="font-mono">+{formatINR(designSurcharge)}</span>
              </div>
              {filmModifier > 0 && (
                <div className="flex justify-between text-[#F5F1E8]/65">
                  <span>{filmType} Upgrade</span>
                  <span className="font-mono">+{formatINR(filmModifier)}</span>
                </div>
              )}
              <div className="h-[1px] bg-white/10 my-2" />
              <div className="flex justify-between items-baseline">
                <span className="text-sm font-bold text-[#F5F1E8]">Total Price</span>
                <span className="text-3xl font-black font-mono text-[#FF4D00]">
                  {formatINR(totalPrice)}
                </span>
              </div>
            </div>

            {/* CTAs */}
            <div className="space-y-2.5">
              {addedToast && (
                <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Gang Sheet added to your PrintReve Cart!</span>
                </div>
              )}

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={items.length === 0}
                onClick={handleAddToCartClick}
                className="w-full py-4 rounded-2xl text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl disabled:opacity-40 cursor-pointer"
                style={{
                  background: `linear-gradient(135deg, ${accentHex} 0%, #FF2E88 100%)`,
                  boxShadow: `0 8px 30px ${accentHex}45`,
                }}
              >
                <ShoppingBag className="w-4 h-4" />
                Add To Cart — {formatINR(totalPrice)}
              </motion.button>

              <a
                href={`https://wa.me/919999999999?text=${whatsappSummary}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 text-[#F5F1E8] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                Order Gang Sheet on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
