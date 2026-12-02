'use client';

import React from 'react';
import Link from 'next/link';
import { orders } from '@/content/dtfLanding';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export function DtfOrders() {
  return (
    <section
      id="orders"
      aria-labelledby="orders-title"
      className="relative bg-[var(--page-bg)] py-20 md:py-28 px-4 sm:px-6 md:px-[6vw] border-t border-[var(--hair)]"
    >
      <div className="max-w-[1160px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <div className="flex items-center gap-3">
              <p data-eyebrow-reveal className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">
                {orders.eyebrow}
              </p>
              <span aria-hidden="true" className="font-mono text-[11px] tracking-[0.18em] text-[var(--ink-muted)]/70">
                07 / 10
              </span>
            </div>
            <h2 id="orders-title" data-word-heading className="mt-4 font-michroma text-dtf-display text-[var(--ink-primary)]">
              {orders.heading}
            </h2>
          </div>
          <p data-reveal className="font-mono text-xs text-[var(--ink-muted)] max-w-sm">
            {orders.note}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {orders.items.map((tier) => {
            const primaryHref = tier.name === 'Bulk' ? '/bulk-orders' : '/studio';
            const secondaryHref = tier.name === 'Bulk' ? buildWhatsAppUrl(`Hi Printreve! I'd like a Bulk quote (${tier.qty}).`) : '/shop';
            const isSecondaryExternal = tier.name === 'Bulk';

            return (
              <div
                key={tier.name}
                data-reveal
                className={`tilt-card relative rounded-2xl p-[1px] ${
                  tier.featured
                    ? 'float-featured bg-gradient-to-br from-[var(--brand-accent)] via-[#ff3d9a] to-[var(--ink-primary)] shadow-[0_14px_30px_-12px_rgba(217,119,69,0.22)]'
                    : 'bg-[var(--hair)]'
                }`}
              >
                <div className="h-full rounded-[15px] glass-dark-card border-0 p-7 flex flex-col justify-between gap-8">
                  <div>
                    <div className="flex items-center justify-between">
                      {/* 1, 2, or 3 concentric rings */}
                      <svg className="ring-group" width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
                        {Array.from({ length: tier.rings }).map((_, rIdx) => (
                          <circle
                            key={rIdx}
                            cx="23"
                            cy="23"
                            r={7 + rIdx * 6}
                            fill="none"
                            stroke={tier.featured ? 'var(--brand-accent)' : 'var(--ink-primary)'}
                            strokeOpacity={1 - rIdx * 0.25}
                            strokeWidth="1.5"
                            className="ring-draw"
                          />
                        ))}
                      </svg>
                      <span className="px-3 py-1 rounded-full bg-[var(--surface-bg)] border border-[var(--hair)] font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">
                        {tier.qty}
                      </span>
                    </div>

                    <h3 className="mt-6 font-michroma text-lg tracking-[0.06em] text-[var(--ink-primary)] uppercase">
                      {tier.name}
                    </h3>

                    <p className="mt-2 font-mono text-sm text-[var(--ink-muted)]">
                      {tier.from === null ? 'Custom pricing · Instant quote' : `From ₹${tier.from.toLocaleString('en-IN')}`}
                    </p>

                    <ul className="mt-6 space-y-2.5 font-manrope text-sm text-[var(--ink-muted)]">
                      {tier.lines.map((line) => (
                        <li key={line} className="flex items-start gap-2.5">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--brand-accent)] shrink-0" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2.5">
                    <Link
                      href={primaryHref}
                      className={`magnetic-cta w-full h-11 rounded-full font-manrope text-xs font-semibold flex items-center justify-center transition-colors ${
                        tier.featured
                          ? 'bg-[var(--brand-accent)] text-[var(--accent-fg)] hover:bg-[var(--brand-hover)]'
                          : 'bg-[var(--ink-primary)] text-[var(--page-bg)] hover:opacity-90'
                      }`}
                    >
                      {tier.cta}
                    </Link>
                    {isSecondaryExternal ? (
                      <a
                        href={secondaryHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-center font-mono text-[11px] text-[var(--ink-muted)] hover:text-[var(--brand-accent)] transition-colors"
                      >
                        Or chat on WhatsApp &rarr;
                      </a>
                    ) : (
                      <Link
                        href={secondaryHref}
                        className="block text-center font-mono text-[11px] text-[var(--ink-muted)] hover:text-[var(--brand-accent)] transition-colors"
                      >
                        Browse Shop Catalog &rarr;
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
