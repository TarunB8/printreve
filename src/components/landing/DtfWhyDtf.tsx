'use client';

import React from 'react';
import { why } from '@/content/dtfLanding';

export function DtfWhyDtf() {
  return (
    <section
      id="why-dtf"
      className="relative bg-[var(--page-bg)] py-20 md:py-28 px-4 sm:px-6 md:px-[6vw] border-t border-[var(--hair)]"
    >
      <div className="max-w-[1160px] mx-auto space-y-14">
        <div className="max-w-[46rem]">
          <div className="flex items-center justify-between gap-4">
            <p data-eyebrow-reveal className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">
              {why.eyebrow}
            </p>
            <span aria-hidden="true" className="font-mono text-[11px] tracking-[0.18em] text-[var(--ink-muted)]/70">
              05 / 10
            </span>
          </div>
          <h2 data-word-heading className="mt-4 font-michroma text-dtf-display text-[var(--ink-primary)]">
            {why.heading}
          </h2>
          <p data-reveal className="mt-5 font-manrope text-[1rem] leading-relaxed text-[var(--ink-muted)]">
            {why.body}
          </p>
        </div>

        {/* Five-term glossary grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {why.terms.map((item) => (
            <div
              key={item.term}
              data-reveal
              className="tilt-card rounded-2xl glass-dark-card p-5 space-y-2"
            >
              <h3 className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">{item.term}</h3>
              <p className="font-manrope text-sm leading-relaxed text-[var(--ink-muted)]">{item.def}</p>
            </div>
          ))}
        </div>

        {/* Comparison table (scroll-safe on 390px) */}
        <div data-reveal className="overflow-x-auto rounded-2xl glass-dark-card">
          <table className="w-full min-w-[620px] text-left border-collapse font-manrope text-sm">
            <thead>
              <tr className="border-b border-[var(--hair)]">
                <th className="py-4 px-5 font-mono text-dtf-label text-[var(--ink-muted)] uppercase">Feature</th>
                {why.columns.map((col, idx) => (
                  <th
                    key={col}
                    className={`py-4 px-5 font-michroma text-xs tracking-[0.08em] uppercase ${
                      idx === 0
                        ? 'text-[var(--brand-accent)] border-t-2 border-t-[var(--brand-accent)] bg-[var(--brand-accent)]/[0.06]'
                        : 'text-[var(--ink-primary)]'
                    }`}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hair)]">
              {why.rows.map((row, rowIdx) => (
                <tr
                  key={row.label}
                  data-stagger-row
                  style={{ '--sd': `${rowIdx * 65}ms` } as React.CSSProperties}
                  className="hover:bg-[var(--brand-secondary)]/40 transition-colors"
                >
                  <td className="py-4 px-5 font-semibold text-[var(--ink-primary)]">{row.label}</td>
                  {row.cells.map((cell, idx) => (
                    <td
                      key={idx}
                      className={`py-4 px-5 ${
                        idx === 0 ? 'text-[var(--ink-primary)] font-bold bg-[var(--brand-accent)]/[0.06]' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
