'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { brand as dtfBrand } from '@/content/dtfLanding';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export default function Footer() {
  const pathname = usePathname();
  if (pathname === '/inkweave' || pathname === '/dtf') {
    return null;
  }

  return (
    <footer
      id="about"
      className="relative z-20 w-full border-t border-[var(--hair)] pt-14 pb-10 text-[var(--ink-primary)]"
      style={{ backgroundColor: 'color-mix(in srgb, var(--surface-bg) 95%, transparent)' }}
    >
      <div className="max-w-[1240px] mx-auto px-6 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Brand & Short Description */}
        <div className="md:col-span-5 space-y-4">
          <Link href="/" className="inline-flex items-center group" aria-label="PrintReve Home">
            <div className="bg-black px-3.5 py-2 rounded-xl shadow-xs group-hover:opacity-90 transition-opacity">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/printreve%20logo.png"
                alt="PRINTREVE — Your Design Our Print"
                className="h-9 w-auto object-contain"
              />
            </div>
          </Link>

          <p className="footer-copy text-[14px] text-[rgba(23,23,23,0.68)] leading-relaxed max-w-[360px]">
            Custom clothing and printing made simple. Choose your T-shirts, hoodies or caps, add your design and order for yourself or your team.
          </p>
        </div>

        {/* Shop Links */}
        <div className="md:col-span-2">
          <h4 className="footer-heading text-[12px] font-bold text-[#171717] uppercase tracking-wider mb-4">
            Shop
          </h4>
          <ul className="footer-copy space-y-2.5 text-[14px] text-[rgba(23,23,23,0.72)]">
            <li><Link href="/shop" className="footer-link-draw hover:text-[#D97745] transition-colors">All Clothing</Link></li>
            <li><Link href="/shop/t-shirts" className="footer-link-draw hover:text-[#D97745] transition-colors">T-Shirts</Link></li>
            <li><Link href="/shop/hoodies" className="footer-link-draw hover:text-[#D97745] transition-colors">Hoodies</Link></li>
            <li><Link href="/shop/caps" className="footer-link-draw hover:text-[#D97745] transition-colors">Caps</Link></li>
          </ul>
        </div>

        {/* Customer Support */}
        <div className="md:col-span-2">
          <h4 className="footer-heading text-[12px] font-bold text-[#171717] uppercase tracking-wider mb-4">
            Support
          </h4>
          <ul className="footer-copy space-y-2.5 text-[14px] text-[rgba(23,23,23,0.72)]">
            <li><Link href="/studio" className="footer-link-draw hover:text-[#D97745] transition-colors">Customise</Link></li>
            <li><Link href="/bulk-orders" className="footer-link-draw hover:text-[#D97745] transition-colors">Bulk Orders</Link></li>
            <li><Link href="/account" className="footer-link-draw hover:text-[#D97745] transition-colors">My Account</Link></li>
            <li><Link href="/cart" className="footer-link-draw hover:text-[#D97745] transition-colors">Cart</Link></li>
          </ul>
        </div>

        {/* Contact Details */}
        <div className="md:col-span-3">
          <h4 className="footer-heading text-[12px] font-bold text-[#171717] uppercase tracking-wider mb-4">
            Contact Us
          </h4>
          <ul className="footer-copy space-y-2 text-[14px] text-[rgba(23,23,23,0.72)]">
            <li><strong className="footer-emphasis text-[#171717]">Email:</strong> hello@printreve.in</li>
            <li><strong className="footer-emphasis text-[#171717]">Phone:</strong> +91 98765 43210</li>
            <li><strong className="footer-emphasis text-[#171717]">WhatsApp:</strong> +91 98765 43210</li>
            <li className="footer-address pt-1 text-[13px] text-[rgba(23,23,23,0.55)]">
              Indiranagar 100ft Road, Bengaluru 560038
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="footer-bottom max-w-[1240px] mx-auto px-6 mt-12 pt-6 border-t border-[rgba(23,23,23,0.08)] flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[rgba(23,23,23,0.55)]">
        <div>
          &copy; 2026 PrintReve. All rights reserved. Prices in INR (₹).
        </div>
        <div className="flex items-center gap-5">
          <Link href="/login" className="footer-login hover:text-[#171717] transition-colors">
            Customer Login
          </Link>
          <Link href="/admin/login" className="hover:text-[#D97745] transition-colors">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
