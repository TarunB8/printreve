export type FilmThemeId = 'single-color' | 'full-color' | 'uv-dtf';
export type GangFilmType = 'Hot Peel' | 'Cold Peel' | 'UV DTF';

export interface FilmOption {
  id: FilmThemeId;
  number: string;
  name: string;
  tagline: string;
  accentHex: string;
  glowRgba: string;
  bgTint: string;
  peelType: string;
  stretchRating: string;
  washDurability: string;
  pricePerSheetModifier: number;
  description: string;
  previewImage: string;
}

export interface DtfDesignAsset {
  id: string;
  name: string;
  category: 'Trending' | 'Anime' | 'Streetwear' | 'For Business';
  styleTag: string;
  sizeLabel: string;
  defaultWidthIn: number;
  defaultHeightIn: number;
  priceInr: number;
  svgMarkup: string;
  accentColor: string;
  thumbnailUrl: string;
}

export interface VibeCard {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  accent: string;
  image: string;
  overlayText: string;
}

export interface ReelItem {
  id: string;
  title: string;
  creator: string;
  views: string;
  duration: string;
  tag: string;
  image: string;
  accent: string;
}

export const FILM_OPTIONS: FilmOption[] = [
  {
    id: 'single-color',
    number: '01',
    name: 'Single Color DTF',
    tagline: 'Razor-sharp matte vector transfers',
    accentHex: '#FF4D00',
    glowRgba: 'rgba(255, 77, 0, 0.22)',
    bgTint: '#120A07',
    peelType: 'Instant Hot Peel (3 sec)',
    stretchRating: '180% Elastic Recovery',
    washDurability: '60+ Industrial Washes',
    pricePerSheetModifier: 0,
    description:
      'Ultra-opaque monochrome ink laydown engineered for bold chest hits, sleeve typography, and clean brand neck labels without weeding.',
    previewImage: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'full-color',
    number: '02',
    name: 'Full Color DTF',
    tagline: 'Photorealistic CMYK + High-Opacity White',
    accentHex: '#FF2E88',
    glowRgba: 'rgba(255, 46, 136, 0.22)',
    bgTint: '#140810',
    peelType: 'Warm / Cold Hybrid Peel',
    stretchRating: '210% Zero-Crack Flex',
    washDurability: '50+ Washes (Zero Fade)',
    pricePerSheetModifier: 100,
    description:
      'Studio-grade 1440 DPI gradients, halftones, and neon-vivid pigments bonded with fine TPU adhesive powder for soft-hand retail drape.',
    previewImage: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'uv-dtf',
    number: '03',
    name: 'UV DTF Stickers',
    tagline: '3D Varnish Gloss for Hard Surfaces',
    accentHex: '#2E5BFF',
    glowRgba: 'rgba(46, 91, 255, 0.24)',
    bgTint: '#080D1A',
    peelType: 'No-Heat Pressure Peel',
    stretchRating: 'Scratch-Proof Hard Coat',
    washDurability: 'Waterproof & UV-Shielded',
    pricePerSheetModifier: 200,
    description:
      'Raised 3D tactile varnish transfers for tumblers, packaging boxes, phone cases, skateboards, and metallic retail signage.',
    previewImage: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=80',
  },
];

export const VIBE_CARDS: VibeCard[] = [
  {
    id: 'streetwear',
    title: 'Streetwear',
    subtitle: 'Heavyweight puff-look halftones & chrome graphics',
    tag: 'HOT PEEL',
    accent: '#FF4D00',
    image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80',
    overlayText: 'DROP 04 // RAW',
  },
  {
    id: 'anime',
    title: 'Anime',
    subtitle: 'Razor-crisp cel shading & vibrant neon aura ink',
    tag: '1440 DPI',
    accent: '#FF2E88',
    image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=800&q=80',
    overlayText: 'AKIRA // 2099',
  },
  {
    id: 'vintage-wash',
    title: 'Vintage Wash',
    subtitle: 'Distressed crackle textures on enzyme-washed cotton',
    tag: 'SOFT HAND',
    accent: '#F5F1E8',
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
    overlayText: 'EST. 1994',
  },
  {
    id: 'y2k',
    title: 'Y2K',
    subtitle: 'Liquid cyber-chrome, star sigils & acid gradients',
    tag: 'NEON INK',
    accent: '#2E5BFF',
    image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80',
    overlayText: 'CYBER // POP',
  },
  {
    id: 'minimal-line',
    title: 'Minimal Line Art',
    subtitle: 'Sub-millimeter fine lines without background film',
    tag: 'NO WEEDING',
    accent: '#FF4D00',
    image: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=800&q=80',
    overlayText: 'ATELIER 01',
  },
  {
    id: 'bold-type',
    title: 'Bold Typography',
    subtitle: 'High-opacity editorial serif & brutalist block type',
    tag: '50+ WASHES',
    accent: '#FF2E88',
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80',
    overlayText: 'PRINTED TO POP',
  },
];

// Crisp SVG artworks encoded as data URIs / inline SVG for sharp 3D/2D rendering
const makeSvgDataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export const DTF_DESIGNS: DtfDesignAsset[] = [
  {
    id: 'dtf-cyber-tiger',
    name: 'Neon Oni Tiger',
    category: 'Streetwear',
    styleTag: 'Full Color DTF',
    sizeLabel: '11" × 13"',
    defaultWidthIn: 9,
    defaultHeightIn: 11,
    priceInr: 249,
    accentColor: '#FF4D00',
    thumbnailUrl: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=600&q=80',
    svgMarkup: makeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280">
        <defs>
          <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FF4D00"/>
            <stop offset="100%" stop-color="#FF2E88"/>
          </linearGradient>
        </defs>
        <rect x="14" y="14" width="212" height="252" rx="18" fill="none" stroke="url(#g1)" stroke-width="5"/>
        <circle cx="120" cy="118" r="64" fill="url(#g1)" opacity="0.92"/>
        <path d="M75 110 L100 85 L120 105 L140 85 L165 110 L145 155 L95 155 Z" fill="#0A0A0A"/>
        <circle cx="102" cy="115" r="7" fill="#F5F1E8"/>
        <circle cx="138" cy="115" r="7" fill="#F5F1E8"/>
        <text x="120" y="218" text-anchor="middle" fill="#F5F1E8" font-family="Arial Black, sans-serif" font-size="24" letter-spacing="3">INKWEAVE</text>
        <text x="120" y="242" text-anchor="middle" fill="#FF4D00" font-family="monospace" font-size="11" letter-spacing="4">TOKYO // 001</text>
      </svg>
    `),
  },
  {
    id: 'dtf-akira-frame',
    name: 'Mecha Core 2099',
    category: 'Anime',
    styleTag: '1440 DPI Anime',
    sizeLabel: '12" × 15"',
    defaultWidthIn: 10,
    defaultHeightIn: 12,
    priceInr: 299,
    accentColor: '#FF2E88',
    thumbnailUrl: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80',
    svgMarkup: makeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280">
        <polygon points="120,20 215,85 185,205 55,205 25,85" fill="#FF2E88" opacity="0.9"/>
        <polygon points="120,42 190,92 168,185 72,185 50,92" fill="#0A0A0A"/>
        <circle cx="120" cy="115" r="30" fill="none" stroke="#2E5BFF" stroke-width="6"/>
        <line x1="65" y1="115" x2="175" y2="115" stroke="#F5F1E8" stroke-width="3"/>
        <text x="120" y="238" text-anchor="middle" fill="#F5F1E8" font-family="Arial Black, sans-serif" font-size="22" letter-spacing="2">NEON MECHA</text>
        <text x="120" y="258" text-anchor="middle" fill="#FF2E88" font-family="monospace" font-size="11">UNIT // 2099</text>
      </svg>
    `),
  },
  {
    id: 'dtf-y2k-chrome',
    name: 'Acid Y2K Star',
    category: 'Trending',
    styleTag: 'Y2K Chrome',
    sizeLabel: '10" × 10"',
    defaultWidthIn: 8,
    defaultHeightIn: 8,
    priceInr: 199,
    accentColor: '#2E5BFF',
    thumbnailUrl: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=600&q=80',
    svgMarkup: makeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
        <defs>
          <radialGradient id="g2" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#F5F1E8"/>
            <stop offset="55%" stop-color="#2E5BFF"/>
            <stop offset="100%" stop-color="#0A0A0A"/>
          </radialGradient>
        </defs>
        <ellipse cx="120" cy="120" rx="95" ry="42" transform="rotate(-22 120 120)" fill="none" stroke="#2E5BFF" stroke-width="5"/>
        <ellipse cx="120" cy="120" rx="95" ry="42" transform="rotate(22 120 120)" fill="none" stroke="#FF2E88" stroke-width="5"/>
        <path d="M120 35 L136 104 L205 120 L136 136 L120 205 L104 136 L35 120 L104 104 Z" fill="url(#g2)"/>
        <text x="120" y="226" text-anchor="middle" fill="#F5F1E8" font-family="monospace" font-size="13" letter-spacing="5">Y2K // POP</text>
      </svg>
    `),
  },
  {
    id: 'dtf-brutalist-type',
    name: 'Printed To Pop Badge',
    category: 'Trending',
    styleTag: 'Bold Type',
    sizeLabel: '11" × 11"',
    defaultWidthIn: 9,
    defaultHeightIn: 9,
    priceInr: 229,
    accentColor: '#FF4D00',
    thumbnailUrl: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=80',
    svgMarkup: makeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
        <rect x="16" y="16" width="208" height="208" fill="#FF4D00"/>
        <rect x="26" y="26" width="188" height="188" fill="#0A0A0A"/>
        <text x="120" y="92" text-anchor="middle" fill="#F5F1E8" font-family="Arial Black, sans-serif" font-size="34">PRINTED</text>
        <text x="120" y="136" text-anchor="middle" fill="#FF4D00" font-family="Arial Black, sans-serif" font-size="38">TO POP.</text>
        <rect x="44" y="156" width="152" height="28" fill="#F5F1E8"/>
        <text x="120" y="175" text-anchor="middle" fill="#0A0A0A" font-family="monospace" font-weight="bold" font-size="12" letter-spacing="2">HEAT PRESSED 160°C</text>
      </svg>
    `),
  },
  {
    id: 'dtf-minimal-atelier',
    name: 'Atelier Crest 04',
    category: 'For Business',
    styleTag: 'Single Color',
    sizeLabel: '4" × 4" (Left Chest)',
    defaultWidthIn: 5,
    defaultHeightIn: 5,
    priceInr: 129,
    accentColor: '#F5F1E8',
    thumbnailUrl: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=600&q=80',
    svgMarkup: makeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="82" fill="none" stroke="#F5F1E8" stroke-width="3"/>
        <circle cx="100" cy="100" r="70" fill="none" stroke="#F5F1E8" stroke-width="1" stroke-dasharray="4 4"/>
        <text x="100" y="96" text-anchor="middle" fill="#F5F1E8" font-family="Georgia, serif" font-size="26" font-weight="bold">STUDIO</text>
        <text x="100" y="124" text-anchor="middle" fill="#FF4D00" font-family="monospace" font-size="11" letter-spacing="4">BENGALURU</text>
      </svg>
    `),
  },
  {
    id: 'dtf-vintage-motor',
    name: '94 Moto Club',
    category: 'Streetwear',
    styleTag: 'Vintage Wash',
    sizeLabel: '12" × 14"',
    defaultWidthIn: 10,
    defaultHeightIn: 11,
    priceInr: 279,
    accentColor: '#FF4D00',
    thumbnailUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80',
    svgMarkup: makeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 260">
        <path d="M30 70 L210 70 L195 200 L120 235 L45 200 Z" fill="none" stroke="#F5F1E8" stroke-width="5"/>
        <text x="120" y="122" text-anchor="middle" fill="#FF4D00" font-family="Arial Black, sans-serif" font-size="44">94</text>
        <text x="120" y="158" text-anchor="middle" fill="#F5F1E8" font-family="Arial Black, sans-serif" font-size="18" letter-spacing="3">APEX CLUB</text>
        <text x="120" y="185" text-anchor="middle" fill="#9CA3AF" font-family="monospace" font-size="10" letter-spacing="2">HIGH TEMP TRANSFER</text>
      </svg>
    `),
  },
  {
    id: 'dtf-corp-pack',
    name: 'Brand Neck & Sleeve Pack',
    category: 'For Business',
    styleTag: 'UV / Neck Tag',
    sizeLabel: '22" × 12" Strip',
    defaultWidthIn: 11,
    defaultHeightIn: 6,
    priceInr: 349,
    accentColor: '#2E5BFF',
    thumbnailUrl: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=600&q=80',
    svgMarkup: makeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 150">
        <rect x="10" y="10" width="260" height="130" rx="12" fill="#111111" stroke="#2E5BFF" stroke-width="4"/>
        <text x="140" y="64" text-anchor="middle" fill="#F5F1E8" font-family="Arial Black, sans-serif" font-size="24" letter-spacing="3">YOUR BRAND</text>
        <text x="140" y="94" text-anchor="middle" fill="#2E5BFF" font-family="monospace" font-size="12" letter-spacing="3">SIZE L · 100% COTTON</text>
        <text x="140" y="118" text-anchor="middle" fill="#9CA3AF" font-family="monospace" font-size="10">12x NECK LABELS + SLEEVE HITS</text>
      </svg>
    `),
  },
  {
    id: 'dtf-shinobi-wave',
    name: 'Crimson Wave',
    category: 'Anime',
    styleTag: 'Neon Ink',
    sizeLabel: '11" × 14"',
    defaultWidthIn: 9,
    defaultHeightIn: 11,
    priceInr: 269,
    accentColor: '#FF2E88',
    thumbnailUrl: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=600&q=80',
    svgMarkup: makeSvgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 260">
        <circle cx="120" cy="115" r="78" fill="#FF2E88"/>
        <path d="M40 140 Q85 95 120 135 T200 120 L200 200 L40 200 Z" fill="#0A0A0A"/>
        <path d="M40 155 Q85 115 120 150 T200 135" fill="none" stroke="#F5F1E8" stroke-width="4"/>
        <text x="120" y="232" text-anchor="middle" fill="#F5F1E8" font-family="Arial Black, sans-serif" font-size="20" letter-spacing="3">CRIMSON WAVE</text>
      </svg>
    `),
  },
];

export const REEL_ITEMS: ReelItem[] = [
  {
    id: 'reel-1',
    title: '160°C Instant Hot Peel Test',
    creator: '@inkweave.lab',
    views: '142K',
    duration: '0:18',
    tag: 'HOT PEEL',
    image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=700&q=80',
    accent: '#FF4D00',
  },
  {
    id: 'reel-2',
    title: '240 GSM Oversized Street Drop',
    creator: '@kuro.street',
    views: '89K',
    duration: '0:24',
    tag: 'STREETWEAR',
    image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=700&q=80',
    accent: '#FF2E88',
  },
  {
    id: 'reel-3',
    title: '200% Stretch — Zero Crack Demo',
    creator: '@print.foundry',
    views: '215K',
    duration: '0:15',
    tag: 'DURABILITY',
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=700&q=80',
    accent: '#2E5BFF',
  },
  {
    id: 'reel-4',
    title: 'Unboxing 22×36 Gang Sheet Roll',
    creator: '@atelier.blr',
    views: '64K',
    duration: '0:31',
    tag: 'UNBOXING',
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80',
    accent: '#FF4D00',
  },
];

export interface BulkTierSpec {
  id: string;
  name: string;
  sheets: number;
  pricePerSheet: number;
  savingsPercent: number;
  badge: string;
  accent: string;
  perks: string[];
}

export const BULK_TIERS: BulkTierSpec[] = [
  {
    id: 'starter',
    name: 'Starter',
    sheets: 10,
    pricePerSheet: 429,
    savingsPercent: 14,
    badge: 'INDIE DROPS',
    accent: '#FF4D00',
    perks: ['10 × 22"×36" Gang Sheets', '24H Express Dispatch', 'Free Color Calibration'],
  },
  {
    id: 'studio',
    name: 'Studio',
    sheets: 50,
    pricePerSheet: 349,
    savingsPercent: 30,
    badge: 'MOST POPULAR',
    accent: '#FF2E88',
    perks: ['50 × 22"×36" Gang Sheets', 'Priority Press Queue', 'Dedicated Print Proofing'],
  },
  {
    id: 'factory',
    name: 'Factory',
    sheets: 200,
    pricePerSheet: 279,
    savingsPercent: 44,
    badge: 'WHOLESALE',
    accent: '#2E5BFF',
    perks: ['200 × 22"×36" Gang Sheets', 'Custom Roll Packaging', 'Account Manager + GST Invoice'],
  },
];
