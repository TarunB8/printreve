'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ShoppingBag, User, Menu, X, Search, ChevronDown } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import AuthModal from '@/components/auth/AuthModal';
import { HOODIE_VARIETIES, TSHIRT_VARIETIES } from '@/lib/catalogScope';

export default function Navbar() {
  const { totalCount, openCart } = useCart();
  const { user, profile, isAuthModalOpen, closeAuthModal } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSubmenu, setMobileSubmenu] = useState<'t-shirts' | 'hoodies' | null>(null);
  const [openDropdown, setOpenDropdown] = useState<'t-shirts' | 'hoodies' | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setMobileMenuOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  const isLinkActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  return (
    <>
      <div className="sticky top-0 z-40 w-full">
        {/* 1. Announcement Bar */}
        <div className="bg-[#171717] text-[#F7F5F0] text-[11px] sm:text-xs py-2 px-4 text-center border-b border-white/10">
          <div className="max-w-[1260px] mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span className="font-medium">
              Custom T-Shirts &amp; Hoodies for Teams, Events &amp; Brands
            </span>
            <span className="hidden sm:inline text-white/35">|</span>
            <span className="text-[#E88758] font-semibold">
              Volume Pricing from 5+ Pieces · Digital Proof Before Printing
            </span>
          </div>
        </div>

        {/* 2. Main Navigation Header */}
        <header className="w-full bg-[#FFFFFF]/95 text-[#171717] border-b border-[#E5E7EB] backdrop-blur-md">
          <div className="max-w-[1260px] mx-auto h-[68px] px-4 sm:px-6 flex items-center justify-between gap-3">
            {/* Left: PrintReve Logo */}
            <Link
              href="/"
              className="flex items-center shrink-0 group"
              aria-label="PrintReve Home"
            >
              <div className="bg-[#171717] px-2.5 sm:px-3 py-1.5 rounded-[10px] group-hover:opacity-90 transition-opacity">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/printreve-logo.png"
                  alt="PRINTREVE — Custom T-Shirts & Hoodies"
                  className="h-6 sm:h-7 w-auto object-contain"
                />
              </div>
            </Link>

            {/* Center: Navigation Links + Category Dropdowns */}
            <nav className="hidden lg:flex items-center gap-4 xl:gap-5 text-[13px] font-medium whitespace-nowrap">
              <Link
                href="/"
                className={`py-1 transition-colors ${
                  isLinkActive('/') ? 'text-[#D97745] font-semibold' : 'text-[#6B7280] hover:text-[#171717]'
                }`}
              >
                Home
              </Link>

              {/* T-Shirts Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setOpenDropdown('t-shirts')}
                onMouseLeave={() => setOpenDropdown(null)}
              >
                <Link
                  href="/shop/t-shirts"
                  className={`inline-flex items-center gap-1 py-2 transition-colors ${
                    pathname?.startsWith('/shop/t-shirts')
                      ? 'text-[#D97745] font-semibold'
                      : 'text-[#6B7280] hover:text-[#171717]'
                  }`}
                >
                  <span>T-Shirts</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </Link>

                {openDropdown === 't-shirts' && (
                  <div className="absolute left-0 top-full pt-1 w-72 z-50">
                    <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl shadow-lg p-2 space-y-0.5">
                      {TSHIRT_VARIETIES.map((v) => (
                        <Link
                          key={v.id}
                          href={v.href}
                          onClick={() => setOpenDropdown(null)}
                          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs text-[#171717] hover:bg-[#F7F5F0] hover:text-[#D97745] transition-colors"
                        >
                          <span className="font-medium">{v.label}</span>
                          {v.gsmHint && <span className="text-[10px] text-[#6B7280] font-mono">{v.gsmHint}</span>}
                        </Link>
                      ))}
                      <div className="pt-1 mt-1 border-t border-[#E5E7EB]">
                        <Link
                          href="/shop/t-shirts"
                          onClick={() => setOpenDropdown(null)}
                          className="block px-3 py-2 rounded-xl text-xs font-bold text-[#D97745] hover:bg-[#F7F5F0]"
                        >
                          Browse All T-Shirts &rarr;
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Hoodies Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setOpenDropdown('hoodies')}
                onMouseLeave={() => setOpenDropdown(null)}
              >
                <Link
                  href="/shop/hoodies"
                  className={`inline-flex items-center gap-1 py-2 transition-colors ${
                    pathname?.startsWith('/shop/hoodies')
                      ? 'text-[#D97745] font-semibold'
                      : 'text-[#6B7280] hover:text-[#171717]'
                  }`}
                >
                  <span>Hoodies</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </Link>

                {openDropdown === 'hoodies' && (
                  <div className="absolute left-0 top-full pt-1 w-72 z-50">
                    <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl shadow-lg p-2 space-y-0.5">
                      {HOODIE_VARIETIES.map((v) => (
                        <Link
                          key={v.id}
                          href={v.href}
                          onClick={() => setOpenDropdown(null)}
                          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs text-[#171717] hover:bg-[#F7F5F0] hover:text-[#D97745] transition-colors"
                        >
                          <span className="font-medium">{v.label}</span>
                          {v.gsmHint && <span className="text-[10px] text-[#6B7280] font-mono">{v.gsmHint}</span>}
                        </Link>
                      ))}
                      <div className="pt-1 mt-1 border-t border-[#E5E7EB]">
                        <Link
                          href="/shop/hoodies"
                          onClick={() => setOpenDropdown(null)}
                          className="block px-3 py-2 rounded-xl text-xs font-bold text-[#D97745] hover:bg-[#F7F5F0]"
                        >
                          Browse All Hoodies &rarr;
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/bulk-orders"
                className={`py-1 transition-colors ${
                  isLinkActive('/bulk-orders') ? 'text-[#D97745] font-semibold' : 'text-[#6B7280] hover:text-[#171717]'
                }`}
              >
                Bulk Orders
              </Link>

              <Link
                href="/studio"
                className={`py-1 transition-colors ${
                  isLinkActive('/studio') ? 'text-[#D97745] font-semibold' : 'text-[#6B7280] hover:text-[#171717]'
                }`}
              >
                Customize
              </Link>

              <Link
                href="/#how-it-works"
                className="py-1 transition-colors text-[#6B7280] hover:text-[#171717]"
              >
                How It Works
              </Link>

              <Link
                href="/#contact"
                className="py-1 transition-colors text-[#6B7280] hover:text-[#171717]"
              >
                Contact Us
              </Link>
            </nav>

            {/* Right: Search, Account & Cart */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative">
                <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search T-shirts, hoodies..."
                  aria-label="Search products"
                  className="w-44 xl:w-56 h-9 pl-8 pr-3 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-xs text-[#171717] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D97745]"
                />
              </form>

              <Link
                href={user ? '/account' : '/login'}
                className={`hidden sm:inline-flex h-9 px-3.5 rounded-xl items-center gap-1.5 text-xs font-semibold border transition-colors ${
                  pathname?.startsWith('/account') || pathname === '/login' || pathname === '/signup'
                    ? 'border-[#D97745] bg-[#F7F5F0] text-[#D97745]'
                    : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#171717] hover:border-[#D97745]'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>{user ? profile?.full_name?.split(' ')[0] || 'Account' : 'Login'}</span>
              </Link>

              <button
                type="button"
                onClick={openCart}
                className="h-9 px-3.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer bg-[#171717] hover:bg-[#2c2c2c] text-white"
                aria-label="Open Cart"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Cart</span>
                {totalCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center bg-[#D97745] text-white">
                    {totalCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden w-9 h-9 rounded-xl border border-[#E5E7EB] text-[#171717] hover:bg-[#F7F5F0] flex items-center justify-center transition-colors cursor-pointer"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="lg:hidden px-4 py-4 border-t border-[#E5E7EB] space-y-3 bg-[#FFFFFF] text-[#171717] max-h-[80vh] overflow-y-auto">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search T-shirts, hoodies..."
                  aria-label="Search products"
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#F7F5F0] border border-[#E5E7EB] text-xs text-[#171717] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D97745]"
                />
              </form>

              <div className="space-y-1 text-sm font-medium">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-[#171717] hover:text-[#D97745]"
                >
                  Home
                </Link>

                {/* Mobile T-Shirts accordion */}
                <div>
                  <button
                    type="button"
                    onClick={() => setMobileSubmenu(mobileSubmenu === 't-shirts' ? null : 't-shirts')}
                    className="w-full flex items-center justify-between py-2 text-[#171717]"
                  >
                    <span>T-Shirts</span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${mobileSubmenu === 't-shirts' ? 'rotate-180' : ''}`} />
                  </button>
                  {mobileSubmenu === 't-shirts' && (
                    <div className="pl-3 pb-2 space-y-1 border-l border-[#E5E7EB]">
                      {TSHIRT_VARIETIES.map((v) => (
                        <Link
                          key={v.id}
                          href={v.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="block py-1.5 text-xs text-[#6B7280] hover:text-[#D97745]"
                        >
                          {v.label}
                        </Link>
                      ))}
                      <Link
                        href="/shop/t-shirts"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block py-1.5 text-xs font-bold text-[#D97745]"
                      >
                        All T-Shirts &rarr;
                      </Link>
                    </div>
                  )}
                </div>

                {/* Mobile Hoodies accordion */}
                <div>
                  <button
                    type="button"
                    onClick={() => setMobileSubmenu(mobileSubmenu === 'hoodies' ? null : 'hoodies')}
                    className="w-full flex items-center justify-between py-2 text-[#171717]"
                  >
                    <span>Hoodies</span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${mobileSubmenu === 'hoodies' ? 'rotate-180' : ''}`} />
                  </button>
                  {mobileSubmenu === 'hoodies' && (
                    <div className="pl-3 pb-2 space-y-1 border-l border-[#E5E7EB]">
                      {HOODIE_VARIETIES.map((v) => (
                        <Link
                          key={v.id}
                          href={v.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="block py-1.5 text-xs text-[#6B7280] hover:text-[#D97745]"
                        >
                          {v.label}
                        </Link>
                      ))}
                      <Link
                        href="/shop/hoodies"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block py-1.5 text-xs font-bold text-[#D97745]"
                      >
                        All Hoodies &rarr;
                      </Link>
                    </div>
                  )}
                </div>

                <Link
                  href="/bulk-orders"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-[#171717] hover:text-[#D97745]"
                >
                  Bulk Orders
                </Link>
                <Link
                  href="/studio"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-[#171717] hover:text-[#D97745]"
                >
                  Customize
                </Link>
                <Link
                  href="/#how-it-works"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-[#171717] hover:text-[#D97745]"
                >
                  How It Works
                </Link>
                <Link
                  href="/#contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-[#171717] hover:text-[#D97745]"
                >
                  Contact Us
                </Link>
              </div>

              <div className="pt-2 border-t border-[#E5E7EB]">
                <Link
                  href={user ? '/account' : '/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 py-2 text-sm font-semibold text-[#171717]"
                >
                  <User className="w-4 h-4 text-[#D97745]" />
                  <span>{user ? 'My Account' : 'Customer Login'}</span>
                </Link>
              </div>
            </div>
          )}
        </header>
      </div>

      <AuthModal isOpen={isAuthModalOpen} onClose={closeAuthModal} />
    </>
  );
}
