'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Upload,
  Trash2,
  Bookmark,
  Check,
  Sparkles,
  Type,
  Image as ImageIcon,
  Sliders,
  RotateCw,
  Maximize2,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ArrowRight,
  ShoppingBag,
  Info,
  Copy,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  RotateCcw,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Plus,
  Layers,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { supabase, getAuthHeaders } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { CartItem } from '@/types';
import { GarmentType } from './garments/types';
import ThreeGarmentCanvas, { ThreeGarmentCanvasRef } from './ThreeGarmentCanvas';
import { ArtworkItem, TextItem, PrintZone } from './utils/textureGenerator';

interface ProductItem {
  id: string;
  name: string;
  slug: string;
  category?: string;
  category_id: string;
  base_price: number;
  price?: number;
  gsm?: number | null;
  style?: string;
  fabric?: string;
  badge?: string;
  colors?: { name: string; hex: string }[];
  sizes?: string[];
  bulk_price_tiers?: { min_quantity: number; max_quantity: number | null; unit_price: number; is_active?: boolean }[];
}

interface VariantItem {
  id: string;
  product_id: string;
  color_name: string;
  color_hex: string;
  size: string;
  price_adjustment?: number;
}

const DEFAULT_COLORS: Record<GarmentType, { name: string; hex: string }[]> = {
  't-shirts': [
    { name: 'Warm Ivory', hex: '#F7F5F0' },
    { name: 'Obsidian Black', hex: '#171717' },
    { name: 'Burnt Coral', hex: '#D97745' },
    { name: 'Forest Moss', hex: '#23382B' },
    { name: 'Muted Beige', hex: '#E9E4DA' },
    { name: 'Classic Navy', hex: '#1E2A3A' },
  ],
  'hoodies': [
    { name: 'Obsidian Slate', hex: '#171717' },
    { name: 'Warm Cream', hex: '#F7F5F0' },
    { name: 'Burnt Ochre', hex: '#D97745' },
    { name: 'Heather Grey', hex: '#9CA3AF' },
    { name: 'Deep Burgundy', hex: '#4A1521' },
  ],
  'caps': [
    { name: 'Pitch Black', hex: '#171717' },
    { name: 'Vintage Khaki', hex: '#C2B69D' },
    { name: 'Deep Navy', hex: '#1B2432' },
    { name: 'Forest Pine', hex: '#1F3325' },
    { name: 'Off White', hex: '#F4F2EC' },
  ],
};

const FONT_OPTIONS = [
  { label: 'Poppins (Modern Clean)', value: 'Poppins, sans-serif' },
  { label: 'Montserrat (Bold Street)', value: 'Montserrat, sans-serif' },
  { label: 'Inter (Minimal Technical)', value: 'Inter, sans-serif' },
  { label: 'Playfair (Editorial Luxury)', value: 'Playfair Display, serif' },
  { label: 'Bebas Neue (Heavy Athletic)', value: 'Bebas Neue, sans-serif' },
  { label: 'Space Mono (Futuristic)', value: 'Space Mono, monospace' },
];

const QUICK_COLORS = [
  '#FFFFFF',
  '#171717',
  '#D97745',
  '#E11D48',
  '#2563EB',
  '#059669',
  '#F59E0B',
  '#8B5CF6',
];

interface ZoneOption {
  id: PrintZone;
  label: string;
  category: 'front' | 'back' | 'sleeve' | 'panel';
}

const ZONE_OPTIONS_BY_GARMENT: Record<GarmentType, ZoneOption[]> = {
  't-shirts': [
    { id: 'front_chest', label: 'Front Chest', category: 'front' },
    { id: 'back_center', label: 'Upper Back', category: 'back' },
  ],
  'hoodies': [
    { id: 'front_chest', label: 'Front Chest', category: 'front' },
    { id: 'back_center', label: 'Upper Back', category: 'back' },
  ],
  'caps': [
    { id: 'front_center_panel', label: 'Front Panel', category: 'panel' },
  ],
};

export default function CustomStudio({ isStandalonePage = false }: { isStandalonePage?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, openAuthModal } = useAuth();
  const { addItem } = useCart();
  const [addedToCartToast, setAddedToCartToast] = useState(false);
  const canvasRef = useRef<ThreeGarmentCanvasRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. Garment & Product State
  const [garmentType, setGarmentType] = useState<GarmentType>('t-shirts');
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [variants, setVariants] = useState<VariantItem[]>([]);
  const [availableColors, setAvailableColors] = useState<{ name: string; hex: string }[]>(DEFAULT_COLORS['t-shirts']);
  const [selectedColor, setSelectedColor] = useState<{ name: string; hex: string }>(DEFAULT_COLORS['t-shirts'][0]);
  const [selectedSize, setSelectedSize] = useState<string>('L');
  const [quantity, setQuantity] = useState<number>(10);

  // 2. Customization Print Placement & Active Mode
  const [activeZone, setActiveZone] = useState<PrintZone>('front_chest');
  const printTechnique = 'dtf' as const;

  // 3. Elements State (Multiple Artworks & Text Items)
  const [artworks, setArtworks] = useState<ArtworkItem[]>([]);
  const [textItems, setTextItems] = useState<TextItem[]>([
    {
      id: 'txt_preview_1',
      text: 'PRINTREVE STUDIO',
      zone: 'front_chest',
      fontFamily: FONT_OPTIONS[0].value,
      color: '#171717',
      scale: 0.6,
      posX: 0,
      posY: 0,
      rotation: 0,
      align: 'center',
      isBold: true,
      isItalic: false,
      visible: true,
    },
  ]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>('txt_preview_1');
  const [uploadingArtwork, setUploadingArtwork] = useState(false);

  // Undo / Redo History for artworks + textItems
  const [undoStack, setUndoStack] = useState<{ artworks: ArtworkItem[]; textItems: TextItem[] }[]>([]);
  const [redoStack, setRedoStack] = useState<{ artworks: ArtworkItem[]; textItems: TextItem[] }[]>([]);
  const lastHistoryTsRef = useRef(0);

  const pushHistorySnapshot = (force = false) => {
    const now = Date.now();
    if (!force && now - lastHistoryTsRef.current < 450) return;
    lastHistoryTsRef.current = now;
    setUndoStack((prev) => [...prev.slice(-19), { artworks: [...artworks], textItems: [...textItems] }]);
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { artworks: [...artworks], textItems: [...textItems] }]);
    setUndoStack((u) => u.slice(0, -1));
    setArtworks(prevSnapshot.artworks);
    setTextItems(prevSnapshot.textItems);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { artworks: [...artworks], textItems: [...textItems] }]);
    setRedoStack((r) => r.slice(0, -1));
    setArtworks(nextSnapshot.artworks);
    setTextItems(nextSnapshot.textItems);
  };

  const handleResetDesign = () => {
    pushHistorySnapshot();
    setArtworks([]);
    setTextItems([
      {
        id: 'txt_preview_1',
        text: 'PRINTREVE STUDIO',
        zone: 'front_chest',
        fontFamily: FONT_OPTIONS[0].value,
        color: '#171717',
        scale: 0.6,
        posX: 0,
        posY: 0,
        rotation: 0,
        align: 'center',
        isBold: true,
        isItalic: false,
        visible: true,
      },
    ]);
    setSelectedElementId('txt_preview_1');
  };

  // 4. Save & Notifications
  const [savingDesign, setSavingDesign] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // -------------------------------------------------------------
  // Load Products & Categories from Supabase API
  // -------------------------------------------------------------
  useEffect(() => {
    async function fetchProducts() {
      try {
        const res = await fetch('/api/products?status=Published&includeDetails=true');
        const data = await res.json();
        const dbProducts: ProductItem[] = data.success && Array.isArray(data.products) ? data.products : [];

        if (dbProducts.length > 0) {
          setProducts(dbProducts);

          const urlProductId = searchParams.get('productId');
          const explicit = urlProductId ? dbProducts.find((p) => p.id === urlProductId || p.slug === urlProductId) : null;

          if (explicit) {
            setSelectedProduct(explicit);
            const cat = explicit.category || '';
            if (cat === 'hoodies' || explicit.slug.includes('hoodie')) setGarmentType('hoodies');
            else if (cat === 'caps' || explicit.slug.includes('cap')) setGarmentType('caps');
            else setGarmentType('t-shirts');
          } else {
            const matching = dbProducts.find((p) => {
              if (garmentType === 't-shirts') return p.category === 'round-neck-t-shirts' || p.category === 'polo-t-shirts' || p.slug.includes('t-shirt') || p.slug.includes('polo');
              if (garmentType === 'hoodies') return p.category === 'hoodies' || p.slug.includes('hoodie');
              if (garmentType === 'caps') return p.category === 'caps' || p.slug.includes('cap');
              return false;
            });
            setSelectedProduct(matching || dbProducts[0]);
          }
        }
      } catch (err) {
        console.warn('Products load note:', err);
      }
    }

    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update selectedProduct when user switches garmentType tab
  useEffect(() => {
    if (products.length === 0) return;
    const matchesCurrent = (p: ProductItem) => {
      if (garmentType === 't-shirts') return p.category === 'round-neck-t-shirts' || p.category === 'polo-t-shirts' || p.slug.includes('t-shirt') || p.slug.includes('polo');
      if (garmentType === 'hoodies') return p.category === 'hoodies' || p.slug.includes('hoodie');
      if (garmentType === 'caps') return p.category === 'caps' || p.slug.includes('cap');
      return false;
    };
    if (!selectedProduct || !matchesCurrent(selectedProduct)) {
      const nextProd = products.find(matchesCurrent);
      if (nextProd) setSelectedProduct(nextProd);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [garmentType, products]);

  // Load Variants for Selected Product
  useEffect(() => {
    if (!selectedProduct) return;

    async function fetchVariants() {
      try {
        const { data: dbVariants } = await supabase
          .from('product_variants')
          .select('*')
          .eq('product_id', selectedProduct!.id);

        if (dbVariants && dbVariants.length > 0) {
          setVariants(dbVariants);

          // Extract unique colors
          const colorMap = new Map<string, { name: string; hex: string }>();
          dbVariants.forEach((v) => {
            if (v.color_name && v.color_hex) {
              colorMap.set(v.color_name, { name: v.color_name, hex: v.color_hex });
            }
          });

          const uniqueColors = Array.from(colorMap.values());
          if (uniqueColors.length > 0) {
            setAvailableColors(uniqueColors);
            setSelectedColor(uniqueColors[0]);
          } else {
            setAvailableColors(DEFAULT_COLORS[garmentType]);
            setSelectedColor(DEFAULT_COLORS[garmentType][0]);
          }
        } else {
          setAvailableColors(DEFAULT_COLORS[garmentType]);
          setSelectedColor(DEFAULT_COLORS[garmentType][0]);
        }
      } catch (err) {
        console.warn('Variants load note:', err);
        setAvailableColors(DEFAULT_COLORS[garmentType]);
        setSelectedColor(DEFAULT_COLORS[garmentType][0]);
      }
    }

    fetchVariants();
  }, [selectedProduct, garmentType]);

  // Reset active zone when switching garment category
  useEffect(() => {
    if (garmentType === 'caps') {
      setActiveZone('front_center_panel');
      setTextItems((prev) =>
        prev.map((t) => (t.id === 'txt_preview_1' ? { ...t, zone: 'front_center_panel', posY: 0 } : t))
      );
    } else {
      setActiveZone('front_chest');
      setTextItems((prev) =>
        prev.map((t) => (t.id === 'txt_preview_1' ? { ...t, zone: 'front_chest', posY: garmentType === 'hoodies' ? 0 : -0.15 } : t))
      );
    }
  }, [garmentType]);

  // Handle URL params ?type=... and ?designId=...
  useEffect(() => {
    const urlType = searchParams.get('type') || searchParams.get('category');
    if (urlType === 'hoodies' || urlType === 'caps' || urlType === 't-shirts') {
      setGarmentType(urlType as GarmentType);
    }

    const urlColor = searchParams.get('color');
    const resolvedGarment: GarmentType =
      urlType === 'hoodies' || urlType === 'caps' || urlType === 't-shirts' ? urlType : 't-shirts';
    if (urlColor) {
      const found = DEFAULT_COLORS[resolvedGarment]?.find(
        (c) => c.name.toLowerCase() === urlColor.toLowerCase() || c.hex.toLowerCase() === urlColor.toLowerCase()
      );
      if (found) setSelectedColor(found);
    }

    // Hydrate placement from landing studio "Customise & Order" hand-off
    const urlSide = searchParams.get('side');
    const urlSize = searchParams.get('size');
    const urlX = searchParams.get('x');
    const urlY = searchParams.get('y');
    const urlText = searchParams.get('text');
    const urlHasArt = searchParams.get('hasArt') === '1';

    if (urlSide || urlSize || urlX || urlY || urlText !== null || urlHasArt) {
      const targetZone: PrintZone =
        resolvedGarment === 'caps'
          ? 'front_center_panel'
          : urlSide === 'back'
          ? 'back_center'
          : 'front_chest';
      setActiveZone(targetZone);

      const parsedScale = urlSize ? Math.min(1, Math.max(0.2, Number(urlSize) / 100)) : 0.6;
      const parsedX = urlX ? Math.min(1, Math.max(-1, Number(urlX))) : 0;
      const parsedY = urlY ? Math.min(1, Math.max(-1, Number(urlY))) : 0;

      if (urlHasArt) {
        try {
          const handoffArt = sessionStorage.getItem('printreve-handoff-art');
          if (handoffArt) {
            const artItem: ArtworkItem = {
              id: 'art_handoff_1',
              url: handoffArt,
              name: 'Custom Artwork',
              zone: targetZone,
              scale: parsedScale,
              posX: parsedX,
              posY: parsedY,
              rotation: 0,
              visible: true,
            };
            setArtworks([artItem]);
            setTextItems((prev) => prev.map((t) => ({ ...t, visible: false })));
            setSelectedElementId(artItem.id);
          }
        } catch {}
      } else {
        setTextItems((prev) =>
          prev.map((t, idx) =>
            idx === 0
              ? {
                  ...t,
                  zone: targetZone,
                  text: urlText !== null && urlText.trim() ? urlText : t.text,
                  scale: parsedScale,
                  posX: parsedX,
                  posY: parsedY,
                  visible: true,
                }
              : t
          )
        );
      }
    }

    const designId = searchParams.get('designId');
    if (!designId) return;

    async function loadSavedDesign() {
      try {
        const authHeaders = await getAuthHeaders();
        const res = await fetch(`/api/customer/customizations?id=${designId}`, {
          headers: authHeaders,
        });
        const data = await res.json();
        if (data.success && data.design) {
          const d = data.design;
          if (d.garment_category) setGarmentType(d.garment_category as GarmentType);
          if (d.color_name && d.color_hex) setSelectedColor({ name: d.color_name, hex: d.color_hex });
          if (d.size) setSelectedSize(d.size);

          // Restore artwork list
          if (d.customization_config?.artworks && Array.isArray(d.customization_config.artworks)) {
            setArtworks(d.customization_config.artworks);
            if (d.customization_config.artworks.length > 0) {
              setSelectedElementId(d.customization_config.artworks[0].id);
            }
          } else if (d.artwork_url) {
            const restoredArt: ArtworkItem = {
              id: `art_restored_${Date.now()}`,
              url: d.artwork_url,
              name: d.artwork_name || 'Uploaded Artwork',
              zone: d.artwork_placement?.zone || 'front_chest',
              scale: d.artwork_placement?.scale || 1,
              posX: d.artwork_placement?.posX || 0,
              posY: d.artwork_placement?.posY || 0,
              rotation: d.artwork_placement?.rotation || 0,
              visible: true,
            };
            setArtworks([restoredArt]);
            setSelectedElementId(restoredArt.id);
          }

          // Restore text items
          if (Array.isArray(d.text_elements) && d.text_elements.length > 0) {
            setTextItems(d.text_elements);
            if (!d.artwork_url && (!d.customization_config?.artworks || d.customization_config.artworks.length === 0)) {
              setSelectedElementId(d.text_elements[0].id);
            }
          }
        }
      } catch (err) {
        console.warn('Could not reopen design:', err);
      }
    }

    loadSavedDesign();
  }, [searchParams]);

  // -------------------------------------------------------------
  // Layer Management & Selection
  // -------------------------------------------------------------
  const activeArtwork = artworks.find((a) => a.id === selectedElementId);
  const activeText = textItems.find((t) => t.id === selectedElementId);

  // Auto-align active zone when selecting element
  const handleSelectElement = (id: string) => {
    setSelectedElementId(id);
    const art = artworks.find((a) => a.id === id);
    if (art) {
      setActiveZone(art.zone);
      return;
    }
    const txt = textItems.find((t) => t.id === id);
    if (txt) {
      setActiveZone(txt.zone);
    }
  };

  // -------------------------------------------------------------
  // Direct Drag Handler (Updates posX & posY from 3D Canvas)
  // -------------------------------------------------------------
  const handleUpdateElementPosition = (id: string, posX: number, posY: number) => {
    setArtworks((prev) => prev.map((a) => (a.id === id ? { ...a, posX, posY } : a)));
    setTextItems((prev) => prev.map((t) => (t.id === id ? { ...t, posX, posY } : t)));
  };

  // -------------------------------------------------------------
  // Artwork Handlers
  // -------------------------------------------------------------
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingArtwork(true);
    setSaveError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('bucket', 'customer-designs');

      const res = await fetch('/api/upload-artwork', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (data.success && data.url) {
        const newArt: ArtworkItem = {
          id: `art_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          url: data.url,
          name: file.name,
          zone: activeZone,
          scale: 1,
          posX: 0,
          posY: 0,
          rotation: 0,
          visible: true,
        };

        pushHistorySnapshot(true);
        setArtworks((prev) => [...prev, newArt]);
        setSelectedElementId(newArt.id);
      } else {
        setSaveError(data.error || 'Failed to upload artwork.');
      }
    } catch (err: any) {
      setSaveError(err.message || 'Artwork upload failed.');
    } finally {
      setUploadingArtwork(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const updateActiveArtwork = (updates: Partial<ArtworkItem>) => {
    if (!selectedElementId) return;
    pushHistorySnapshot();
    setArtworks((prev) =>
      prev.map((a) => (a.id === selectedElementId ? { ...a, ...updates } : a))
    );
  };

  const duplicateArtwork = (art: ArtworkItem) => {
    const cloned: ArtworkItem = {
      ...art,
      id: `art_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: `${art.name || 'Artwork'} (Copy)`,
      posX: Math.min(0.8, art.posX + 0.1),
      posY: Math.min(0.8, art.posY + 0.1),
    };
    setArtworks((prev) => [...prev, cloned]);
    setSelectedElementId(cloned.id);
  };

  const deleteArtwork = (id: string) => {
    setArtworks((prev) => prev.filter((a) => a.id !== id));
    if (selectedElementId === id) setSelectedElementId(null);
  };

  // -------------------------------------------------------------
  // Text Handlers
  // -------------------------------------------------------------
  const handleAddNewText = () => {
    const newText: TextItem = {
      id: `txt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      text: 'PRINTREVE',
      zone: activeZone,
      fontFamily: FONT_OPTIONS[0].value,
      color: '#FFFFFF',
      scale: 1,
      posX: 0,
      posY: 0,
      rotation: 0,
      align: 'center',
      isBold: true,
      isItalic: false,
      visible: true,
    };

    setTextItems((prev) => [...prev, newText]);
    setSelectedElementId(newText.id);
  };

  const updateActiveText = (updates: Partial<TextItem>) => {
    if (!selectedElementId) return;
    setTextItems((prev) =>
      prev.map((t) => (t.id === selectedElementId ? { ...t, ...updates } : t))
    );
  };

  const duplicateText = (txt: TextItem) => {
    const cloned: TextItem = {
      ...txt,
      id: `txt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      text: `${txt.text}`,
      posX: Math.min(0.8, txt.posX + 0.08),
      posY: Math.min(0.8, txt.posY + 0.08),
    };
    setTextItems((prev) => [...prev, cloned]);
    setSelectedElementId(cloned.id);
  };

  const deleteText = (id: string) => {
    setTextItems((prev) => prev.filter((t) => t.id !== id));
    if (selectedElementId === id) setSelectedElementId(null);
  };

  // -------------------------------------------------------------
  // Layer Reordering
  // -------------------------------------------------------------
  const moveLayer = (id: string, direction: 'up' | 'down') => {
    // Check artworks
    const artIndex = artworks.findIndex((a) => a.id === id);
    if (artIndex !== -1) {
      if (direction === 'up' && artIndex < artworks.length - 1) {
        const next = [...artworks];
        [next[artIndex], next[artIndex + 1]] = [next[artIndex + 1], next[artIndex]];
        setArtworks(next);
      } else if (direction === 'down' && artIndex > 0) {
        const next = [...artworks];
        [next[artIndex], next[artIndex - 1]] = [next[artIndex - 1], next[artIndex]];
        setArtworks(next);
      }
      return;
    }

    // Check text
    const txtIndex = textItems.findIndex((t) => t.id === id);
    if (txtIndex !== -1) {
      if (direction === 'up' && txtIndex < textItems.length - 1) {
        const next = [...textItems];
        [next[txtIndex], next[txtIndex + 1]] = [next[txtIndex + 1], next[txtIndex]];
        setTextItems(next);
      } else if (direction === 'down' && txtIndex > 0) {
        const next = [...textItems];
        [next[txtIndex], next[txtIndex - 1]] = [next[txtIndex - 1], next[txtIndex]];
        setTextItems(next);
      }
    }
  };

  const toggleLayerVisibility = (id: string) => {
    setArtworks((prev) =>
      prev.map((a) => (a.id === id ? { ...a, visible: a.visible === false ? true : false } : a))
    );
    setTextItems((prev) =>
      prev.map((t) => (t.id === id ? { ...t, visible: t.visible === false ? true : false } : t))
    );
  };

  // -------------------------------------------------------------
  // Real-Time Pricing Calculations (using Product's Bulk Tiers if available)
  // -------------------------------------------------------------
  const basePrice = Number(selectedProduct?.base_price || selectedProduct?.price) || (garmentType === 'hoodies' ? 1399 : garmentType === 'caps' ? 399 : 550);
  const printZoneCount = new Set([
    ...artworks.filter((a) => a.visible !== false).map((a) => a.zone),
    ...textItems.filter((t) => t.visible !== false && t.text.trim().length > 0).map((t) => t.zone),
  ]).size;
  const surchargePerZone = 60;
  const unitSurcharge = printZoneCount * surchargePerZone;

  const productTiers = (selectedProduct?.bulk_price_tiers || []).filter((t) => t.is_active !== false);
  const matchedTier = productTiers.find(
    (t) => quantity >= t.min_quantity && (t.max_quantity === null || quantity <= t.max_quantity)
  );

  const discountedBasePrice = matchedTier
    ? Number(matchedTier.unit_price)
    : Math.round(
      basePrice *
      (1 - (quantity >= 50 ? 0.2 : quantity >= 25 ? 0.15 : quantity >= 10 ? 0.1 : 0))
    );
  const bulkDiscountPercent =
    basePrice > 0 && discountedBasePrice < basePrice
      ? (basePrice - discountedBasePrice) / basePrice
      : 0;
  const finalUnitPrice = discountedBasePrice + unitSurcharge;
  const subtotal = finalUnitPrice * quantity;

  // -------------------------------------------------------------
  // Add Custom Apparel to Cart
  // -------------------------------------------------------------
  const handleAddToCart = () => {
    const snapshotUrl = canvasRef.current?.captureSnapshot() || null;
    const customItem: CartItem = {
      id: `custom-${garmentType}-${Date.now()}`,
      type: 'custom_apparel',
      productId: selectedProduct?.id,
      variantId: variants.find((v) => v.color_name === selectedColor.name && v.size === selectedSize)?.id,
      name: `${selectedColor.name} Custom ${garmentType.toUpperCase().replace('-', ' ')}`,
      category: garmentType as any,
      image: snapshotUrl || (garmentType === 'hoodies' ? '/assets/hoodie.jpg' : '/assets/tee.jpg'),
      price: finalUnitPrice,
      quantity,
      selectedColor: selectedColor.name,
      selectedSize,
      customDetails: {
        garmentType: garmentType as any,
        gsm: garmentType === 'hoodies' ? 380 : 240,
        colorHex: selectedColor.hex,
        previewUrl: snapshotUrl || undefined,
        frontDesign: {
          zone: activeZone,
          artworkUrl: activeArtwork?.url || (artworks[0]?.url) || undefined,
          printTechnique,
        },
        surcharge: unitSurcharge,
      },
    };

    addItem(customItem);
    setAddedToCartToast(true);
    setTimeout(() => setAddedToCartToast(false), 3500);
  };

  // -------------------------------------------------------------
  // Save Customization
  // -------------------------------------------------------------
  const handleSaveDesign = async () => {
    setSaveError(null);
    setSaveSuccess(null);

    if (!user) {
      openAuthModal('signin');
      return;
    }

    setSavingDesign(true);

    try {
      // Capture 3D WebGL snapshot
      const snapshotUrl = canvasRef.current?.captureSnapshot() || null;

      const designPayload = {
        userId: user.id,
        productId: selectedProduct?.id || null,
        variantId: variants.find((v) => v.color_name === selectedColor.name && v.size === selectedSize)?.id || null,
        name: `${selectedColor.name} Custom ${garmentType.toUpperCase().replace('-', ' ')}`,
        garmentCategory: garmentType,
        colorName: selectedColor.name,
        colorHex: selectedColor.hex,
        size: selectedSize,
        artworkUrl: activeArtwork?.url || (artworks[0]?.url) || null,
        artworkName: activeArtwork?.name || (artworks[0]?.name) || null,
        artworkPlacement: activeArtwork ? { ...activeArtwork } : (artworks[0] ? { ...artworks[0] } : {}),
        textElements: textItems,
        printTechnique,
        customizationConfig: {
          quantity,
          artworks,
          zones: Array.from(new Set([...artworks.map((a) => a.zone), ...textItems.map((t) => t.zone)])),
        },
        previewImageUrl: snapshotUrl,
        unitPrice: finalUnitPrice,
      };

      const authHeaders = await getAuthHeaders();
      const res = await fetch('/api/customer/customizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(designPayload),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setSaveSuccess('Design saved successfully to your account! You can access it anytime from your profile.');
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save design.');
    } finally {
      setSavingDesign(false);
    }
  };

  // Current zone options for active garment
  const currentZones = ZONE_OPTIONS_BY_GARMENT[garmentType] || ZONE_OPTIONS_BY_GARMENT['t-shirts'];

  return (
    <div className="studio-theme w-full max-w-[1520px] mx-auto px-4 sm:px-6 py-4 font-sans">
      {/* Top Banner / Breadcrumb */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <Link href="/shop" className="hover:text-slate-900 transition-colors">Shop</Link>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <span className="font-semibold text-slate-800">Customise</span>
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Customise Your Clothing
          </h1>
        </div>

        {/* Undo / Redo / Reset + Global Save Indicator */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo"
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#D97745] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo"
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#D97745] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Redo</span>
          </button>
          <button
            type="button"
            onClick={handleResetDesign}
            title="Reset Design"
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-rose-400 hover:text-rose-600 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          {saveSuccess && (
            <div className="p-2 px-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{saveSuccess}</span>
              <Link href="/account" className="font-bold underline ml-1">View in Account &rarr;</Link>
            </div>
          )}
        </div>
      </div>

      {/* Main 3-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================= */}
        {/* LEFT PANEL: 1. Choose Your Clothing, 2. Add Your Design, 3. Choose Printing */}
        {/* ========================================================= */}
        <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col gap-6 max-h-[880px] overflow-y-auto">
          {/* GROUP 1: CHOOSE YOUR CLOTHING */}
          <div className="space-y-4">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              1. Choose Your Clothing
            </h2>

            {/* Product Type (T-Shirts & Hoodies) */}
            <div className="grid grid-cols-2 gap-2">
              {(['t-shirts', 'hoodies'] as GarmentType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setGarmentType(type)}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold capitalize transition-all border ${garmentType === type
                    ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                    : 'bg-[#FAF9F5] text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                >
                  {type === 't-shirts' ? 'T-Shirt' : 'Hoodie'}
                </button>
              ))}
            </div>

            {/* Product Fit / Style */}
            {products.length > 0 && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                  Product Style
                </label>
                <select
                  value={selectedProduct?.id || ''}
                  onChange={(e) => {
                    const p = products.find((prod) => prod.id === e.target.value);
                    if (p) setSelectedProduct(p);
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-medium text-slate-800 focus:outline-none focus:border-slate-400"
                >
                  {products
                    .filter((p) => {
                      if (garmentType === 't-shirts') return p.category === 'round-neck-t-shirts' || p.category === 'polo-t-shirts' || p.slug.includes('t-shirt') || p.slug.includes('polo');
                      if (garmentType === 'hoodies') return p.category === 'hoodies' || p.slug.includes('hoodie');
                      if (garmentType === 'caps') return p.category === 'caps' || p.slug.includes('cap');
                      return true;
                    })
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}{p.gsm && garmentType !== 'caps' ? ` (${p.gsm} GSM)` : ''} — {formatINR(p.base_price || p.price || 0)}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {/* Choose Colour */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-semibold text-slate-600">
                  Choose Colour
                </label>
                <span className="text-xs text-slate-700 font-medium">{selectedColor.name}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {availableColors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    title={c.name}
                    onClick={() => setSelectedColor(c)}
                    className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 flex items-center justify-center ${selectedColor.name === c.name ? 'border-[#171717] scale-105 shadow-sm' : 'border-slate-200'
                      }`}
                    style={{ backgroundColor: c.hex }}
                  >
                    {selectedColor.name === c.name && (
                      <Check
                        className={`w-3.5 h-3.5 ${['#171717', '#1E2A3A', '#23382B', '#4A1521'].includes(c.hex) ? 'text-white' : 'text-slate-900'
                          }`}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Size */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Size
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {['S', 'M', 'L', 'XL', '2XL'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`py-2 rounded-xl text-xs font-bold transition-all border ${selectedSize === s
                      ? 'bg-[#171717] text-white border-[#171717]'
                      : 'bg-[#FAF9F5] text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* GROUP 2: ADD YOUR DESIGN */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                2. Add Your Design
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingArtwork}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3 h-3" /> Upload Your Design
                </button>
                <button
                  type="button"
                  onClick={handleAddNewText}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3 h-3" /> Add Text
                </button>
              </div>
            </div>

            {/* Where to Print */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-semibold text-slate-600">
                  Where to Print
                </label>
                <span className="text-[11px] font-semibold text-[#D97745]">
                  {currentZones.find((z) => z.id === activeZone)?.label || activeZone}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1 bg-[#FAF9F5] border border-slate-200 rounded-xl">
                {currentZones.map((zone) => (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => {
                      setActiveZone(zone.id);
                      if (activeArtwork) updateActiveArtwork({ zone: zone.id });
                      if (activeText) updateActiveText({ zone: zone.id });
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors border ${activeZone === zone.id
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                      }`}
                  >
                    {zone.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".png,.jpg,.jpeg,.webp,.svg,.pdf"
              className="hidden"
            />

            {/* Empty State */}
            {artworks.length === 0 && textItems.length === 0 && (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-6 border-2 border-dashed border-slate-300 hover:border-slate-400 rounded-2xl flex flex-col items-center justify-center gap-2 bg-[#FAF9F5] text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                {uploadingArtwork ? (
                  <>
                    <Loader2 className="w-5 h-5 text-[#D97745] animate-spin" />
                    <span className="text-xs font-semibold">Uploading your design...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-slate-400" />
                    <span className="text-xs font-bold">Upload Your Design</span>
                    <span className="text-[10px] text-slate-400">PNG, JPG, SVG or WebP</span>
                  </>
                )}
              </div>
            )}

            {/* Layer Stack List */}
            {(artworks.length > 0 || textItems.length > 0) && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto p-1 bg-[#FAF9F5] border border-slate-200 rounded-2xl">
                {/* Artwork Layers */}
                {artworks.map((art, idx) => (
                  <div
                    key={art.id}
                    onClick={() => handleSelectElement(art.id)}
                    className={`p-2 rounded-xl flex items-center justify-between gap-2 transition-all cursor-pointer border ${selectedElementId === art.id
                      ? 'bg-white border-[#D97745] shadow-xs ring-1 ring-[#D97745]'
                      : 'bg-white/80 border-slate-200/70 hover:bg-white'
                      }`}
                  >
                    <div className="flex items-center gap-2 truncate min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center overflow-hidden shrink-0 border border-slate-200">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={art.url} alt="Layer thumbnail" className="w-full h-full object-contain" />
                      </div>
                      <div className="truncate text-left">
                        <div className="text-[11px] font-bold text-slate-900 truncate">
                          {art.name || `Artwork ${idx + 1}`}
                        </div>
                        <div className="text-[9px] text-slate-500 font-medium capitalize">
                          {art.zone.replace(/_/g, ' ')}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {/* Visibility Toggle */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLayerVisibility(art.id);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
                        title={art.visible === false ? 'Show Layer' : 'Hide Layer'}
                      >
                        {art.visible === false ? (
                          <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <Eye className="w-3.5 h-3.5 text-slate-700" />
                        )}
                      </button>

                      {/* Duplicate */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateArtwork(art);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
                        title="Duplicate Layer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteArtwork(art.id);
                        }}
                        className="p-1 text-rose-500 hover:text-rose-700 rounded-md"
                        title="Delete Layer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Text Layers */}
                {textItems.map((txt, idx) => (
                  <div
                    key={txt.id}
                    onClick={() => handleSelectElement(txt.id)}
                    className={`p-2 rounded-xl flex items-center justify-between gap-2 transition-all cursor-pointer border ${selectedElementId === txt.id
                      ? 'bg-white border-[#D97745] shadow-xs ring-1 ring-[#D97745]'
                      : 'bg-white/80 border-slate-200/70 hover:bg-white'
                      }`}
                  >
                    <div className="flex items-center gap-2 truncate min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0 text-xs font-bold font-mono">
                        T
                      </div>
                      <div className="truncate text-left">
                        <div className="text-[11px] font-bold text-slate-900 truncate">
                          {txt.text || `Text Layer ${idx + 1}`}
                        </div>
                        <div className="text-[9px] text-slate-500 font-medium capitalize">
                          {txt.zone.replace(/_/g, ' ')}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {/* Visibility Toggle */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLayerVisibility(txt.id);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
                        title={txt.visible === false ? 'Show Layer' : 'Hide Layer'}
                      >
                        {txt.visible === false ? (
                          <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <Eye className="w-3.5 h-3.5 text-slate-700" />
                        )}
                      </button>

                      {/* Duplicate */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateText(txt);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
                        title="Duplicate Layer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteText(txt.id);
                        }}
                        className="p-1 text-rose-500 hover:text-rose-700 rounded-md"
                        title="Delete Layer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* SECTION 6: DEDICATED CONTROLS FOR ACTIVE LAYER            */}
          {/* ========================================================= */}
          {activeArtwork && (
            <div className="pt-2 border-t border-slate-100 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#D97745]" />
                  Artwork Controls
                </span>
              </div>

              {/* Layer Rename Input */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Layer Label</label>
                <input
                  type="text"
                  value={activeArtwork.name || ''}
                  onChange={(e) => updateActiveArtwork({ name: e.target.value })}
                  placeholder="Artwork Name"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-semibold focus:outline-none focus:border-slate-400"
                />
              </div>

              {/* Quick Placement & Logo Size Presets */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                  Region &amp; Logo Fit Presets
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { label: 'Small Left Chest', scale: 0.28, posX: -0.58, posY: 0.45 },
                    { label: 'Small Right Chest', scale: 0.28, posX: 0.58, posY: 0.45 },
                    { label: 'Center Chest', scale: 0.72, posX: 0, posY: 0.08 },
                    { label: 'Full Print Area', scale: 1.5, posX: 0, posY: 0 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        updateActiveArtwork({
                          scale: preset.scale,
                          posX: preset.posX,
                          posY: preset.posY,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-[#FAF9F5] hover:border-[#D97745] text-[10px] font-semibold text-slate-700 transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scale Slider */}
              <div>
                <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                  <span className="font-semibold">Size Scale (Corner Logo &harr; Full)</span>
                  <span className="font-mono">{Math.round(activeArtwork.scale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.15"
                  max="1.75"
                  step="0.05"
                  value={activeArtwork.scale}
                  onChange={(e) => updateActiveArtwork({ scale: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#D97745]"
                />
              </div>

              {/* Horizontal Position X */}
              <div>
                <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                  <span className="font-semibold">Horizontal Position (X)</span>
                  <span className="font-mono">{Math.round(activeArtwork.posX * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.02"
                  value={activeArtwork.posX}
                  onChange={(e) => updateActiveArtwork({ posX: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
                />
              </div>

              {/* Vertical Position Y */}
              <div>
                <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                  <span className="font-semibold">Vertical Position (Y)</span>
                  <span className="font-mono">{Math.round(activeArtwork.posY * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.02"
                  value={activeArtwork.posY}
                  onChange={(e) => updateActiveArtwork({ posY: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
                />
              </div>

              {/* Rotation */}
              <div>
                <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                  <span className="font-semibold">Rotation</span>
                  <span className="font-mono">{activeArtwork.rotation}°</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="360"
                  step="5"
                  value={activeArtwork.rotation}
                  onChange={(e) => updateActiveArtwork({ rotation: parseInt(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
                />
              </div>

              {/* Action Buttons: Reset, Duplicate, Delete */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => updateActiveArtwork({ posX: 0, posY: 0, rotation: 0, scale: 1 })}
                  className="flex-1 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
                <button
                  type="button"
                  onClick={() => duplicateArtwork(activeArtwork)}
                  className="flex-1 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1 transition-colors"
                >
                  <Copy className="w-3 h-3" /> Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => deleteArtwork(activeArtwork.id)}
                  className="py-1.5 px-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 flex items-center justify-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Dedicated Text Controls */}
          {activeText && (
            <div className="pt-2 border-t border-slate-100 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-[#D97745]" />
                  Typography Controls
                </span>
              </div>

              {/* Text Input with Print-Area Character Limit */}
              {(() => {
                const maxChars =
                  garmentType === 'caps' ||
                  activeText.zone.includes('sleeve') ||
                  activeText.zone === 'left_chest' ||
                  activeText.zone === 'right_chest'
                    ? 16
                    : garmentType === 'hoodies'
                    ? 24
                    : 28;
                return (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-semibold text-slate-700">Text String</label>
                      <span
                        className={`text-[10px] font-mono font-semibold ${
                          activeText.text.length >= maxChars ? 'text-[#D97745]' : 'text-slate-400'
                        }`}
                      >
                        {activeText.text.length} / {maxChars} max
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={maxChars}
                      value={activeText.text}
                      onChange={(e) => updateActiveText({ text: e.target.value.slice(0, maxChars) })}
                      placeholder="Enter text..."
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                );
              })()}

              {/* Font Family */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Font Family</label>
                <select
                  value={activeText.fontFamily}
                  onChange={(e) => updateActiveText({ fontFamily: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-[#FAF9F5] text-xs font-medium focus:outline-none focus:border-slate-400"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Text Styling (Bold, Italic, Alignment) */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => updateActiveText({ isBold: !activeText.isBold })}
                    className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center transition-all ${activeText.isBold ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
                      }`}
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateActiveText({ isItalic: !activeText.isItalic })}
                    className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center transition-all ${activeText.isItalic ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
                      }`}
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  {(['left', 'center', 'right'] as const).map((aln) => (
                    <button
                      key={aln}
                      type="button"
                      onClick={() => updateActiveText({ align: aln })}
                      className={`w-7 h-7 rounded-lg text-xs flex items-center justify-center transition-all ${(activeText.align || 'center') === aln
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-white'
                        }`}
                    >
                      {aln === 'left' ? (
                        <AlignLeft className="w-3.5 h-3.5" />
                      ) : aln === 'center' ? (
                        <AlignCenter className="w-3.5 h-3.5" />
                      ) : (
                        <AlignRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Swatches & Native Picker */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Color Palette</label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {QUICK_COLORS.map((clr) => (
                    <button
                      key={clr}
                      type="button"
                      onClick={() => updateActiveText({ color: clr })}
                      className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${activeText.color === clr ? 'border-[#D97745] scale-110' : 'border-slate-300'
                        }`}
                      style={{ backgroundColor: clr }}
                    />
                  ))}
                  <div className="relative flex items-center ml-1">
                    <input
                      type="color"
                      value={activeText.color}
                      onChange={(e) => updateActiveText({ color: e.target.value })}
                      className="w-6 h-6 rounded-md border border-slate-300 cursor-pointer p-0"
                    />
                  </div>
                </div>
              </div>

              {/* Size Scale Slider */}
              <div>
                <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                  <span className="font-semibold">Text Size Scale</span>
                  <span className="font-mono">{Math.round(activeText.scale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.3"
                  max="3.0"
                  step="0.05"
                  value={activeText.scale}
                  onChange={(e) => updateActiveText({ scale: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#D97745]"
                />
              </div>

              {/* Position X Slider */}
              <div>
                <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                  <span className="font-semibold">Horizontal Position (X)</span>
                  <span className="font-mono">{Math.round(activeText.posX * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.02"
                  value={activeText.posX}
                  onChange={(e) => updateActiveText({ posX: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
                />
              </div>

              {/* Position Y Slider */}
              <div>
                <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                  <span className="font-semibold">Vertical Position (Y)</span>
                  <span className="font-mono">{Math.round(activeText.posY * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.02"
                  value={activeText.posY}
                  onChange={(e) => updateActiveText({ posY: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
                />
              </div>

              {/* Rotation */}
              <div>
                <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                  <span className="font-semibold">Rotation</span>
                  <span className="font-mono">{activeText.rotation}°</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="360"
                  step="5"
                  value={activeText.rotation}
                  onChange={(e) => updateActiveText({ rotation: parseInt(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
                />
              </div>

              {/* Action Buttons: Reset, Duplicate, Delete */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => updateActiveText({ posX: 0, posY: 0, rotation: 0, scale: 1 })}
                  className="flex-1 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
                <button
                  type="button"
                  onClick={() => duplicateText(activeText)}
                  className="flex-1 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1 transition-colors"
                >
                  <Copy className="w-3 h-3" /> Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => deleteText(activeText.id)}
                  className="py-1.5 px-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 flex items-center justify-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* GROUP 3: PRINTING METHOD (DTF ONLY) */}
          <div className="pt-4 border-t border-slate-100">
            <h2 className="block text-xs font-bold text-slate-900 mb-2 uppercase tracking-wider">
              3. Printing Method
            </h2>
            <div className="p-3 rounded-xl border bg-slate-900 text-white border-slate-900 shadow-xs flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-[11px]">DTF Printing</div>
                <div className="text-[10px] text-slate-300">High-definition full colour transfer</div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#D97745] text-white text-[10px] font-bold">
                Included
              </span>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* CENTER PANEL: Large 3D Garment Viewport                   */}
        {/* ========================================================= */}
        <div className="lg:col-span-5 h-[620px] sm:h-[740px] lg:h-[880px] flex flex-col">
          <ThreeGarmentCanvas
            ref={canvasRef}
            garmentType={garmentType}
            colorHex={selectedColor.hex}
            artworks={artworks}
            textItems={textItems}
            activeZone={activeZone}
            selectedElementId={selectedElementId}
            onZoneChange={(zone) => setActiveZone(zone)}
          />
        </div>

        {/* ========================================================= */}
        {/* RIGHT PANEL: 4. Your Price & Checkout Actions             */}
        {/* ========================================================= */}
        <div className="lg:col-span-3 bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col gap-5">
          {/* Header */}
          <div>
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              4. Your Price
            </h2>
            <p className="font-heading text-lg font-bold text-slate-900 leading-snug mt-1">
              {selectedProduct?.name || `Custom ${garmentType === 'caps' ? 'Cap' : garmentType === 'hoodies' ? 'Hoodie' : 'T-Shirt'}`}
            </p>
            {(selectedProduct?.gsm || selectedProduct?.fabric) && (
              <p className="text-xs text-slate-500 mt-1">
                {selectedProduct.gsm && garmentType !== 'caps' ? `${selectedProduct.gsm} GSM · ` : ''}
                {selectedProduct.fabric || ''}
              </p>
            )}
          </div>

          {/* Quantity Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-700">
                Quantity
              </label>
              {bulkDiscountPercent > 0 && (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                  {Math.round(bulkDiscountPercent * 100)}% Bulk Discount
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {[1, 5, 10, 25, 50].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuantity(q)}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-colors ${quantity === q
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Your Design Summary Card */}
          <div className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-slate-200/80 text-xs space-y-2">
            <div className="font-bold text-slate-900 text-[11px] uppercase tracking-wider pb-1 border-b border-slate-200">
              Your Design
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Colour &amp; Size:</span>
              <span className="font-semibold text-slate-800">{selectedColor.name} · {selectedSize}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Printing Method:</span>
              <span className="font-semibold text-slate-800">DTF Printing</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Print Areas:</span>
              <span className="font-semibold text-slate-800">
                {printZoneCount === 0 ? 'None' : `${printZoneCount} ${printZoneCount === 1 ? 'area' : 'areas'}`}
              </span>
            </div>
          </div>

          {/* Pricing Breakdown Card */}
          <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Clothing Price:</span>
              <span>{formatINR(basePrice)}</span>
            </div>
            {bulkDiscountPercent > 0 && (
              <div className="flex justify-between text-xs text-emerald-400">
                <span>Bulk Discount ({Math.round(bulkDiscountPercent * 100)}% off):</span>
                <span>-{formatINR(basePrice - discountedBasePrice)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-slate-300">
              <span>Printing Cost:</span>
              <span>+{formatINR(unitSurcharge)}</span>
            </div>
            <div className="h-[1px] bg-slate-800 my-1" />
            <div className="flex justify-between items-baseline">
              <span className="text-xs text-slate-300 font-medium">Price Per Item:</span>
              <span className="text-lg font-extrabold text-white">{formatINR(finalUnitPrice)}</span>
            </div>
            <div className="flex justify-between items-baseline pt-1">
              <span className="text-xs font-semibold text-slate-400">Total Price ({quantity} pcs):</span>
              <span className="text-xl font-heading font-black text-[#D97745]">{formatINR(subtotal)}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2.5 pt-1">
            {addedToCartToast && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Added to cart!</span>
                </div>
                <Link href="/cart" className="font-bold underline text-emerald-900">
                  View Cart &rarr;
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={handleAddToCart}
              className="w-full h-12 rounded-2xl bg-[#D97745] hover:bg-[#C26233] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" /> Add to Cart
            </button>

            <button
              type="button"
              disabled={savingDesign}
              onClick={handleSaveDesign}
              className="w-full h-11 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-60 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {savingDesign ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving Design...
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4" /> Save My Design
                </>
              )}
            </button>

            {saveError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{saveError}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
