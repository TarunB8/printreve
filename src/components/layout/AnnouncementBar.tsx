'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface PublicAnnouncement {
  id: string;
  message: string;
  link_url: string | null;
  announcement_type?: string;
}

const DEFAULT_ANNOUNCEMENTS: PublicAnnouncement[] = [
  {
    id: 'default-1',
    message: 'Custom T-Shirts & Hoodies for Teams, Events & Brands.',
    link_url: '/shop',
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
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const [manualAnnounce, setManualAnnounce] = useState<boolean>(false);

  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const advanceTo = (nextIdx: number, isManual: boolean) => {
    setManualAnnounce(isManual);
    if (reducedMotion) {
      setActiveIndex(nextIdx);
      return;
    }
    setIsTransitioning(true);
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    transitionTimerRef.current = setTimeout(() => {
      setActiveIndex(nextIdx);
      setIsTransitioning(false);
    }, 150);
  };

  useEffect(() => {
    if (rotationPaused) return;
    const interval = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % announcements.length;
        setManualAnnounce(false);
        if (!reducedMotion) {
          setIsTransitioning(true);
          if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
          transitionTimerRef.current = setTimeout(() => {
            setIsTransitioning(false);
          }, 150);
        }
        return next;
      });
    }, rotationSeconds * 1000);

    return () => {
      clearInterval(interval);
    };
  }, [rotationPaused, announcements.length, rotationSeconds, reducedMotion]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    };
  }, []);

  const current = announcements[activeIndex % announcements.length] || DEFAULT_ANNOUNCEMENTS[0];

  const handlePrev = () => {
    const prev = (activeIndex - 1 + announcements.length) % announcements.length;
    advanceTo(prev, true);
  };

  const handleNext = () => {
    const next = (activeIndex + 1) % announcements.length;
    advanceTo(next, true);
  };

  const isExternalLink = Boolean(current.link_url && /^https?:\/\//i.test(current.link_url));

  const messageNode = (
    <span
      aria-live={manualAnnounce ? 'polite' : 'off'}
      className={`inline-block font-medium truncate max-w-full transition-all duration-150 ${
        isTransitioning && !reducedMotion ? 'opacity-0 translate-y-1' : 'opacity-100 translate-y-0'
      }`}
    >
      {current.message}
    </span>
  );

  return (
    <div
      role="region"
      aria-label="Store announcements"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsFocused(false);
        }
      }}
      className="bg-[#171717] text-[#F7F5F0] text-[11px] sm:text-xs min-h-[36px] px-3 sm:px-4 border-b border-white/10 flex items-center"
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

        <div className="flex-1 min-w-0 text-center px-1">
          {current.link_url ? (
            isExternalLink ? (
              <a
                href={current.link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 hover:text-[#E88758] transition-colors max-w-full"
              >
                {messageNode}
                <span className="text-[#E88758] font-semibold shrink-0 hidden sm:inline">&rarr;</span>
              </a>
            ) : (
              <Link
                href={current.link_url}
                className="inline-flex items-center justify-center gap-1.5 hover:text-[#E88758] transition-colors max-w-full"
              >
                {messageNode}
                <span className="text-[#E88758] font-semibold shrink-0 hidden sm:inline">&rarr;</span>
              </Link>
            )
          ) : (
            messageNode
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
