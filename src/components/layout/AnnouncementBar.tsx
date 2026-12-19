'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play, Tag } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface PublicAnnouncement {
  id: string;
  message: string;
  link_url: string | null;
  cta_label?: string | null;
  discount_percent?: number | null;
  announcement_type?: string;
}

const DEFAULT_ANNOUNCEMENTS: PublicAnnouncement[] = [
  {
    id: 'default-1',
    message: 'Custom T-Shirts & Hoodies for Teams, Events & Brands.',
    link_url: '/shop',
    cta_label: 'Explore',
    announcement_type: 'General',
  },
];

export default function AnnouncementBar() {
  const reducedMotion = useReducedMotion();
  const [announcements, setAnnouncements] = useState<PublicAnnouncement[]>(DEFAULT_ANNOUNCEMENTS);
  const [rotationSeconds, setRotationSeconds] = useState<number>(5);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPausedManual, setIsPausedManual] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [isTabHidden, setIsTabHidden] = useState<boolean>(false);
  const [slidePhase, setSlidePhase] = useState<'idle' | 'exit' | 'enter'>('idle');
  const [manualAnnounce, setManualAnnounce] = useState<boolean>(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearSlideTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetch('/api/announcements', { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data?.success && Array.isArray(data.announcements) && data.announcements.length > 0) {
          setAnnouncements(data.announcements);
          setActiveIndex(0);
        }
        if (typeof data?.rotationSeconds === 'number' && data.rotationSeconds >= 3) {
          setRotationSeconds(data.rotationSeconds);
        }
      })
      .catch(() => {
        // Fallback already rendered cleanly
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const onVisChange = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  const canRotate = announcements.length > 1;
  const rotationPaused = !canRotate || isPausedManual || isHovered || isFocused || isTabHidden;

  const transitionToIndex = (nextIdx: number, isManual: boolean) => {
    setManualAnnounce(isManual);
    if (reducedMotion) {
      setActiveIndex(nextIdx);
      return;
    }
    clearSlideTimers();
    setSlidePhase('exit');
    const t1 = setTimeout(() => {
      setActiveIndex(nextIdx);
      setSlidePhase('enter');
      const t2 = setTimeout(() => {
        setSlidePhase('idle');
      }, 30);
      timersRef.current.push(t2);
    }, 220);
    timersRef.current.push(t1);
  };

  useEffect(() => {
    if (rotationPaused) return;
    const interval = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % announcements.length;
        if (!reducedMotion) {
          clearSlideTimers();
          setSlidePhase('exit');
          const t1 = setTimeout(() => {
            setSlidePhase('enter');
            const t2 = setTimeout(() => {
              setSlidePhase('idle');
            }, 30);
            timersRef.current.push(t2);
          }, 220);
          timersRef.current.push(t1);
        }
        setManualAnnounce(false);
        return next;
      });
    }, rotationSeconds * 1000);

    return () => {
      clearInterval(interval);
    };
  }, [rotationPaused, announcements.length, rotationSeconds, reducedMotion]);

  useEffect(() => {
    return () => clearSlideTimers();
  }, []);

  const current = announcements[activeIndex % announcements.length] || DEFAULT_ANNOUNCEMENTS[0];

  const handlePrev = () => {
    const prev = (activeIndex - 1 + announcements.length) % announcements.length;
    transitionToIndex(prev, true);
  };

  const handleNext = () => {
    const next = (activeIndex + 1) % announcements.length;
    transitionToIndex(next, true);
  };

  const isExternalLink = Boolean(current.link_url && /^https?:\/\//i.test(current.link_url));
  const isPromo =
    current.announcement_type === 'Promotion' ||
    (typeof current.discount_percent === 'number' && current.discount_percent > 0);

  const slideClass = reducedMotion
    ? ''
    : slidePhase === 'exit'
    ? '-translate-x-8 opacity-0 transition-all duration-200 ease-in'
    : slidePhase === 'enter'
    ? 'translate-x-8 opacity-0'
    : 'translate-x-0 opacity-100 transition-all duration-300 ease-out';

  const contentNode = (
    <span
      aria-live={manualAnnounce ? 'polite' : 'off'}
      className={`inline-flex items-center justify-center gap-2 max-w-full ${slideClass}`}
    >
      {isPromo && (
        <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#D97745] text-white text-[10px] font-bold uppercase tracking-wider shrink-0">
          <Tag className="w-2.5 h-2.5" />
          <span>{current.discount_percent ? `${current.discount_percent}% OFF` : 'OFFER'}</span>
        </span>
      )}
      <span className="font-medium truncate">{current.message}</span>
      {current.link_url && (
        <span className="text-[#E88758] font-bold uppercase tracking-wider text-[10px] sm:text-[11px] shrink-0">
          {current.cta_label || 'Shop Now'} &rarr;
        </span>
      )}
    </span>
  );

  return (
    <div
      role="region"
      aria-label="Promotional announcements"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsFocused(false);
        }
      }}
      className="bg-[#171717] text-[#F7F5F0] text-[11px] sm:text-xs min-h-[38px] px-3 sm:px-4 border-b border-white/10 flex items-center overflow-hidden"
    >
      <div className="max-w-[1260px] w-full mx-auto flex items-center justify-between gap-2 py-1.5">
        {canRotate ? (
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous announcement"
            className="p-1 rounded hover:bg-white/10 text-[#F7F5F0]/80 hover:text-white shrink-0 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span className="w-5 shrink-0" />
        )}

        <div className="flex-1 min-w-0 text-center overflow-hidden px-1">
          {current.link_url ? (
            isExternalLink ? (
              <a
                href={current.link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center max-w-full hover:text-white transition-colors"
              >
                {contentNode}
              </a>
            ) : (
              <Link
                href={current.link_url}
                className="inline-flex items-center justify-center max-w-full hover:text-white transition-colors"
              >
                {contentNode}
              </Link>
            )
          ) : (
            contentNode
          )}
        </div>

        {canRotate ? (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsPausedManual((p) => !p)}
              aria-label={isPausedManual ? 'Resume announcements' : 'Pause announcements'}
              className="p-1 rounded hover:bg-white/10 text-[#F7F5F0]/80 hover:text-white cursor-pointer transition-colors"
            >
              {isPausedManual ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next announcement"
              className="p-1 rounded hover:bg-white/10 text-[#F7F5F0]/80 hover:text-white cursor-pointer transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <span className="w-5 shrink-0" />
        )}
      </div>
    </div>
  );
}
