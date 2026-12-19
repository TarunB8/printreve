'use client';

import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import DecimalStarRating from '@/components/ui/DecimalStarRating';
import type { TestimonialRecord } from '@/app/api/testimonials/route';

export default function TestimonialsSection() {
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [aggregateRating, setAggregateRating] = useState<number | null>(null);
  const [mobileIndex, setMobileIndex] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetch('/api/testimonials', { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data?.success) return;
        if (Array.isArray(data.testimonials)) {
          setTestimonials(data.testimonials);
        }
        if (typeof data.aggregateRating === 'number') {
          setAggregateRating(data.aggregateRating);
        }
      })
      .catch(() => {
        // Non-blocking
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  if (testimonials.length === 0) {
    return null;
  }

  const hasColorfluAttribution = testimonials.some(
    (t) => t.source_business && t.source_business.toLowerCase() === 'colorflu'
  );

  return (
    <section className="max-w-[1260px] mx-auto px-4 sm:px-6 pb-12">
      <div className="space-y-6">
        {/* Header & Aggregate Rating */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D97745]">
              Customer Feedback
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] mt-1">
              What Our Customers Say
            </h2>
            <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
              Quality you can trust. Experiences that matter.
              {hasColorfluAttribution && (
                <span className="ml-1">
                  Feedback from customers of our associated printing business, Colorflu.
                </span>
              )}
            </p>
          </div>

          {aggregateRating !== null && (
            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl px-4 py-3 flex items-center gap-3 self-start sm:self-auto">
              <DecimalStarRating rating={aggregateRating} size="md" showNumeric />
              <span className="text-[11px] text-[#6B7280] border-l border-[#E5E7EB] pl-3">
                {testimonials.length} approved {testimonials.length === 1 ? 'review' : 'reviews'}
              </span>
            </div>
          )}
        </div>

        {/* Desktop & Tablet Grid (3 cols desktop, 2 cols tablet) */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {testimonials.map((item) => (
            <article
              key={item.id}
              className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <DecimalStarRating rating={Number(item.rating)} size="sm" showNumeric />
                  <Quote className="w-4 h-4 text-[#D97745]/40 shrink-0" />
                </div>
                <h3 className="text-sm font-bold text-[#171717]">{item.review_title}</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">{item.review_text}</p>
              </div>

              {(item.customer_name || item.customer_type || item.review_date) && (
                <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-[11px] text-[#6B7280]">
                  <div className="min-w-0">
                    {item.customer_name && (
                      <p className="font-semibold text-[#171717] truncate">{item.customer_name}</p>
                    )}
                    {item.customer_type && <p className="truncate">{item.customer_type}</p>}
                  </div>
                  {item.review_date && <span className="shrink-0">{item.review_date}</span>}
                </div>
              )}
            </article>
          ))}
        </div>

        {/* Mobile Manual View (1 card at a time, manual prev/next) */}
        <div className="md:hidden space-y-3">
          {(() => {
            const item = testimonials[mobileIndex % testimonials.length];
            return (
              <article className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <DecimalStarRating rating={Number(item.rating)} size="sm" showNumeric />
                  <Quote className="w-4 h-4 text-[#D97745]/40 shrink-0" />
                </div>
                <h3 className="text-sm font-bold text-[#171717]">{item.review_title}</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">{item.review_text}</p>
                {(item.customer_name || item.customer_type || item.review_date) && (
                  <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between text-[11px] text-[#6B7280]">
                    <div>
                      {item.customer_name && (
                        <p className="font-semibold text-[#171717]">{item.customer_name}</p>
                      )}
                      {item.customer_type && <p>{item.customer_type}</p>}
                    </div>
                    {item.review_date && <span>{item.review_date}</span>}
                  </div>
                )}
              </article>
            );
          })()}

          {testimonials.length > 1 && (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setMobileIndex((i) => (i - 1 + testimonials.length) % testimonials.length)
                }
                className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] text-xs font-semibold text-[#171717] inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <span className="text-xs font-mono text-[#6B7280]">
                {(mobileIndex % testimonials.length) + 1} / {testimonials.length}
              </span>
              <button
                type="button"
                onClick={() => setMobileIndex((i) => (i + 1) % testimonials.length)}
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
