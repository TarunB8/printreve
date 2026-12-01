'use client';

import React, { useEffect } from 'react';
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

export default function DtfLandingClient() {
  const reducedMotion = useReducedMotion();
  const rootRef = useReveals<HTMLDivElement>();

  useEffect(() => {
    return startScroll(reducedMotion);
  }, [reducedMotion]);

  return (
    <div
      ref={rootRef}
      className="w-full bg-[var(--page-bg)] text-[var(--ink-primary)] selection:bg-[var(--brand-accent)] selection:text-[var(--accent-fg)] transition-colors"
    >
      <CinematicMotion />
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
