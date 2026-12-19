'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <footer
      id="about"
      className="w-full bg-[#FFFFFF] border-t border-[#E5E7EB] pt-14 pb-10 text-[#171717]"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Brand & Short Description */}
        <div className="md:col-span-5 space-y-4">
          <Link href="/" className="inline-flex items-center group" aria-label="PrintReve Home">
            <div className="bg-[#171717] px-3.5 py-2 rounded-xl group-hover:opacity-90 transition-opacity">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/printreve-logo.png"
                alt="PRINTREVE — Custom T-Shirts & Hoodies"
                className="h-8 w-auto object-contain"
              />
            </div>
          </Link>

          <p className="text-sm text-[#6B7280] leading-relaxed max-w-[360px]">
            Custom printed T-shirts and hoodies for individuals, brands, college events, and corporate teams. Transparent quantity pricing and digital proof approval before production.
          </p>
        </div>

        {/* Shop Links */}
        <div className="md:col-span-2">
          <h4 className="text-xs font-bold text-[#171717] uppercase tracking-wider mb-4">
            Apparel
          </h4>
          <ul className="space-y-2.5 text-sm text-[#6B7280]">
            <li><Link href="/shop" className="hover:text-[#D97745] transition-colors">All T-Shirts &amp; Hoodies</Link></li>
            <li><Link href="/shop/t-shirts" className="hover:text-[#D97745] transition-colors">T-Shirts</Link></li>
            <li><Link href="/shop/hoodies" className="hover:text-[#D97745] transition-colors">Hoodies</Link></li>
            <li><Link href="/printing-services" className="hover:text-[#D97745] transition-colors">Printing Services</Link></li>
          </ul>
        </div>

        {/* Customer Support */}
        <div className="md:col-span-2">
          <h4 className="text-xs font-bold text-[#171717] uppercase tracking-wider mb-4">
            Customer Desk
          </h4>
          <ul className="space-y-2.5 text-sm text-[#6B7280]">
            <li><Link href="/studio" className="hover:text-[#D97745] transition-colors">3D Custom Studio</Link></li>
            <li><Link href="/bulk-orders" className="hover:text-[#D97745] transition-colors">Bulk Orders</Link></li>
            <li><Link href="/account" className="hover:text-[#D97745] transition-colors">My Account</Link></li>
            <li><Link href="/cart" className="hover:text-[#D97745] transition-colors">Shopping Cart</Link></li>
          </ul>
        </div>

        {/* Contact Details */}
        <div className="md:col-span-3">
          <h4 className="text-xs font-bold text-[#171717] uppercase tracking-wider mb-4">
            Contact Us
          </h4>
          <ul className="space-y-2 text-sm text-[#6B7280]">
            <li><strong className="text-[#171717]">Email:</strong> hello@printreve.in</li>
            <li><strong className="text-[#171717]">Phone:</strong> +91 98765 43210</li>
            <li><strong className="text-[#171717]">WhatsApp:</strong> +91 98765 43210</li>
            <li className="pt-1 text-xs text-[#6B7280]">
              Indiranagar 100ft Road, Bengaluru 560038
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 mt-12 pt-6 border-t border-[#E5E7EB] flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#6B7280]">
        <div>
          &copy; 2026 PrintReve. All rights reserved. Prices in INR (₹).
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
          <Link href="/printing-services" className="hover:text-[#171717] transition-colors">
            Shipping &amp; Care
          </Link>
          <Link href="/bulk-orders" className="hover:text-[#171717] transition-colors">
            Return &amp; Proof Policy
          </Link>
          <Link href="/login" className="hover:text-[#171717] transition-colors">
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
