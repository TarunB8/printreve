'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useReveals } from '@/hooks/useReveals';
import { startScroll } from '@/lib/scroll';
import { DtfHero } from './DtfHero';
import { DtfIntro } from './DtfIntro';
import { DtfProductReel } from './DtfProductReel';
import { DtfProcess } from './DtfProcess';
import { DtfWhyDtf } from './DtfWhyDtf';
import { DtfStudioSection } from './DtfStudioSection';
import { DtfOrders } from './DtfOrders';
import { DtfVoices } from './DtfVoices';
import { DtfFaq } from './DtfFaq';
import { DtfContact } from './DtfContact';
import { DtfWhatsAppButton } from './DtfWhatsAppButton';
import { CinematicMotion } from './CinematicMotion';

const LazyPerfOverlay = dynamic(() => import('./PerfOverlay'), { ssr: false });

export default function DtfLandingClient() {
  const reducedMotion = useReducedMotion();
  const rootRef = useReveals<HTMLDivElement>();
  const [showPerf, setShowPerf] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('perf') === '1') {
      setShowPerf(true);
    }
    return startScroll(reducedMotion);
  }, [reducedMotion]);

  return (
    <div
      ref={rootRef}
      className="w-full overflow-x-clip bg-[var(--page-bg)] text-[var(--ink-primary)] selection:bg-[var(--brand-accent)] selection:text-[var(--accent-fg)] transition-colors"
    >
      <CinematicMotion />
      {showPerf && <LazyPerfOverlay />}
      <DtfHero />
      <DtfIntro />
      <DtfProductReel />
      <DtfProcess />
      <DtfWhyDtf />
      <DtfStudioSection />
      <DtfOrders />
      <DtfVoices />
      <DtfFaq />
      <DtfContact />
      <DtfWhatsAppButton />
    </div>
  );
}
