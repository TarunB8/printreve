'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShoppingBag, User, Menu, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import AuthModal from '@/components/auth/AuthModal';
import { scrollToHash } from '@/lib/scroll';

export default function Navbar() {
  const { totalCount, openCart } = useCart();
  const { user, profile, isAuthModalOpen, closeAuthModal } = useAuth();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLanding = pathname === '/';

  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'Shop', href: '/shop' },
    { name: 'Customise', href: '/studio' },
    { name: 'Bulk Orders', href: '/bulk-orders' },
    { name: 'Process', href: '/#process' },
    { name: 'FAQ', href: '/#faq' },
  ];

  const isLinkActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href.startsWith('/#')) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    setMobileMenuOpen(false);
    if (isLanding && href.startsWith('/#')) {
      e.preventDefault();
      scrollToHash(href.slice(1));
    } else if (isLanding && href === '/') {
      e.preventDefault();
      scrollToHash('#top');
    }
  };

  return (
    <>
      <header
        className={`${
          isLanding ? 'fixed top-0 inset-x-0' : 'sticky top-0 w-full'
        } z-40 bg-[var(--surface-bg)]/82 text-[var(--ink-primary)] border-b border-[var(--hair)] backdrop-blur-xl transition-colors`}
      >
        <div className="max-w-[1260px] mx-auto h-[70px] px-4 sm:px-6 flex items-center justify-between gap-2 sm:gap-6">
          {/* Left: Approved PrintReve Logo */}
          <Link
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="flex items-center shrink-0 group"
            aria-label="PrintReve Home"
          >
            <div className="bg-black px-2.5 sm:px-3 py-1.5 rounded-[10px] shadow-xs group-hover:opacity-90 transition-opacity">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/printreve-logo.png"
                alt="PRINTREVE — Your Design Our Print"
                className="h-6 sm:h-7 w-auto object-contain"
              />
            </div>
          </Link>

          {/* Center: Complete Navigation Tabs */}
          <nav className="hidden lg:flex items-center gap-7 text-[13.5px] font-medium">
            {navLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link.href)}
                  className={`relative py-1 transition-colors ${
                    active
                      ? 'text-[var(--brand-accent)] font-semibold'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {link.name}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[var(--brand-accent)]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Account / Login & Cart */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href={user ? '/account' : '/login'}
              className={`hidden sm:inline-flex h-10 px-4 rounded-xl items-center gap-2 text-[13px] font-medium border transition-colors ${
                pathname.startsWith('/account') || pathname === '/login' || pathname === '/signup'
                  ? 'border-[var(--brand-accent)] bg-[var(--brand-secondary)] text-[var(--brand-accent)]'
                  : 'border-[var(--hair)] bg-[var(--surface-bg)]/70 text-[var(--ink-primary)] hover:border-[var(--brand-accent)]'
              }`}
            >
              <User className="w-4 h-4" />
              <span>{user ? profile?.full_name?.split(' ')[0] || 'My Account' : 'Login'}</span>
            </Link>

            <button
              type="button"
              onClick={openCart}
              className="h-9 sm:h-10 px-3 sm:px-4 rounded-xl text-[12px] sm:text-[13px] font-semibold transition-colors flex items-center gap-1.5 sm:gap-2 shadow-xs cursor-pointer bg-[var(--ink-primary)] hover:opacity-90 text-[var(--page-bg)]"
              aria-label="Open Cart"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Cart</span>
              {totalCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center bg-[var(--brand-accent)] text-[var(--accent-fg)]">
                  {totalCount}
                </span>
              )}
            </button>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-10 h-10 rounded-xl border border-[var(--hair)] text-[var(--ink-primary)] hover:bg-[var(--brand-secondary)] flex items-center justify-center transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden px-6 py-4 border-t border-[var(--hair)] space-y-2 backdrop-blur-xl bg-[var(--surface-bg)]/95 text-[var(--ink-primary)]">
            {navLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link.href)}
                  className={`block py-2 text-[14px] font-medium transition-colors ${
                    active ? 'text-[var(--brand-accent)] font-semibold' : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}

            <div className="pt-2 border-t border-[var(--hair)]">
              <Link
                href={user ? '/account' : '/login'}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 py-2 text-[14px] font-medium"
              >
                <User className="w-4 h-4" />
                <span>{user ? 'My Account' : 'Login'}</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      <AuthModal isOpen={isAuthModalOpen} onClose={closeAuthModal} />
    </>
  );
}
