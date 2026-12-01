'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { CartItem } from '@/types';
import { useAuth } from './AuthContext';

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  isLoading: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, qty: number) => void;
  clearCart: () => void;
  syncWithServer: () => Promise<void>;
  totalCount: number;
  subtotal: number;
  discount: number;
  totalAmount: number;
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
        const res = await fetch(`/api/cart?userId=${user.id}`);
        const data = await res.json();

        if (data.success && Array.isArray(data.items)) {
          const serverItems: CartItem[] = data.items;

          // Merge local guest items into server items
          setItems((currentLocal) => {
            const merged = [...serverItems];

            currentLocal.forEach((localItem) => {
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
              headers: { 'Content-Type': 'application/json' },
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
      const timer = setTimeout(() => {
        fetch('/api/cart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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
      if (newItem.type === 'standard') {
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

  const updateQuantity = (id: string, qty: number) => {
    if (qty <= 0) {
      removeItem(id);
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: qty } : item))
    );
  };

  const clearCart = () => {
    setItems([]);
    if (user) {
      fetch(`/api/cart?userId=${user.id}`, { method: 'DELETE' }).catch(() => {});
    }
  };

  const syncWithServer = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/cart?userId=${user.id}`);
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

  // Bulk volume discount slabs:
  // 10-24 items: 10%
  // 25-49 items: 15%
  // 50+ items: 20%
  let discount = 0;
  if (totalCount >= 50) {
    discount = Math.round(subtotal * 0.20);
  } else if (totalCount >= 25) {
    discount = Math.round(subtotal * 0.15);
  } else if (totalCount >= 10) {
    discount = Math.round(subtotal * 0.10);
  }

  const totalAmount = Math.max(0, subtotal - discount);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        isLoading,
        openCart,
        closeCart,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        syncWithServer,
        totalCount,
        subtotal,
        discount,
        totalAmount,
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
