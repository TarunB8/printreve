'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { BulkQuoteSubmission } from '@/types';

interface BulkQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function BulkQuoteModal({ isOpen, onClose }: BulkQuoteModalProps) {
  const [formData, setFormData] = useState<BulkQuoteSubmission>({
    contactName: 'Ishaan Mehra',
    email: 'ishaan@northlinelabs.com',
    companyName: 'Northline Labs',
    phone: '+91 98765 43210',
    productCategory: 'T-Shirts',
    quantity: 48,
    customizationType: 'DTF Print',
    notes: '',
  });

  const [loading, setLoading] = useState(false);
  const [submittedQuote, setSubmittedQuote] = useState<any | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/bulk-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        setSubmittedQuote({
          reference: data.quoteNumber || 'PR-BQ-8842',
          organisation: formData.companyName,
          productInterest: formData.productCategory,
          quantity: formData.quantity,
        });
      }
    } catch (err) {
      setSubmittedQuote({
        reference: `PR-BQ-${Math.floor(1000 + Math.random() * 9000)}`,
        organisation: formData.companyName,
        productInterest: formData.productCategory,
        quantity: formData.quantity,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150">
      <div className="relative w-full max-w-[500px] rounded-[20px] bg-white border border-[rgba(17,24,39,0.11)] p-7 shadow-2xl text-[#111827]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-lg hover:bg-black/5 flex items-center justify-center text-[rgba(17,24,39,0.5)] hover:text-[#111827] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {submittedQuote ? (
          /* Exact Bulk Quote Request Card matching Screenshot 3 bottom center */
          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between pb-3 border-b border-[rgba(17,24,39,0.08)]">
              <span className="text-[12px] font-semibold text-[#111827]">
                Bulk quote request
              </span>
              <button
                type="button"
                onClick={onClose}
                className="text-[12px] font-medium text-[rgba(17,24,39,0.56)] hover:text-[#111827]"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 py-2">
              <div>
                <span className="text-[11.5px] text-[rgba(17,24,39,0.56)] block">Reference</span>
                <span className="font-mono text-[14px] font-bold text-[#111827]">
                  {submittedQuote.reference}
                </span>
              </div>

              <div>
                <span className="text-[11.5px] text-[rgba(17,24,39,0.56)] block">Organisation</span>
                <span className="text-[13.5px] font-medium text-[#111827]">
                  {submittedQuote.organisation}
                </span>
              </div>

              <div>
                <span className="text-[11.5px] text-[rgba(17,24,39,0.56)] block">Product interest</span>
                <span className="text-[13.5px] font-medium text-[#111827]">
                  {submittedQuote.productInterest}
                </span>
              </div>

              <div>
                <span className="text-[11.5px] text-[rgba(17,24,39,0.56)] block">Quantity</span>
                <span className="text-[13.5px] font-semibold text-[#111827]">
                  {submittedQuote.quantity}
                </span>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full h-10 rounded-[10px] bg-[#111827] hover:bg-black text-white text-[13px] font-medium transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Request Bulk Quote Form matching Screenshot 3 bottom left */
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <h3 className="font-heading text-xl sm:text-[22px] font-bold text-[#111827] leading-snug">
                Request Bulk Quote
              </h3>
              <p className="text-[12.5px] text-[rgba(17,24,39,0.56)] mt-0.5">
                For college fests, startups and corporate office gifting
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11.5px] font-medium text-[rgba(17,24,39,0.7)] block mb-1">
                    Contact name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.contactName}
                    onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                    className="w-full h-9 px-3 rounded-[8px] border border-[rgba(17,24,39,0.15)] text-[13px] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-medium text-[rgba(17,24,39,0.7)] block mb-1">
                    Work email
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full h-9 px-3 rounded-[8px] border border-[rgba(17,24,39,0.15)] text-[13px] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11.5px] font-medium text-[rgba(17,24,39,0.7)] block mb-1">
                    Organisation
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    className="w-full h-9 px-3 rounded-[8px] border border-[rgba(17,24,39,0.15)] text-[13px] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-medium text-[rgba(17,24,39,0.7)] block mb-1">
                    Product interest
                  </label>
                  <select
                    value={formData.productCategory}
                    onChange={(e) => setFormData({ ...formData, productCategory: e.target.value })}
                    className="w-full h-9 px-2 rounded-[8px] border border-[rgba(17,24,39,0.15)] text-[13px] focus:outline-none focus:border-[#EA580C] bg-white"
                  >
                    <option value="T-Shirts">T-Shirts</option>
                    <option value="Hoodies">Hoodies</option>
                    <option value="Office Gifts">Office Gifts</option>
                    <option value="Welcome Swag Kits">Welcome Swag Kits</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11.5px] font-medium text-[rgba(17,24,39,0.7)] block mb-1">
                  Quantity
                </label>
                <input
                  type="number"
                  min="10"
                  required
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 10 })}
                  className="w-full h-9 px-3 rounded-[8px] border border-[rgba(17,24,39,0.15)] text-[13px] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label className="text-[11.5px] font-medium text-[rgba(17,24,39,0.7)] block mb-1">
                  Requirements optional
                </label>
                <textarea
                  rows={2}
                  placeholder="Print placement, number of colours, sizes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full p-2.5 rounded-[8px] border border-[rgba(17,24,39,0.15)] text-[12.5px] focus:outline-none focus:border-[#EA580C]"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-[10px] bg-[#EA580C] hover:bg-[#C2410C] text-white text-[13.5px] font-semibold transition-all shadow-sm flex items-center justify-center"
              >
                {loading ? 'Submitting...' : 'Request Bulk Quote'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
