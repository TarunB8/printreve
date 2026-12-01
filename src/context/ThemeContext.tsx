'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type SeasonalThemeId =
  | 'default'
  | 'diwali'
  | 'christmas'
  | 'new_year'
  | 'valentines'
  | 'summer'
  | 'winter'
  | 'independence';

export interface ThemeConfig {
  id: SeasonalThemeId;
  name: string;
  badge: string;
  bgPage: string;
  bgSurface: string;
  textPrimary: string;
  accent: string;
  accentHover: string;
  accentSecondary: string;
  bannerMsg: string;
}

export const THEME_PRESETS: Record<SeasonalThemeId, ThemeConfig> = {
  default: {
    id: 'default',
    name: 'Modern Luxury',
    badge: 'Standard Theme',
    bgPage: '#F7F5F0',
    bgSurface: '#FFFFFF',
    textPrimary: '#171717',
    accent: '#D97745',
    accentHover: '#C25E2D',
    accentSecondary: '#E9E4DA',
    bannerMsg: 'Free Express Pan-India Shipping on Orders Above ₹999 | 100% Cotton Bio-Washed',
  },
  diwali: {
    id: 'diwali',
    name: 'Diwali Festive Lights',
    badge: 'Festive Season',
    bgPage: '#FAF6ED',
    bgSurface: '#FFFFFF',
    textPrimary: '#1F1610',
    accent: '#D97706',
    accentHover: '#B45309',
    accentSecondary: '#FEF3C7',
    bannerMsg: 'Diwali Corporate Gifting Special: Flat 20% Extra Off On Bulk Orders Over 50 Pieces! 🪔',
  },
  christmas: {
    id: 'christmas',
    name: 'Christmas Warm Hearth',
    badge: 'Holiday Winter',
    bgPage: '#F8F6F4',
    bgSurface: '#FFFFFF',
    textPrimary: '#141E17',
    accent: '#B91C1C',
    accentHover: '#991B1B',
    accentSecondary: '#DCFCE7',
    bannerMsg: 'Holiday Special: Free Custom Front-Tag Embroidery on All Heavy Fleece Hoodies! 🎄',
  },
  new_year: {
    id: 'new_year',
    name: 'New Year Midnight Gold',
    badge: 'New Year 2027',
    bgPage: '#F6F5F2',
    bgSurface: '#FFFFFF',
    textPrimary: '#121212',
    accent: '#D97745',
    accentHover: '#B45309',
    accentSecondary: '#F3E8FF',
    bannerMsg: 'Welcome 2027: Use Code NEWYEAR100 for Instant ₹100 Off on 100% Online Payment!',
  },
  valentines: {
    id: 'valentines',
    name: 'Valentine Romance',
    badge: 'Valentine Exclusive',
    bgPage: '#FAF5F6',
    bgSurface: '#FFFFFF',
    textPrimary: '#201115',
    accent: '#E11D48',
    accentHover: '#BE123C',
    accentSecondary: '#FFE4E6',
    bannerMsg: 'Valentine Custom Duo Pack: Custom Printed Matching Tees with Free Express Gift Wrap! ❤️',
  },
  summer: {
    id: 'summer',
    name: 'Summer Breeze Linen',
    badge: 'Summer 2026',
    bgPage: '#F5F7F8',
    bgSurface: '#FFFFFF',
    textPrimary: '#0F172A',
    accent: '#EA580C',
    accentHover: '#C2410C',
    accentSecondary: '#E0F2FE',
    bannerMsg: 'Summer Edition: Breathable 180 GSM Ring-Spun Cotton Tees in 12 Pastel Shades!',
  },
  winter: {
    id: 'winter',
    name: 'Winter Luxe Fleece',
    badge: 'Winter Wardrobe',
    bgPage: '#F3F4F6',
    bgSurface: '#FFFFFF',
    textPrimary: '#111827',
    accent: '#475569',
    accentHover: '#334155',
    accentSecondary: '#E2E8F0',
    bannerMsg: '380 GSM Heavy French Terry Hoodies: Warm brushed inner lining with zero pilling guarantee.',
  },
  independence: {
    id: 'independence',
    name: 'Tiranga Fest Special',
    badge: 'National Pride',
    bgPage: '#FBF9F5',
    bgSurface: '#FFFFFF',
    textPrimary: '#141B1E',
    accent: '#EA580C',
    accentHover: '#15803D',
    accentSecondary: '#DCFCE7',
    bannerMsg: 'Pride of India Fest: 100% Indian Combed Cotton, Made & Embellished in Bengaluru.',
  },
};

interface ThemeContextType {
  activeTheme: ThemeConfig;
  setTheme: (id: SeasonalThemeId) => void;
  allThemes: ThemeConfig[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeId] = useState<SeasonalThemeId>('default');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('printreve_theme');
      if (stored && THEME_PRESETS[stored as SeasonalThemeId]) {
        setThemeId(stored as SeasonalThemeId);
      }
    } catch (e) {}
  }, []);

  const setTheme = (id: SeasonalThemeId) => {
    setThemeId(id);
    try {
      localStorage.setItem('printreve_theme', id);
    } catch (e) {}
  };

  const activeTheme = THEME_PRESETS[themeId] || THEME_PRESETS.default;

  return (
    <ThemeContext.Provider
      value={{
        activeTheme,
        setTheme,
        allThemes: Object.values(THEME_PRESETS),
      }}
    >
      <div className="min-h-screen transition-colors duration-300">
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
