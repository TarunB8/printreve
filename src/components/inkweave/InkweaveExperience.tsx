'use client';

import React, { useState } from 'react';
import { Layers } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { CartItem } from '@/types';
import {
  FILM_OPTIONS,
  FilmThemeId,
  DtfDesignAsset,
  GangFilmType,
} from './data';
import HeroCurtainReveal from './HeroCurtainReveal';
import VibesHorizontalScroll from './VibesHorizontalScroll';
import VirtualTryOn from './VirtualTryOn';
import PickYourFilm from './PickYourFilm';
import OnTheRailGrid from './OnTheRailGrid';
import FeelThePeel from './FeelThePeel';
import BulkCollection from './BulkCollection';
import PrintsInMotion from './PrintsInMotion';
import GangSheetConfigurator, { PlacedGangItem } from './GangSheetConfigurator';
import InkweaveFooter from './InkweaveFooter';

export default function InkweaveExperience() {
  const { addItem, openCart } = useCart();

  // Active Film Theme State (controls neon glow & Section 4 background)
  const [activeFilmId, setActiveFilmId] = useState<FilmThemeId>('single-color');
  const activeFilm = FILM_OPTIONS.find((f) => f.id === activeFilmId) || FILM_OPTIONS[0];

  // Cross-section communication for Gang Sheet Configurator
  const [designToQueue, setDesignToQueue] = useState<DtfDesignAsset | null>(null);
  const [uploadTriggerCount, setUploadTriggerCount] = useState(0);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleUploadArtClick = () => {
    scrollToSection('gang-sheet-configurator');
    setTimeout(() => {
      setUploadTriggerCount((c) => c + 1);
    }, 450);
  };

  const handleSendToGangSheet = (design: DtfDesignAsset) => {
    setDesignToQueue(design);
    scrollToSection('gang-sheet-configurator');
  };

  // Cart Integration Helpers (Wired directly into PrintReve CartContext)
  const handleAddSingleDesignToCart = (design: DtfDesignAsset) => {
    const cartItem: CartItem = {
      id: `inkweave-transfer-${design.id}-${Date.now()}`,
      type: 'custom_apparel',
      name: `DTF Transfer: ${design.name}`,
      category: 'round-neck-t-shirts',
      image: design.thumbnailUrl,
      price: design.priceInr,
      quantity: 1,
      selectedColor: design.styleTag,
      selectedSize: design.sizeLabel,
      printingInstructions: `INKWEAVE ${design.styleTag} ready-to-press transfer (${design.sizeLabel})`,
      customDetails: {
        garmentType: 'round-neck-t-shirts',
        gsm: 240,
        colorHex: design.accentColor,
        surcharge: 0,
        frontDesign: {
          zone: 'full_front',
          printTechnique: 'dtf',
        },
      },
    };
    addItem(cartItem);
    openCart();
  };

  const handleOrderSamplePack = () => {
    const sampleItem: CartItem = {
      id: `inkweave-sample-pack-${Date.now()}`,
      type: 'standard',
      name: 'INKWEAVE DTF Sample Pack (6 Transfers)',
      category: 'round-neck-t-shirts',
      image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=600&q=80',
      price: 299,
      quantity: 1,
      selectedColor: 'Hot Peel + Cold Peel + UV DTF',
      selectedSize: 'Sample Kit',
      printingInstructions: 'Includes 6 calibrated DTF & UV DTF test prints + heat press guide.',
    };
    addItem(sampleItem);
    openCart();
  };

  const handleAddBulkToCart = (sheets: number, filmType: string, unitPrice: number) => {
    const bulkItem: CartItem = {
      id: `inkweave-bulk-${filmType}-${sheets}-${Date.now()}`,
      type: 'bulk_batch',
      name: `INKWEAVE Bulk DTF Pack (${filmType})`,
      category: 'round-neck-t-shirts',
      image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=80',
      price: unitPrice,
      quantity: sheets,
      selectedColor: filmType,
      selectedSize: '22" × 36" Gang Sheet',
      printingInstructions: `Bulk ${sheets} sheets of 22"×36" ${filmType} DTF transfers.`,
    };
    addItem(bulkItem);
    openCart();
  };

  const handleAddGangSheetToCart = (config: {
    filmType: GangFilmType;
    items: PlacedGangItem[];
    totalPrice: number;
    wastePercent: number;
  }) => {
    const gangItem: CartItem = {
      id: `inkweave-gangsheet-${Date.now()}`,
      type: 'custom_apparel',
      name: `Custom 22"×36" Gang Sheet (${config.filmType})`,
      category: 'round-neck-t-shirts',
      image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=600&q=80',
      price: config.totalPrice,
      quantity: 1,
      selectedColor: config.filmType,
      selectedSize: `22"×36" (${config.items.length} designs)`,
      printingInstructions: `Film: ${config.filmType} | Designs: ${config.items
        .map((i) => `${i.name} (${i.widthIn}"x${i.heightIn}")`)
        .join(', ')} | Waste: ${config.wastePercent}%`,
      customDetails: {
        garmentType: 'round-neck-t-shirts',
        gsm: 240,
        colorHex: activeFilm.accentHex,
        surcharge: 0,
        frontDesign: {
          zone: 'full_front',
          printTechnique: 'dtf',
        },
      },
    };
    addItem(gangItem);
    openCart();
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F5F1E8] selection:bg-[#FF4D00] selection:text-white">
      {/* 1. Hero - Curtain Reveal */}
      <HeroCurtainReveal
        accentHex={activeFilm.accentHex}
        onUploadArtClick={handleUploadArtClick}
        onBuildGangSheetClick={() => scrollToSection('gang-sheet-configurator')}
      />

      {/* 2. Six Vibes. Endless Prints. */}
      <VibesHorizontalScroll onSelectVibe={() => scrollToSection('try-on')} />

      {/* 3. Try The Print - Virtual Try-On */}
      <VirtualTryOn
        accentHex={activeFilm.accentHex}
        onSendToGangSheet={handleSendToGangSheet}
        onQuickAddDesign={handleAddSingleDesignToCart}
      />

      {/* 4. Pick Your Film */}
      <PickYourFilm activeFilmId={activeFilmId} onSelectFilm={setActiveFilmId} />

      {/* 5. Every Design, On The Rail. */}
      <OnTheRailGrid
        accentHex={activeFilm.accentHex}
        onAddDesignToCart={handleAddSingleDesignToCart}
        onUseInGangSheet={handleSendToGangSheet}
      />

      {/* 6. Feel The Peel */}
      <FeelThePeel
        accentHex={activeFilm.accentHex}
        onOrderSamplePack={handleOrderSamplePack}
      />

      {/* 7. The Bulk Collection */}
      <BulkCollection
        accentHex={activeFilm.accentHex}
        onAddBulkToCart={handleAddBulkToCart}
      />

      {/* 8. Prints, In Motion. */}
      <PrintsInMotion />

      {/* 9. Three Films, One Gang Sheet - INTERACTIVE CONFIGURATOR */}
      <GangSheetConfigurator
        accentHex={activeFilm.accentHex}
        externalDesignToAdd={designToQueue}
        onExternalDesignHandled={() => setDesignToQueue(null)}
        uploadTriggerCount={uploadTriggerCount}
        onAddGangSheetToCart={handleAddGangSheetToCart}
      />

      {/* 10. INKWEAVE Footer */}
      <InkweaveFooter
        accentHex={activeFilm.accentHex}
        onUploadArtClick={handleUploadArtClick}
      />

      {/* Sticky Mobile CTA: "Build Your Gang Sheet" */}
      <div className="fixed bottom-4 inset-x-4 z-40 sm:hidden">
        <button
          type="button"
          onClick={() => scrollToSection('gang-sheet-configurator')}
          className="w-full py-3.5 px-5 rounded-full text-white font-black text-xs tracking-wide flex items-center justify-center gap-2 shadow-2xl border border-white/20"
          style={{
            background: `linear-gradient(135deg, ${activeFilm.accentHex} 0%, #FF2E88 100%)`,
            boxShadow: `0 8px 30px ${activeFilm.accentHex}70`,
          }}
        >
          <Layers className="w-4 h-4" />
          Build Your Gang Sheet
        </button>
      </div>
    </div>
  );
}
