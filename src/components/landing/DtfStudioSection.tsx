'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { getChapterLabel, studio } from '@/content/dtfLanding';
import { acquireWebGLSlot, canAcquireWebGLSlot, releaseWebGLSlot, subscribeSlotChange } from '@/lib/webglBudget';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { Cap, Hoodie, Tee } from './Garments';
import type { DtfGarment, DtfPrintSide, DtfSceneRef } from './DtfScene';

const LazyDtfScene = dynamic(() => import('./DtfScene'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[420px] sm:min-h-[500px] flex items-center justify-center font-mono text-xs uppercase tracking-[0.16em] text-[var(--ink-muted)]">
      Loading 3D Studio Preview…
    </div>
  ),
});

const SWATCHES = [
  { name: 'Black', hex: '#111318' },
  { name: 'White', hex: '#f4f4f2' },
  { name: 'Navy', hex: '#1c2a4a' },
  { name: 'Red', hex: '#c8202f' },
  { name: 'Royal', hex: '#1f4fd8' },
  { name: 'Forest', hex: '#1f5a3a' },
  { name: 'Mustard', hex: '#e0a82e' },
  { name: 'Grey', hex: '#8b8f97' },
];

const SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;

export function DtfStudioSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<DtfSceneRef>(null);
  const prevUrlRef = useRef<string | null>(null);

  const [shouldMount3D, setShouldMount3D] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [garment, setGarment] = useState<DtfGarment>('hoodie');
  const [color, setColor] = useState(SWATCHES[2]);
  const [side, setSide] = useState<DtfPrintSide>('front');
  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);
  const [textOverlay, setTextOverlay] = useState('PRINTREVE');
  const [sizePct, setSizePct] = useState(60);
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);
  const [showGuide, setShowGuide] = useState(false);
  const guideTimerRef = useRef<number | null>(null);
  const [selectedSizes, setSelectedSizes] = useState<string[]>(['M', 'L', 'XL']);
  const [quantity, setQuantity] = useState(25);

  const flashGuide = () => {
    setShowGuide(true);
    if (guideTimerRef.current) window.clearTimeout(guideTimerRef.current);
    guideTimerRef.current = window.setTimeout(() => setShowGuide(false), 1000);
  };

  const isNearRef = useRef(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const tryMount = () => {
      if (isNearRef.current && canAcquireWebGLSlot('landing-studio-preview', 5)) {
        setShouldMount3D(true);
      }
    };

    const nearIo = new IntersectionObserver(
      (entries) => {
        const near = entries.some((e) => e.isIntersecting);
        isNearRef.current = near;
        if (!near) {
          setShouldMount3D(false);
          releaseWebGLSlot('landing-studio-preview');
        } else {
          tryMount();
        }
      },
      { rootMargin: '450px 0px' }
    );
    nearIo.observe(el);

    const viewIo = new IntersectionObserver(
      (entries) => setIsInView(entries.some((e) => e.isIntersecting)),
      { threshold: 0.01 }
    );
    viewIo.observe(el);

    const unsubBudget = subscribeSlotChange(tryMount);

    return () => {
      nearIo.disconnect();
      viewIo.disconnect();
      unsubBudget();
      releaseWebGLSlot('landing-studio-preview');
    };
  }, []);

  useEffect(() => {
    if (!shouldMount3D) return;
    return acquireWebGLSlot('landing-studio-preview', 5, () => setShouldMount3D(false));
  }, [shouldMount3D]);

  useEffect(() => {
    return () => {
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      if (guideTimerRef.current) window.clearTimeout(guideTimerRef.current);
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    const url = URL.createObjectURL(file);
    prevUrlRef.current = url;
    setArtworkUrl(url);
    flashGuide();

    // Persist lightweight data URL for /studio Customise & Order handoff
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.length < 1_500_000) {
        try {
          sessionStorage.setItem('printreve-handoff-art', reader.result);
        } catch {}
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleSize = (sz: string) => {
    setSelectedSizes((prev) =>
      prev.includes(sz) ? (prev.length > 1 ? prev.filter((s) => s !== sz) : prev) : [...prev, sz]
    );
  };

  const handleDownload = () => {
    const dataUrl = sceneRef.current?.capturePng();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `printreve-${garment}-${color.name.toLowerCase()}.png`;
    a.click();
  };

  const garmentLabel = garment === 'tee' ? 'Tee' : garment === 'hoodie' ? 'Hoodie' : 'Cap';
  const effectiveSide = garment === 'cap' ? 'Front' : side === 'front' ? 'Front' : 'Back';
  const waMessage = [
    "Hi Printreve! I'd like to order:",
    `• Garment: ${garmentLabel} (${color.name})`,
    `• Print side: ${effectiveSide}`,
    `• Sizes: ${selectedSizes.join(', ')}`,
    `• Quantity: ${quantity}`,
    "I'll attach my design preview in this chat.",
  ].join('\n');

  const Fallback2D = (
    <div className="w-full h-full flex items-center justify-center p-8">
      <div className="w-[65%] max-w-[280px]">
        {garment === 'tee' && <Tee color={color.hex} />}
        {garment === 'hoodie' && <Hoodie color={color.hex} />}
        {garment === 'cap' && <Cap color={color.hex} />}
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      id="studio"
      aria-labelledby="studio-title"
      className="relative z-20 py-20 md:py-28 px-4 sm:px-6 md:px-[6vw] border-t border-[var(--hair)]"
      style={{ backgroundColor: 'var(--page-bg)' }}
    >
      <div className="max-w-[1200px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="heading-scanline pb-1 flex items-center gap-3">
              <p data-eyebrow-reveal className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">
                {studio.eyebrow}
              </p>
              <span aria-hidden="true" className="font-mono text-[11px] tracking-[0.18em] text-[var(--ink-muted)]/70">
                {getChapterLabel('studio')}
              </span>
            </div>
            <h2 id="studio-title" data-word-heading className="mt-4 font-michroma text-dtf-display text-[var(--ink-primary)]">
              {studio.heading}
            </h2>
            <p data-reveal className="mt-4 max-w-[40rem] font-manrope text-base text-[var(--ink-muted)]">
              {studio.body}
            </p>
          </div>
          <Link
            href="/studio"
            className="magnetic-cta shrink-0 h-10 px-5 rounded-full bg-[var(--ink-primary)] text-[var(--page-bg)] hover:bg-[var(--brand-accent)] hover:text-white font-manrope text-xs font-semibold inline-flex items-center justify-center transition-colors"
          >
            Open Full 3D Studio &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* 3D Viewport */}
          <div className="lg:col-span-7 relative min-h-[420px] sm:min-h-[500px] rounded-2xl glass-dark-card overflow-hidden">
            {/* Persistent 2D / snapshot layer underneath prevents any flash while WebGL mounts */}
            <div className="absolute inset-0 pointer-events-none">
              {snapshotUrl ? (
                <div className="w-full h-full flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={snapshotUrl} alt="" className="w-full h-full object-contain" />
                </div>
              ) : (
                Fallback2D
              )}
            </div>
            {shouldMount3D && (
              <div className="relative z-10 w-full h-full min-h-[420px] sm:min-h-[500px]">
                <LazyDtfScene
                  ref={sceneRef}
                  garment={garment}
                  colorHex={color.hex}
                  side={side}
                  artworkUrl={artworkUrl}
                  textOverlay={textOverlay}
                  sizePct={sizePct}
                  posX={posX}
                  posY={posY}
                  showGuide={showGuide}
                  isInView={isInView}
                  onSnapshot={(url) => setSnapshotUrl(url)}
                />
              </div>
            )}
            <span className="pointer-events-none z-20 absolute bottom-3 left-4 font-mono text-[10px] tracking-[0.14em] text-[var(--ink-muted)] uppercase">
              Drag to orbit 3D · Scroll page freely
            </span>
          </div>

          {/* Controls */}
          <div
            data-lenis-prevent
            className="lg:col-span-5 rounded-2xl glass-dark-card p-6 space-y-5 max-h-[600px] overflow-y-auto"
          >
            {/* Garment */}
            <div>
              <span className="block font-mono text-dtf-label text-[var(--ink-muted)] uppercase mb-2">Garment</span>
              <div className="grid grid-cols-3 gap-2">
                {(['tee', 'hoodie', 'cap'] as DtfGarment[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setGarment(g);
                      if (g === 'cap') setSide('front');
                    }}
                    className={`h-9 rounded-xl font-manrope text-xs font-semibold capitalize border transition-colors ${
                      garment === g
                        ? 'bg-[var(--ink-primary)] text-[var(--page-bg)] border-[var(--ink-primary)]'
                        : 'bg-[var(--surface-bg)] text-[var(--ink-primary)] border-[var(--hair)] hover:border-[var(--brand-accent)]'
                    }`}
                  >
                    {g === 'tee' ? 'Tee' : g === 'hoodie' ? 'Hoodie' : 'Cap'}
                  </button>
                ))}
              </div>
            </div>

            {/* Colour Swatches */}
            <div>
              <div className="flex justify-between font-mono text-dtf-label text-[var(--ink-muted)] uppercase mb-2">
                <span>Colour</span>
                <span className="text-[var(--ink-primary)] font-semibold">{color.name}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SWATCHES.map((sw) => (
                  <button
                    key={sw.name}
                    type="button"
                    aria-label={sw.name}
                    onClick={() => setColor(sw)}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      color.name === sw.name ? 'border-[var(--brand-accent)] scale-110' : 'border-[var(--hair)]'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Print Side (Caps: Front panel only) */}
            <div>
              <span className="block font-mono text-dtf-label text-[var(--ink-muted)] uppercase mb-2">Print side</span>
              <div className={`grid gap-2 ${garment === 'cap' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {(['front', 'back'] as DtfPrintSide[])
                  .filter((s) => !(garment === 'cap' && s === 'back'))
                  .map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSide(s);
                        flashGuide();
                      }}
                      className={`h-9 rounded-xl font-manrope text-xs font-semibold capitalize border transition-colors ${
                        side === s
                          ? 'bg-[var(--brand-accent)] text-white border-[var(--brand-accent)]'
                          : 'bg-[var(--surface-bg)] text-[var(--ink-primary)] border-[var(--hair)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
              </div>
            </div>

            {/* Artwork Upload / Text */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-dtf-label text-[var(--ink-muted)] uppercase mb-1.5">
                  Upload artwork
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml"
                  onChange={handleFileChange}
                  className="block w-full text-xs text-[var(--ink-muted)] file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[var(--hair)] file:bg-[var(--surface-bg)] file:text-[var(--ink-primary)] file:font-semibold file:cursor-pointer"
                />
              </div>
              <div>
                <label className="block font-mono text-dtf-label text-[var(--ink-muted)] uppercase mb-1.5">
                  Or quick text
                </label>
                <input
                  type="text"
                  value={textOverlay}
                  onChange={(e) => {
                    setArtworkUrl(null);
                    setTextOverlay(e.target.value);
                    flashGuide();
                  }}
                  placeholder="PRINTREVE"
                  className="w-full h-8 px-2.5 rounded-lg border border-[var(--hair)] bg-[var(--surface-bg)] text-[var(--ink-primary)] text-xs font-mono focus:outline-none focus:border-[var(--brand-accent)]"
                />
              </div>
            </div>

            {/* Sliders clamped strictly inside PRINT_AREAS (20-100%, default 60%) */}
            <div className="space-y-3 pt-1">
              <div>
                <div className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)] uppercase mb-1">
                  <span>Print size</span>
                  <span>{sizePct}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={2}
                  value={sizePct}
                  onChange={(e) => {
                    setSizePct(parseInt(e.target.value, 10));
                    flashGuide();
                  }}
                  className="w-full accent-[var(--brand-accent)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)] uppercase mb-1">
                    <span>Horizontal</span>
                    <span>{Math.round(posX * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={posX}
                    onChange={(e) => {
                      setPosX(parseFloat(e.target.value));
                      flashGuide();
                    }}
                    className="w-full accent-[var(--brand-accent)]"
                  />
                </div>
                <div>
                  <div className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)] uppercase mb-1">
                    <span>Vertical</span>
                    <span>{Math.round(posY * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={posY}
                    onChange={(e) => {
                      setPosY(parseFloat(e.target.value));
                      flashGuide();
                    }}
                    className="w-full accent-[var(--brand-accent)]"
                  />
                </div>
              </div>
            </div>

            {/* Sizes & Quantity */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-8">
                <span className="block font-mono text-dtf-label text-[var(--ink-muted)] uppercase mb-1.5">Sizes</span>
                <div className="flex gap-1.5">
                  {SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleSize(sz)}
                      className={`flex-1 h-8 rounded-lg font-mono text-xs border transition-colors ${
                        selectedSizes.includes(sz)
                          ? 'bg-[var(--ink-primary)] text-[var(--page-bg)] border-[var(--ink-primary)] font-semibold'
                          : 'bg-[var(--surface-bg)] text-[var(--ink-muted)] border-[var(--hair)]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-4">
                <label className="block font-mono text-dtf-label text-[var(--ink-muted)] uppercase mb-1.5">Qty</label>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full h-8 px-2.5 rounded-lg border border-[var(--hair)] bg-[var(--surface-bg)] text-[var(--ink-primary)] text-xs font-mono focus:outline-none focus:border-[var(--brand-accent)]"
                />
              </div>
            </div>

            {/* Actions: Studio Order First, Download & Optional WhatsApp */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <Link
                href={`/studio?type=${garment === 'tee' ? 't-shirts' : garment === 'cap' ? 'caps' : 'hoodies'}&color=${encodeURIComponent(color.name)}&side=${effectiveSide.toLowerCase()}&size=${sizePct}&x=${posX}&y=${posY}&text=${encodeURIComponent(artworkUrl ? '' : textOverlay)}${artworkUrl ? '&hasArt=1' : ''}`}
                className="magnetic-cta h-11 rounded-full bg-[var(--brand-accent)] text-[var(--accent-fg)] hover:bg-[var(--brand-hover)] font-manrope text-xs font-bold flex items-center justify-center transition-colors"
              >
                Customise &amp; Order
              </Link>
              <button
                type="button"
                onClick={handleDownload}
                className="h-11 rounded-full border border-[var(--hair)] bg-[var(--surface-bg)] text-[var(--ink-primary)] hover:border-[var(--brand-accent)] font-manrope text-xs font-semibold transition-colors"
              >
                Download preview
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--ink-muted)]">
              <span>{studio.hint}</span>
              <a
                href={buildWhatsAppUrl(waMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 text-[var(--brand-accent)] hover:underline"
              >
                WhatsApp &rarr;
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
