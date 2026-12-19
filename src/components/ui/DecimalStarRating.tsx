'use client';

import React, { useId } from 'react';

interface DecimalStarRatingProps {
  rating: number;
  size?: 'sm' | 'md';
  showNumeric?: boolean;
}

const STAR_PATH =
  'M12 2.25l2.95 6.08 6.7.92-4.88 4.68 1.2 6.66L12 17.36l-5.97 3.23 1.2-6.66-4.88-4.68 6.7-.92L12 2.25z';

export default function DecimalStarRating({
  rating,
  size = 'sm',
  showNumeric = true,
}: DecimalStarRatingProps) {
  const uid = useId();
  const clamped = Math.min(5, Math.max(0, Number(rating) || 0));
  const px = size === 'md' ? 18 : 14;

  return (
    <div
      className="inline-flex items-center gap-1.5"
      aria-label={`Rated ${clamped.toFixed(1)} out of 5 stars`}
    >
      <div className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((idx) => {
          const fillRatio = Math.min(1, Math.max(0, clamped - idx));
          const pct = Math.round(fillRatio * 100);
          const clipId = `${uid}-star-${idx}`;

          return (
            <svg
              key={idx}
              width={px}
              height={px}
              viewBox="0 0 24 24"
              className="shrink-0"
            >
              {/* Empty background star */}
              <path d={STAR_PATH} fill="#E5E7EB" />
              {/* Partial or full foreground star */}
              {pct > 0 && (
                <>
                  <defs>
                    <clipPath id={clipId}>
                      <rect x="0" y="0" width={`${(24 * pct) / 100}`} height="24" />
                    </clipPath>
                  </defs>
                  <path d={STAR_PATH} fill="#D97745" clipPath={`url(#${clipId})`} />
                </>
              )}
            </svg>
          );
        })}
      </div>
      {showNumeric && (
        <span className="font-mono text-xs font-bold text-[#171717]">
          {clamped.toFixed(1)}/5
        </span>
      )}
    </div>
  );
}
