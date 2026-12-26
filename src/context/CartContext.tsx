'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { CartItem } from '@/types';
import { useAuth } from './AuthContext';
import { getAuthHeaders } from '@/lib/supabase';
import { calculateCatalogLine, calculateShipping } from '@/lib/pricing';

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  isLoading: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: CartItem) => void;
  replaceItem: (id: string, item: CartItem) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, qty: number) => void;
  clearCart: () => void;
  syncWithServer: () => Promise<void>;
  totalCount: number;
  subtotal: number;
  discount: number;
  totalAmount: number;
  shippingFee: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const isSyncingRef = useRef(false);

  // 1. Load guest cart from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('printreve_cart');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch (e) {
      console.warn('Failed to parse stored cart:', e);
    }
    setIsInitialized(true);
  }, []);

  // 2. Synchronize with Cloud / Server when user logs in
  useEffect(() => {
    if (!isInitialized) return;

    async function syncOnAuthChange() {
      if (!user) return;

      setIsLoading(true);
      try {
        // Fetch server cart
        const headers = await getAuthHeaders();
        const res = await fetch(`/api/cart?userId=${user.id}`, {headers});
        const data = await res.json();

        if (data.success && Array.isArray(data.items)) {
          const serverItems: CartItem[] = data.items;

          // Merge local guest items into server items
          setItems((currentLocal) => {
            const merged = [...serverItems];

            currentLocal.forEach((localItem) => {
              if (merged.some(s => s.id === localItem.id)) return;
              // If standard item with matching product, size, and color, combine quantities
              if (localItem.type === 'standard') {
                const existingIdx = merged.findIndex(
                  (s) =>
                    s.type === 'standard' &&
                    s.productId === localItem.productId &&
                    s.selectedColor === localItem.selectedColor &&
                    s.selectedSize === localItem.selectedSize
                );
                if (existingIdx >= 0) {
                  merged[existingIdx] = {
                    ...merged[existingIdx],
                    quantity: merged[existingIdx].quantity + localItem.quantity,
                  };
                } else {
                  merged.push(localItem);
                }
              } else {
                // Custom designs and bulk batches with unique IDs are kept distinct
                const existingIdx = merged.findIndex((s) => s.id === localItem.id);
                if (existingIdx < 0) {
                  merged.push(localItem);
                }
              }
            });

            // Save merged items back to server
            fetch('/api/cart', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', ...headers },
              body: JSON.stringify({ userId: user.id, items: merged }),
            }).catch((err) => console.warn('Failed to save merged cart:', err));

            return merged;
          });
        }
      } catch (err) {
        console.warn('Cloud cart sync note:', err);
      } finally {
        setIsLoading(false);
      }
    }

    syncOnAuthChange();
  }, [user, isInitialized]);

  // 3. Save to localStorage & sync to server on state change
  useEffect(() => {
    if (!isInitialized) return;

    try {
      localStorage.setItem('printreve_cart', JSON.stringify(items));
    } catch (e) {
      console.warn('Failed to cache cart locally:', e);
    }

    // Debounced sync to server if user is logged in
    if (user && !isSyncingRef.current) {
      const timer = setTimeout(async () => {
        const headers = await getAuthHeaders();
        fetch('/api/cart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({ userId: user.id, items }),
        }).catch((err) => console.warn('Cloud cart autosync note:', err));
      }, 600);

      return () => clearTimeout(timer);
    }
  }, [items, user, isInitialized]);

  const openCart = () => setIsOpen(true);
  const closeCart = () => setIsOpen(false);

  const addItem = (newItem: CartItem) => {
    setItems((prev) => {
      // Check if standard item already exists with same size/color
      if (newItem.type === 'standard' && !newItem.pricingSnapshot && !newItem.bulkMatrixDetails) {
        const index = prev.findIndex(
          (i) =>
            i.type === 'standard' &&
            i.productId === newItem.productId &&
            i.selectedColor === newItem.selectedColor &&
            i.selectedSize === newItem.selectedSize
        );
        if (index > -1) {
          const updated = [...prev];
          updated[index] = {
            ...updated[index],
            quantity: updated[index].quantity + newItem.quantity,
          };
          return updated;
        }
      }
      return [newItem, ...prev];
    });
    setIsOpen(true);
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };
  const replaceItem = (id: string, item: CartItem) => {
    setItems(prev => prev.map(i => i.id === id ? {...item, id} : i));
    setIsOpen(true);
  };

  const updateQuantity = (id: string, qty: number) => {
    if (qty <= 0) {
      removeItem(id);
      return;
    }
    setItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      const rows = item.bulkMatrixDetails?.rows;
      if (rows && rows.length > 1) return item;
      const snap = item.pricingSnapshot;
      const price = snap ? Math.round(calculateCatalogLine(snap.basePrice, snap.tiers, qty, snap.placement, snap.adjustment, snap.method).unitPrice * 100) / 100 : item.price;
      const bulkMatrixDetails = item.bulkMatrixDetails && rows?.length === 1 ? { ...item.bulkMatrixDetails,
        rows: [{...rows[0], quantity:qty}], sizeBreakdown:{[rows[0].size]:qty}, totalUnits:qty } : item.bulkMatrixDetails;
      return {...item, quantity:qty, price, bulkMatrixDetails};
    }));
  };

  const clearCart = () => {
    setItems([]);
    if (user) {
      getAuthHeaders().then(headers => fetch(`/api/cart?userId=${user.id}`, { method: 'DELETE', headers })).catch(() => {});
    }
  };

  const syncWithServer = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/cart?userId=${user.id}`, {headers: await getAuthHeaders()});
      const data = await res.json();
      if (data.success && Array.isArray(data.items)) {
        setItems(data.items);
      }
    } catch (err) {
      console.warn('Manual sync note:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Live calculation of totals
  const totalCount = items.reduce((acc, item) => acc + (item.quantity || 0), 0);
  const subtotal = items.reduce((acc, item) => acc + (item.price || 0) * (item.quantity || 0), 0);

  const discount = 0; // Quantity savings are included in each product's unit price.

  const shippingFee = totalCount ? calculateShipping(subtotal) : 0;
  const totalAmount = Math.max(0, subtotal - discount + shippingFee);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        isLoading,
        openCart,
        closeCart,
        addItem,
        replaceItem,
        removeItem,
        updateQuantity,
        clearCart,
        syncWithServer,
        totalCount,
        subtotal,
        discount,
        totalAmount,
        shippingFee,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
