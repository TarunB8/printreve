'use client';

import React, { useState } from 'react';
import { brand, contact, getChapterLabel } from '@/content/dtfLanding';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export function DtfContact() {
  const [name, setName] = useState('');
  const [product, setProduct] = useState('T-shirt');
  const [quantity, setQuantity] = useState('25');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = [
      'Hi Printreve! I’d like a DTF printing quote:',
      name.trim() ? `• Name: ${name.trim()}` : null,
      `• Product: ${product}`,
      `• Quantity: ${quantity || '1'}`,
      notes.trim() ? `• Notes: ${notes.trim()}` : null,
    ].filter(Boolean);

    const url = buildWhatsAppUrl(lines.join('\n'));
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="relative z-20 py-20 md:py-28 px-4 sm:px-6 md:px-[6vw] border-t border-[var(--hair)]"
      style={{ backgroundColor: 'color-mix(in srgb, var(--page-bg) 94%, transparent)' }}
    >
      <div className="max-w-[1160px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left */}
        <div className="lg:col-span-6 space-y-6">
          <div className="heading-scanline pb-1 flex items-center gap-3">
            <p data-eyebrow-reveal className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">
              {contact.eyebrow}
            </p>
            <span aria-hidden="true" className="font-mono text-[11px] tracking-[0.18em] text-[var(--ink-muted)]/70">
              {getChapterLabel('contact')}
            </span>
          </div>
          <h2 id="contact-title" data-word-heading className="font-michroma text-dtf-display text-[var(--ink-primary)]">
            {contact.heading}
          </h2>
          <p data-reveal className="font-manrope text-base leading-relaxed text-[var(--ink-muted)] max-w-md">
            {contact.body}
          </p>

          <div data-reveal className="pt-2 space-y-4">
            <div className="font-mono text-xl md:text-2xl text-[var(--ink-primary)] font-semibold tracking-wider">
              {brand.phoneDisplay}
            </div>
            <a
              href={buildWhatsAppUrl(brand.greeting)}
              target="_blank"
              rel="noopener noreferrer"
              className="magnetic-cta inline-flex h-12 px-7 rounded-full bg-[var(--ink-primary)] text-[var(--page-bg)] hover:bg-[var(--brand-accent)] hover:text-white font-manrope text-sm font-semibold items-center justify-center transition-colors"
            >
              Chat on WhatsApp
            </a>
          </div>
        </div>

        {/* Right Form */}
        <form
          onSubmit={handleSubmit}
          data-reveal
          className="lg:col-span-6 rounded-2xl glass-dark-card p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dtf-contact-name" className="block font-mono text-dtf-label text-[var(--ink-muted)] uppercase mb-2">
                Your name
              </label>
              <input
                id="dtf-contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav / Studio Name"
                className="w-full h-11 px-3.5 rounded-xl border border-[var(--hair)] bg-[var(--surface-bg)] text-[var(--ink-primary)] text-sm font-manrope focus:outline-none focus:border-[var(--brand-accent)]"
              />
            </div>

            <div>
              <label htmlFor="dtf-contact-product" className="block font-mono text-dtf-label text-[var(--ink-muted)] uppercase mb-2">
                Product
              </label>
              <select
                id="dtf-contact-product"
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[var(--hair)] bg-[var(--surface-bg)] text-[var(--ink-primary)] text-sm font-manrope focus:outline-none focus:border-[var(--brand-accent)]"
              >
                <option value="T-shirt">T-shirt</option>
                <option value="Hoodie">Hoodie</option>
                <option value="Cap">Cap</option>
                <option value="Something else">Something else</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="dtf-contact-qty" className="block font-mono text-dtf-label text-[var(--ink-muted)] uppercase mb-2">
              Quantity
            </label>
            <input
              id="dtf-contact-qty"
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[var(--hair)] bg-[var(--surface-bg)] text-[var(--ink-primary)] text-sm font-mono focus:outline-none focus:border-[var(--brand-accent)]"
            />
          </div>

          <div>
            <label htmlFor="dtf-contact-notes" className="block font-mono text-dtf-label text-[var(--ink-muted)] uppercase mb-2">
              Notes (colours, placement, deadline)
            </label>
            <textarea
              id="dtf-contact-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Black oversized tees, front chest + back print..."
              className="w-full p-3.5 rounded-xl border border-[var(--hair)] bg-[var(--surface-bg)] text-[var(--ink-primary)] text-sm font-manrope focus:outline-none focus:border-[var(--brand-accent)] resize-none"
            />
          </div>

          <button
            type="submit"
            className="magnetic-cta w-full h-12 rounded-full bg-[var(--brand-accent)] text-[var(--accent-fg)] hover:bg-[var(--brand-hover)] font-manrope text-sm font-bold transition-colors"
          >
            Send enquiry on WhatsApp
          </button>
        </form>
      </div>
    </section>
  );
}
