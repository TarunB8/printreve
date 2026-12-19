'use client';

import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, MapPin, Star } from 'lucide-react';
import type { GoogleReviewsConfig, NormalizedGoogleReview } from '@/app/api/google-reviews/route';

interface GoogleReviewsResponse {
  success: boolean;
  available: boolean;
  disabled?: boolean;
  businessName?: string;
  rating?: number | null;
  userRatingCount?: number | null;
  googleMapsUrl?: string;
  reviews?: NormalizedGoogleReview[];
  config?: GoogleReviewsConfig;
}

function ReviewAvatar({ name, photoUri }: { name: string; photoUri: string | null }) {
  const [imgError, setImgError] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');

  if (photoUri && !imgError) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={photoUri}
        alt={`${name} profile`}
        loading="lazy"
        onError={() => setImgError(true)}
        className="w-10 h-10 rounded-full object-cover border border-[#E5E7EB] shrink-0"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="w-10 h-10 rounded-full bg-[#F7F5F0] border border-[#E5E7EB] text-[#171717] text-xs font-bold flex items-center justify-center shrink-0"
    >
      {initials || 'G'}
    </div>
  );
}

function ReviewCard({ review }: { review: NormalizedGoogleReview }) {
  const [expanded, setExpanded] = useState(false);
  const hasLongText = review.text.length > 180;
  const shownText =
    expanded || !hasLongText ? review.text : `${review.text.slice(0, 180).trimEnd()}...`;

  return (
    <article className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ReviewAvatar name={review.authorName} photoUri={review.authorPhotoUri} />
            <div className="min-w-0">
              {review.authorUri ? (
                <a
                  href={review.authorUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-bold text-[#171717] hover:text-[#D97745] truncate block"
                >
                  {review.authorName}
                </a>
              ) : (
                <p className="text-sm font-bold text-[#171717] truncate">{review.authorName}</p>
              )}
              {review.relativeTime && (
                <p className="text-[11px] text-[#6B7280]">{review.relativeTime}</p>
              )}
            </div>
          </div>

          <span className="px-2 py-0.5 rounded-md bg-[#F7F5F0] border border-[#E5E7EB] text-[10px] font-semibold text-[#6B7280] shrink-0">
            Google
          </span>
        </div>

        <div className="flex items-center gap-1" aria-label={`Rated ${review.rating} out of 5 stars`}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`w-3.5 h-3.5 ${
                i < Math.round(review.rating)
                  ? 'fill-[#D97745] text-[#D97745]'
                  : 'text-[#E5E7EB]'
              }`}
            />
          ))}
        </div>

        {review.text ? (
          <div className="text-xs text-[#171717] leading-relaxed">
            <p>{shownText}</p>
            {hasLongText && (
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                className="mt-1.5 text-[11px] font-semibold text-[#D97745] hover:underline cursor-pointer"
              >
                {expanded ? 'Show Less' : 'Read More'}
              </button>
            )}
          </div>
        ) : (
          <p className="text-xs italic text-[#6B7280]">Rating submitted without written comment.</p>
        )}
      </div>

      <div className="pt-2 border-t border-[#E5E7EB] flex items-center justify-between text-[11px] text-[#6B7280]">
        <span>Source: Google Maps</span>
        {review.authorUri && (
          <a
            href={review.authorUri}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#171717] hover:text-[#D97745] inline-flex items-center gap-1"
          >
            <span>Profile</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </article>
  );
}

export default function GoogleReviewsSection() {
  const [data, setData] = useState<GoogleReviewsResponse | null>(null);
  const [mobileIndex, setMobileIndex] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetch('/api/google-reviews', { signal: controller.signal })
      .then((res) => res.json())
      .then((json: GoogleReviewsResponse) => {
        if (active && json?.success) {
          setData(json);
        }
      })
      .catch(() => {
        // Never block homepage rendering
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  if (!data || data.disabled) {
    return null;
  }

  const heading = data.config?.heading || 'Trusted by Our Customers';
  const supportingText =
    data.config?.supporting_text ||
    'Real experiences from customers of our associated printing business, Colorflu.';
  const businessName = data.businessName || data.config?.business_name || 'Colorflu';
  const mapsUrl =
    data.googleMapsUrl ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(businessName)}&query_place_id=${encodeURIComponent(data.config?.place_id || 'ChIJQ3YOKOjlNToRGJH0Sgf0-KE')}`;

  const reviews = data.reviews || [];

  // Graceful fallback when API key isn't configured yet: show authentic profile link only (no fake ratings or reviews)
  if (!data.available || reviews.length === 0) {
    return (
      <section className="max-w-[1260px] mx-auto px-4 sm:px-6 pb-12">
        <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D97745]">
              Customer Feedback · Google Maps
            </p>
            <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#171717]">
              {heading}
            </h2>
            <p className="text-xs sm:text-sm text-[#6B7280] max-w-xl">
              {supportingText}
            </p>
            <p className="text-xs text-[#6B7280] inline-flex items-center gap-1.5 pt-1">
              <MapPin className="w-3.5 h-3.5 text-[#D97745]" />
              <span>{businessName} · Maruthi Nagar, Vijayawada</span>
            </p>
          </div>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-10 px-5 rounded-xl bg-[#171717] hover:bg-[#2c2c2c] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0"
          >
            <span>View All Google Reviews</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[1260px] mx-auto px-4 sm:px-6 pb-12">
      <div className="space-y-6">
        {/* Header & Google Summary */}
        <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D97745]">
              Verified Google Reviews · {businessName}
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717]">
              {heading}
            </h2>
            <p className="text-xs sm:text-sm text-[#6B7280] max-w-xl">
              {supportingText}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {typeof data.rating === 'number' && (
              <div className="px-4 py-2.5 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] flex items-center gap-3">
                <span className="font-mono text-2xl font-bold text-[#171717]">
                  {data.rating.toFixed(1)}
                </span>
                <div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.round(data.rating || 0)
                            ? 'fill-[#D97745] text-[#D97745]'
                            : 'text-[#E5E7EB]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-[#6B7280] mt-0.5">
                    {typeof data.userRatingCount === 'number'
                      ? `Based on ${data.userRatingCount} Google reviews`
                      : 'Google Business Profile'}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-4 rounded-xl bg-[#171717] hover:bg-[#2c2c2c] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <span>View All Google Reviews</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-4 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] hover:border-[#D97745] text-[#171717] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <span>Write a Google Review</span>
              </a>
            </div>
          </div>
        </div>

        {/* Desktop & Tablet Grid (3 cols desktop, 2 cols tablet) */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((rev, idx) => (
            <ReviewCard key={`${rev.authorName}-${idx}`} review={rev} />
          ))}
        </div>

        {/* Mobile Manual Carousel (1 card at a time, user-controlled) */}
        <div className="md:hidden space-y-3">
          <ReviewCard review={reviews[mobileIndex % reviews.length]} />
          {reviews.length > 1 && (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setMobileIndex((i) => (i - 1 + reviews.length) % reviews.length)}
                aria-label="Previous review"
                className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] text-xs font-semibold text-[#171717] inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <span className="text-xs font-mono text-[#6B7280]">
                {(mobileIndex % reviews.length) + 1} / {reviews.length}
              </span>
              <button
                type="button"
                onClick={() => setMobileIndex((i) => (i + 1) % reviews.length)}
                aria-label="Next review"
                className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] text-xs font-semibold text-[#171717] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
