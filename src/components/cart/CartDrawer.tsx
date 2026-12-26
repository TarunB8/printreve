'use client';

import { useState } from 'react';
import Link from 'next/link';
import { X, Trash2, ArrowRight, Minus, Plus } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatINR } from '@/lib/utils';
import { cartEditHref } from '@/lib/cart-edit';
import CheckoutModal from './CheckoutModal';

export default function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQuantity, subtotal, shippingFee, totalAmount } = useCart();
  const [checkout, setCheckout] = useState(false);
  if (!isOpen) return null;
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <div className="fixed inset-0 z-50 bg-black/50" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <button className="absolute inset-0 w-full" aria-label="Close cart" onClick={closeCart} />
      <div className="absolute right-0 inset-y-0 w-full max-w-[460px] bg-[#14171b] text-[#f2f3f5] border-l border-white/10 flex flex-col shadow-2xl">
        <header className="h-16 px-6 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-heading text-lg font-bold">Cart <span className="text-sm font-normal text-slate-400">({count} units)</span></h2>
          <button onClick={closeCart} aria-label="Close cart" className="p-2 rounded-lg hover:bg-white/10"><X size={18} /></button>
        </header>
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {!items.length && <div className="py-16 text-center space-y-4">
            <h3 className="font-bold">Your cart is empty</h3>
            <Link href="/shop" onClick={closeCart} className="inline-block rounded-lg bg-orange-600 px-4 py-2 text-white">Browse shop</Link>
          </div>}
          {items.map(item => {
            const mixed = (item.bulkMatrixDetails?.rows.length || 0) > 1;
            const edit = cartEditHref(item);
            return <article key={item.id} className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
              <div className="flex gap-3">
                {item.image && <img src={item.image} alt="" className="w-14 h-14 object-contain rounded-lg bg-white/10" />}
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold">{item.name}</h3>
                  <p className="text-sm text-slate-300">{item.selectedColor} · {item.selectedSize}</p>
                  {item.customDetails?.placementMode && <p className="text-xs text-slate-400">Print · {item.customDetails.placementMode.replace(/_/g, ' ')}</p>}
                  {item.customDetails?.artworkAfterOrder && <p className="text-xs text-slate-400">Artwork to follow</p>}
                </div>
                <button onClick={() => removeItem(item.id)} aria-label={`Remove ${item.name}`} className="text-slate-400 hover:text-red-300"><Trash2 size={16} /></button>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                <div>
                  <p className="text-xs text-slate-400">{formatINR(item.price)} / piece</p>
                  {edit && <Link href={edit} onClick={closeCart} className="text-sm text-orange-300 underline">Edit choices</Link>}
                </div>
                <div className="flex items-center gap-2">
                  {!mixed && <button aria-label="Decrease quantity" onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-1 rounded hover:bg-white/10"><Minus size={15} /></button>}
                  <span className="text-sm">{item.quantity}</span>
                  {!mixed && <button aria-label="Increase quantity" onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-1 rounded hover:bg-white/10"><Plus size={15} /></button>}
                </div>
                <strong className="text-sm">{formatINR(item.price * item.quantity)}</strong>
              </div>
            </article>;
          })}
        </div>
        {!!items.length && <footer className="p-6 border-t border-white/10 space-y-3">
          <div className="flex justify-between text-sm text-slate-300"><span>Subtotal</span><span>{formatINR(subtotal)}</span></div>
          <div className="flex justify-between text-sm text-slate-300"><span>Shipping</span><span>{formatINR(shippingFee)}</span></div>
          <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{formatINR(totalAmount)}</span></div>
          <p className="text-xs text-slate-400">Volume pricing is included in unit prices. Tax is not calculated separately here.</p>
          <button onClick={() => setCheckout(true)} className="w-full h-12 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold flex items-center justify-center gap-2">Proceed to checkout <ArrowRight size={16} /></button>
        </footer>}
      </div>
      <CheckoutModal isOpen={checkout} onClose={() => setCheckout(false)} />
    </div>
  );
}
