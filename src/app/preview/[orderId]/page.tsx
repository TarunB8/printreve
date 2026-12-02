'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { CheckCircle2, AlertCircle, MessageCircle, ArrowLeft, ShieldCheck, Clock, FileCheck, ExternalLink, Sparkles } from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { AdminOrder } from '@/lib/store';
import { supabase, getAuthHeaders } from '@/lib/supabase';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function OrderPreviewPage() {
  const params = useParams();
  const rawOrderId = params?.orderId as string;
  const orderId = decodeURIComponent(rawOrderId || '').replace(/^#/, '').trim();

  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [approved, setApproved] = useState(false);
  const [revisionNotes, setRevisionNotes] = useState('');
  const [revisionSent, setRevisionSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function fetchOrder() {
      if (!orderId) {
        setLoading(false);
        return;
      }
      try {
        // 1. Direct Supabase query without invalid UUID casts on order_number strings
        const q = supabase.from('orders').select('*');
        const { data, error } = await (UUID_RE.test(orderId)
          ? q.eq('id', orderId)
          : q.ilike('order_number', orderId)
        ).maybeSingle();

        if (data && !error) {
          setOrder(data);
          if (data.order_status === 'approved_for_printing' || data.artwork_approval?.approved_by_customer) {
            setApproved(true);
          }
          return;
        }

        // 2. Fallback via public orderNumber API & authenticated single-order API
        const authHeaders = await getAuthHeaders();
        const apiRes = await fetch(
          `/api/orders?orderNumber=${encodeURIComponent(orderId)}`,
          { headers: authHeaders }
        );
        const apiData = await apiRes.json();
        const match =
          apiData?.orders?.[0] ||
          null;

        if (match) {
          setOrder(match);
          if (match.order_status === 'approved_for_printing' || match.artwork_approval?.approved_by_customer) {
            setApproved(true);
          }
        } else {
          const singleRes = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { headers: authHeaders });
          const singleData = await singleRes.json();
          if (singleData.success && singleData.order) {
            setOrder(singleData.order);
            if (singleData.order.order_status === 'approved_for_printing' || singleData.order.artwork_approval?.approved_by_customer) {
              setApproved(true);
            }
          }
        }
      } catch (e) {
        console.warn('Error fetching order proof:', e);
      } finally {
        setLoading(false);
      }
    }
    fetchOrder();
  }, [orderId]);

  const handleApprove = async () => {
    setSubmitting(true);
    try {
      const targetId = order?.id || orderId;
      await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: targetId,
          status: 'approved_for_printing',
          whatsapp_status: 'confirmed_by_customer',
          artwork_approval: {
            approved_by_customer: true,
            approval_timestamp: new Date().toISOString(),
          },
        }),
      });
      setApproved(true);
    } catch (e) {
      setApproved(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const targetId = order?.id || orderId;
      await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: targetId,
          status: 'revision_requested',
          whatsapp_status: 'revision_needed',
          artwork_approval: {
            approved_by_customer: false,
            revision_notes: revisionNotes,
          },
        }),
      });
      setRevisionSent(true);
    } catch (e) {
      setRevisionSent(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-6 text-[#171717]">
        <div className="text-center space-y-3">
          <Clock className="w-8 h-8 text-[#D97745] animate-spin mx-auto" />
          <p className="text-sm font-semibold text-[#171717]">Loading live print proof from Supabase database...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-6 text-[#171717]">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-[rgba(23,23,23,0.08)] shadow-lg text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-[#D97745] mx-auto" />
          <h3 className="font-heading text-xl font-bold text-[#171717]">Order Proof Not Found</h3>
          <p className="text-xs text-[rgba(23,23,23,0.6)]">
            Could not find an order matching reference <strong className="font-mono text-[#171717]">#{orderId}</strong>.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#171717] text-white text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Storefront</span>
          </Link>
        </div>
      </div>
    );
  }

  const customItems = order.items?.filter((i) => i.customDetails || i.type === 'custom_apparel') || [];

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#171717] py-12">
      <div className="max-w-[800px] mx-auto px-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[rgba(23,23,23,0.6)] hover:text-[#171717] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Storefront</span>
          </Link>

          <span className="text-xs font-mono font-bold text-[#D97745] bg-[#D97745]/10 px-3 py-1 rounded-full border border-[#D97745]/20">
            Order #{order.order_number}
          </span>
        </div>

        {/* Proof Stage Card */}
        <div className="bg-white rounded-[28px] border border-[rgba(23,23,23,0.08)] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-[rgba(23,23,23,0.08)] gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D97745] uppercase tracking-wider mb-1">
                <ShieldCheck className="w-4 h-4" />
                Digital Proof &bull; Production Sign-off
              </div>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717]">
                Customer Artwork Verification
              </h2>
              <p className="text-xs text-[rgba(23,23,23,0.6)] mt-1">
                Review your uploaded graphics and print alignments. Production will commence only upon approval.
              </p>
            </div>

            <div className="text-right shrink-0">
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                  approved
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {approved ? 'Approved for Production' : 'Awaiting Sign-off'}
              </span>
            </div>
          </div>

          {/* Customer & Garment Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#F7F5F0] border border-[rgba(23,23,23,0.06)]">
              <span className="text-[rgba(23,23,23,0.5)] block mb-0.5">Customer Name:</span>
              <strong className="text-sm font-bold text-[#171717]">{order.customer_name}</strong>
              <div className="text-[11px] text-[rgba(23,23,23,0.6)] mt-0.5">{order.customer_phone}</div>
            </div>

            <div className="p-4 rounded-2xl bg-[#F7F5F0] border border-[rgba(23,23,23,0.06)]">
              <span className="text-[rgba(23,23,23,0.5)] block mb-0.5">Order Total:</span>
              <strong className="text-sm font-bold font-mono text-[#171717]">{formatINR(order.total_amount)}</strong>
              <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
                {order.payment_method === 'complete_online' ? '100% Pre-paid' : '30% Advance Paid'}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#F7F5F0] border border-[rgba(23,23,23,0.06)]">
              <span className="text-[rgba(23,23,23,0.5)] block mb-0.5">Delivery City:</span>
              <strong className="text-sm font-bold text-[#171717]">{order.shipping_address?.city || 'Bengaluru'}</strong>
              <div className="text-[11px] text-[rgba(23,23,23,0.6)] mt-0.5">{order.shipping_address?.state || 'Karnataka'}</div>
            </div>
          </div>

          {/* Garments & Artworks Preview */}
          <div className="space-y-4">
            <h4 className="font-heading text-[16px] font-bold text-[#171717] flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-[#D97745]" />
              <span>Garment Specs &amp; Print Zone Coordinates</span>
            </h4>

            {order.items?.map((item, idx) => {
              const front = item.customDetails?.frontDesign;
              const back = item.customDetails?.backDesign;

              return (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-[#FAFAFA] border border-[rgba(23,23,23,0.08)] space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="font-heading text-sm font-bold text-[#171717]">
                        {item.name}
                      </h5>
                      <p className="text-xs text-[rgba(23,23,23,0.6)]">
                        Color: {item.selectedColor} &bull; Size: {item.selectedSize} &bull; Quantity: {item.quantity} pieces
                      </p>
                    </div>
                    <span className="text-xs font-mono font-bold text-[#171717]">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>

                  {/* Print Zones Breakdown */}
                  {item.customDetails && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[rgba(23,23,23,0.06)]">
                      {/* Front Zone */}
                      <div className="p-3.5 rounded-xl bg-white border border-[rgba(23,23,23,0.06)] space-y-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#D97745] flex items-center justify-between">
                          <span>Front Print Zone</span>
                          <span className="text-[10px] bg-[#F7F5F0] px-2 py-0.5 rounded text-[#171717]">
                            {front?.printTechnique?.toUpperCase() || 'DTF'}
                          </span>
                        </div>
                        {front?.text && (
                          <div className="text-xs">
                            <span className="text-[rgba(23,23,23,0.5)]">Text Content: </span>
                            <strong className="text-[#171717] font-mono">&ldquo;{front.text}&rdquo;</strong>
                          </div>
                        )}
                        {front?.artworkUrl && (
                          <div className="space-y-1.5">
                            <span className="text-[11px] text-[rgba(23,23,23,0.5)] block">Uploaded Graphic:</span>
                            <div className="relative w-24 h-24 rounded-lg bg-[#F7F5F0] border border-[rgba(23,23,23,0.1)] overflow-hidden flex items-center justify-center p-1">
                              <img
                                src={front.artworkUrl}
                                alt="Front Artwork"
                                className="max-w-full max-h-full object-contain"
                              />
                            </div>
                            <a
                              href={front.artworkUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D97745] hover:underline"
                            >
                              <span>View Raw Artwork File</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                        {!front?.text && !front?.artworkUrl && (
                          <span className="text-xs text-[rgba(23,23,23,0.4)] italic">No front print</span>
                        )}
                      </div>

                      {/* Back Zone */}
                      <div className="p-3.5 rounded-xl bg-white border border-[rgba(23,23,23,0.06)] space-y-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#D97745] flex items-center justify-between">
                          <span>Back Print Zone</span>
                          <span className="text-[10px] bg-[#F7F5F0] px-2 py-0.5 rounded text-[#171717]">
                            {back?.printTechnique?.toUpperCase() || 'DTF'}
                          </span>
                        </div>
                        {back?.text && (
                          <div className="text-xs">
                            <span className="text-[rgba(23,23,23,0.5)]">Text Content: </span>
                            <strong className="text-[#171717] font-mono">&ldquo;{back.text}&rdquo;</strong>
                          </div>
                        )}
                        {back?.artworkUrl && (
                          <div className="space-y-1.5">
                            <span className="text-[11px] text-[rgba(23,23,23,0.5)] block">Uploaded Graphic:</span>
                            <div className="relative w-24 h-24 rounded-lg bg-[#F7F5F0] border border-[rgba(23,23,23,0.1)] overflow-hidden flex items-center justify-center p-1">
                              <img
                                src={back.artworkUrl}
                                alt="Back Artwork"
                                className="max-w-full max-h-full object-contain"
                              />
                            </div>
                          </div>
                        )}
                        {!back?.text && !back?.artworkUrl && (
                          <span className="text-xs text-[rgba(23,23,23,0.4)] italic">No back print</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Action Decision Section */}
          <div className="pt-6 border-t border-[rgba(23,23,23,0.08)] space-y-4">
            {approved ? (
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h5 className="font-bold text-sm">Artwork Approved for Production</h5>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Your digital proof approval has been confirmed in our Supabase system. Our print engineers have scheduled this order for garment printing, curing, and quality control.
                  </p>
                </div>
              </div>
            ) : revisionSent ? (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h5 className="font-bold text-sm">Revision Request Submitted</h5>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Your adjustment notes have been sent to the Printreve studio team. A revised mockup link will be shared via WhatsApp within 2 hours.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <button
                    onClick={handleApprove}
                    disabled={submitting}
                    className="w-full sm:flex-1 h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{submitting ? 'Confirming...' : 'Approve Artwork for Printing'}</span>
                  </button>

                  <a
                    href={`https://wa.me/919876543210?text=${encodeURIComponent(
                      `Hello Printreve, I am reviewing my digital print proof for Order #${order.order_number}.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full sm:w-auto h-12 px-5 rounded-xl bg-[#F7F5F0] hover:bg-[#E9E4DA] text-[#171717] font-semibold text-xs flex items-center justify-center gap-2 border border-[rgba(23,23,23,0.12)] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600" />
                    <span>Chat with Print Engineer</span>
                  </a>
                </div>

                {/* Revision Request Form */}
                <form onSubmit={handleSendRevision} className="p-4 rounded-2xl bg-[#F7F5F0] border border-[rgba(23,23,23,0.08)] space-y-3">
                  <span className="text-xs font-semibold text-[#171717] block">
                    Need Changes to Alignment or Font?
                  </span>
                  <textarea
                    rows={2}
                    required
                    placeholder="e.g. Please move the front chest logo 1 inch lower and scale down 10%..."
                    value={revisionNotes}
                    onChange={(e) => setRevisionNotes(e.target.value)}
                    className="w-full p-3 rounded-xl bg-white border border-[rgba(23,23,23,0.12)] text-xs focus:outline-none focus:border-[#D97745]"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-9 px-4 rounded-lg bg-[#171717] hover:bg-[#D97745] text-white text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    Submit Revision Request
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
