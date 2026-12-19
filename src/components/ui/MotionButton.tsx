'use client';

import React from 'react';
import Link from 'next/link';

interface MotionButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  variant?: 'primary' | 'accent' | 'outline';
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function MotionButton({
  children,
  href,
  onClick,
  type = 'button',
  variant = 'primary',
  disabled = false,
  className = '',
  ariaLabel,
}: MotionButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold text-xs sm:text-sm transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97745] focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

  const variants = {
    primary: 'bg-[#171717] hover:bg-[#2c2c2c] text-white shadow-xs',
    accent: 'bg-[#D97745] hover:bg-[#C26233] text-white shadow-xs',
    outline: 'bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#D97745] text-[#171717]',
  };

  const classes = `${base} ${variants[variant]} ${className}`;

  if (href) {
    return (
      <Link href={href} aria-label={ariaLabel} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={classes}
    >
      {children}
    </button>
  );
}
