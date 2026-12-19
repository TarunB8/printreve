'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Megaphone, MessageSquareQuote, Plus, Trash2 } from 'lucide-react';
import DecimalStarRating from '@/components/ui/DecimalStarRating';
import type { AnnouncementRecord } from '@/app/api/announcements/route';
import type { TestimonialRecord } from '@/app/api/testimonials/route';

interface Props {
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const ANNOUNCEMENT_TYPES = [
  'General',
  'Promotion',
  'Bulk Order',
  'Quotation',
  'Product Launch',
  'Seasonal Campaign',
];

const CUSTOMER_TYPES = [
  '',
  'College Event Customer',
  'Corporate Customer',
  'Bulk Order Customer',
  'Individual Customer',
  'Custom Printing Customer',
];

export default function AnnouncementsAndReviewsPanel({ authFetch }: Props) {
  // 1. Promotional Announcements State
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [rotationSeconds, setRotationSeconds] = useState<number>(5);
  const [loadingAnn, setLoadingAnn] = useState(true);
  const [annStatus, setAnnStatus] = useState<string | null>(null);
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annForm, setAnnForm] = useState({
    message: '',
    link_url: '/bulk-orders',
    cta_label: 'Shop Now',
    discount_percent: '',
    campaign_code: '',
    announcement_type: 'Promotion',
    display_order: 10,
    priority: 5,
    is_active: true,
    starts_at: '',
    expires_at: '',
  });

  // 2. Native Testimonials State
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [loadingTest, setLoadingTest] = useState(true);
  const [testStatus, setTestStatus] = useState<string | null>(null);
  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  const [testForm, setTestForm] = useState({
    customer_name: '',
    customer_type: 'Bulk Order Customer',
    review_title: '',
    review_text: '',
    original_feedback_reference: '',
    source_business: 'Colorflu',
    rating: '4.6',
    review_date: '',
    is_featured: false,
    is_published: false,
    approval_status: 'Draft',
    display_order: 10,
  });

  const loadAll = async () => {
    setLoadingAnn(true);
    setLoadingTest(true);
    try {
      const [annRes, testRes] = await Promise.all([
        authFetch('/api/announcements?all=1'),
        authFetch('/api/testimonials?all=1'),
      ]);
      const annData = await annRes.json();
      if (annData?.success) {
        setAnnouncements(annData.announcements || []);
        setRotationSeconds(annData.rotationSeconds || 5);
      }
      const testData = await testRes.json();
      if (testData?.success) {
        setTestimonials(testData.testimonials || []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingAnn(false);
      setLoadingTest(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const resetAnnForm = () => {
    setEditingAnnId(null);
    setAnnForm({
      message: '',
      link_url: '/bulk-orders',
      cta_label: 'Shop Now',
      discount_percent: '',
      campaign_code: '',
      announcement_type: 'Promotion',
      display_order: 10,
      priority: 5,
      is_active: true,
      starts_at: '',
      expires_at: '',
    });
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnnStatus(null);
    const method = editingAnnId ? 'PUT' : 'POST';
    const payload = editingAnnId ? { id: editingAnnId, ...annForm } : annForm;
    const res = await authFetch('/api/announcements', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setAnnStatus(data.error || 'Failed to save announcement.');
      return;
    }
    setAnnStatus(editingAnnId ? 'Announcement updated.' : 'Announcement created.');
    resetAnnForm();
    loadAll();
  };

  const handleSaveRotation = async () => {
    const res = await authFetch('/api/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rotation_seconds: rotationSeconds }),
    });
    const data = await res.json();
    setAnnStatus(data.success ? `Rotation interval set to ${data.rotationSeconds}s.` : data.error);
  };

  const handleToggleAnnActive = async (item: AnnouncementRecord) => {
    await authFetch('/api/announcements', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, is_active: !item.is_active }),
    });
    loadAll();
  };

  const handleDeleteAnn = async (id: string) => {
    if (!confirm('Delete this announcement?')) return;
    await authFetch(`/api/announcements?id=${id}`, { method: 'DELETE' });
    loadAll();
  };

  const resetTestForm = () => {
    setEditingTestId(null);
    setTestForm({
      customer_name: '',
      customer_type: 'Bulk Order Customer',
      review_title: '',
      review_text: '',
      original_feedback_reference: '',
      source_business: 'Colorflu',
      rating: '4.6',
      review_date: '',
      is_featured: false,
      is_published: false,
      approval_status: 'Draft',
      display_order: 10,
    });
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestStatus(null);
    const method = editingTestId ? 'PUT' : 'POST';
    const payload = editingTestId ? { id: editingTestId, ...testForm } : testForm;
    const res = await authFetch('/api/testimonials', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setTestStatus(data.error || 'Failed to save testimonial.');
      return;
    }
    setTestStatus(editingTestId ? 'Testimonial updated.' : 'Testimonial created.');
    resetTestForm();
    loadAll();
  };

  const handleTogglePublish = async (item: TestimonialRecord) => {
    await authFetch('/api/testimonials', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: item.id,
        approval_status: !item.is_published ? 'Approved' : item.approval_status,
        is_published: !item.is_published,
      }),
    });
    loadAll();
  };

  const handleDeleteTest = async (id: string) => {
    if (!confirm('Delete this testimonial?')) return;
    await authFetch(`/api/testimonials?id=${id}`, { method: 'DELETE' });
    loadAll();
  };

  return (
    <div className="space-y-8 text-xs">
      {/* 1. PROMOTIONAL ANNOUNCEMENT BAR MANAGEMENT */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-5 h-5 text-[#D97745]" />
            <div>
              <h2 className="font-heading text-base font-bold text-slate-900">
                Promotional Announcement Bar Management
              </h2>
              <p className="text-[11px] text-slate-500">
                Manage sales, deals, bulk offers, schedule dates, and horizontal rotation interval (default 5s).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-[11px] font-semibold text-slate-600">Rotation (sec):</label>
            <input
              type="number"
              min={3}
              max={30}
              value={rotationSeconds}
              onChange={(e) => setRotationSeconds(Number(e.target.value) || 5)}
              className="w-16 h-8 px-2 rounded-lg border border-slate-200 text-center font-mono font-bold"
            />
            <button
              type="button"
              onClick={handleSaveRotation}
              className="h-8 px-3 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>

        {/* Live Preview */}
        <div className="rounded-xl bg-[#171717] text-[#F7F5F0] px-4 py-2.5 text-center flex items-center justify-center gap-2">
          {annForm.discount_percent && Number(annForm.discount_percent) > 0 && (
            <span className="px-2 py-0.5 rounded bg-[#D97745] text-white text-[10px] font-bold">
              {annForm.discount_percent}% OFF
            </span>
          )}
          <span>
            {annForm.message ||
              announcements.find((a) => a.is_active)?.message ||
              'Custom T-Shirts & Hoodies for Teams, Events & Brands.'}
          </span>
          {annForm.link_url && (
            <span className="text-[#E88758] font-bold text-[10px] uppercase">
              {annForm.cta_label || 'Shop Now'} &rarr;
            </span>
          )}
        </div>

        {annStatus && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{annStatus}</span>
          </div>
        )}

        <form
          onSubmit={handleSaveAnnouncement}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200"
        >
          <div className="md:col-span-5">
            <label className="block font-semibold text-slate-700 mb-1">Promotional Message *</label>
            <input
              type="text"
              required
              maxLength={220}
              value={annForm.message}
              onChange={(e) => setAnnForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="SALE IS LIVE — GET 5% OFF"
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Destination URL</label>
            <input
              type="text"
              value={annForm.link_url}
              onChange={(e) => setAnnForm((p) => ({ ...p, link_url: e.target.value }))}
              placeholder="/shop"
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">CTA Label</label>
            <input
              type="text"
              maxLength={40}
              value={annForm.cta_label}
              onChange={(e) => setAnnForm((p) => ({ ...p, cta_label: e.target.value }))}
              placeholder="Shop Now"
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Type</label>
            <select
              value={annForm.announcement_type}
              onChange={(e) => setAnnForm((p) => ({ ...p, announcement_type: e.target.value }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            >
              {ANNOUNCEMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Discount % (opt.)</label>
            <input
              type="number"
              min={0}
              max={90}
              step="0.5"
              value={annForm.discount_percent}
              onChange={(e) => setAnnForm((p) => ({ ...p, discount_percent: e.target.value }))}
              placeholder="5"
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Priority</label>
            <input
              type="number"
              value={annForm.priority}
              onChange={(e) => setAnnForm((p) => ({ ...p, priority: Number(e.target.value) || 0 }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Starts At (optional)</label>
            <input
              type="datetime-local"
              value={annForm.starts_at}
              onChange={(e) => setAnnForm((p) => ({ ...p, starts_at: e.target.value }))}
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Expires At (optional)</label>
            <input
              type="datetime-local"
              value={annForm.expires_at}
              onChange={(e) => setAnnForm((p) => ({ ...p, expires_at: e.target.value }))}
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-2 flex items-end gap-2">
            <button
              type="submit"
              className="w-full h-9 px-3 rounded-xl bg-[#D97745] text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingAnnId ? 'Update' : 'Add'}</span>
            </button>
            {editingAnnId && (
              <button
                type="button"
                onClick={resetAnnForm}
                className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {loadingAnn ? (
          <div className="py-4 flex items-center gap-2 text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading announcements...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">Message</th>
                  <th className="py-2 px-2">Type</th>
                  <th className="py-2 px-2">Link</th>
                  <th className="py-2 px-2">Priority</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 pl-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {announcements.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{a.message}</td>
                    <td className="py-2.5 px-2 text-slate-600">{a.announcement_type}</td>
                    <td className="py-2.5 px-2 font-mono text-[11px] text-slate-500">{a.link_url || '—'}</td>
                    <td className="py-2.5 px-2 font-mono">{a.priority}</td>
                    <td className="py-2.5 px-2">
                      <button
                        type="button"
                        onClick={() => handleToggleAnnActive(a)}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                          a.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {a.is_active ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-2.5 pl-2 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAnnId(a.id);
                          setAnnForm({
                            message: a.message,
                            link_url: a.link_url || '',
                            cta_label: a.cta_label || 'Shop Now',
                            discount_percent: a.discount_percent ? String(a.discount_percent) : '',
                            campaign_code: a.campaign_code || '',
                            announcement_type: a.announcement_type || 'General',
                            display_order: a.display_order || 100,
                            priority: a.priority || 0,
                            is_active: a.is_active,
                            starts_at: a.starts_at ? a.starts_at.slice(0, 16) : '',
                            expires_at: a.expires_at ? a.expires_at.slice(0, 16) : '',
                          });
                        }}
                        className="text-[#D97745] font-semibold hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAnn(a.id)}
                        className="text-rose-600 hover:underline inline-flex items-center cursor-pointer"
                        aria-label="Delete announcement"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2. NATIVE CUSTOMER TESTIMONIALS MANAGEMENT */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <MessageSquareQuote className="w-5 h-5 text-[#D97745]" />
          <div>
            <h2 className="font-heading text-base font-bold text-slate-900">
              Native Customer Testimonials Management
            </h2>
            <p className="text-[11px] text-slate-500">
              Add genuine feedback, decimal ratings (1.0–5.0), source references, and approve/publish to homepage.
            </p>
          </div>
        </div>

        {/* Live Card Preview */}
        {testForm.review_title && (
          <div className="max-w-sm bg-[#F7F5F0] border border-[#E5E7EB] rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <DecimalStarRating rating={Number(testForm.rating) || 4.5} size="sm" showNumeric />
              <span className="text-[10px] font-semibold text-slate-500 uppercase">Preview</span>
            </div>
            <h3 className="text-sm font-bold text-[#171717]">{testForm.review_title}</h3>
            <p className="text-xs text-[#6B7280]">{testForm.review_text || 'Review summary preview...'}</p>
          </div>
        )}

        {testStatus && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{testStatus}</span>
          </div>
        )}

        <form
          onSubmit={handleSaveTestimonial}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200"
        >
          <div className="md:col-span-4">
            <label className="block font-semibold text-slate-700 mb-1">Review Title *</label>
            <input
              type="text"
              required
              maxLength={120}
              value={testForm.review_title}
              onChange={(e) => setTestForm((p) => ({ ...p, review_title: e.target.value }))}
              placeholder="Good Fabric Quality"
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Rating (1.0–5.0) *</label>
            <input
              type="number"
              required
              min={1}
              max={5}
              step="0.1"
              value={testForm.rating}
              onChange={(e) => setTestForm((p) => ({ ...p, rating: e.target.value }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-mono"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Customer Name (if authorized)</label>
            <input
              type="text"
              maxLength={80}
              value={testForm.customer_name}
              onChange={(e) => setTestForm((p) => ({ ...p, customer_name: e.target.value }))}
              placeholder="Optional"
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Customer Type</label>
            <select
              value={testForm.customer_type}
              onChange={(e) => setTestForm((p) => ({ ...p, customer_type: e.target.value }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            >
              {CUSTOMER_TYPES.map((ct) => (
                <option key={ct || 'none'} value={ct}>
                  {ct || 'Not specified'}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-8">
            <label className="block font-semibold text-slate-700 mb-1">Review Summary *</label>
            <textarea
              rows={2}
              required
              maxLength={600}
              value={testForm.review_text}
              onChange={(e) => setTestForm((p) => ({ ...p, review_text: e.target.value }))}
              placeholder="Simple, clear summary of genuine customer feedback..."
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-4 space-y-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Internal Feedback Reference</label>
              <input
                type="text"
                maxLength={300}
                value={testForm.original_feedback_reference}
                onChange={(e) => setTestForm((p) => ({ ...p, original_feedback_reference: e.target.value }))}
                placeholder="Colorflu invoice / feedback note (private)"
                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div className="flex items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={testForm.is_featured}
                  onChange={(e) => setTestForm((p) => ({ ...p, is_featured: e.target.checked }))}
                />
                <span>Featured</span>
              </label>
              <select
                value={testForm.approval_status}
                onChange={(e) =>
                  setTestForm((p) => ({
                    ...p,
                    approval_status: e.target.value,
                    is_published: e.target.value === 'Approved' ? p.is_published : false,
                  }))
                }
                className="h-8 px-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="Draft">Draft</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div className="md:col-span-12 flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={testForm.is_published}
                onChange={(e) =>
                  setTestForm((p) => ({
                    ...p,
                    is_published: e.target.checked,
                    approval_status: e.target.checked ? 'Approved' : p.approval_status,
                  }))
                }
              />
              <span>Publish on PrintReve Homepage (requires Approved status)</span>
            </label>

            <div className="flex items-center gap-2">
              {editingTestId && (
                <button
                  type="button"
                  onClick={resetTestForm}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="h-9 px-4 rounded-xl bg-slate-900 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingTestId ? 'Update Testimonial' : 'Add Testimonial'}</span>
              </button>
            </div>
          </div>
        </form>

        {loadingTest ? (
          <div className="py-4 flex items-center gap-2 text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading testimonials...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">Title &amp; Summary</th>
                  <th className="py-2 px-2">Rating</th>
                  <th className="py-2 px-2">Source</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 pl-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {testimonials.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-bold text-slate-900">{t.review_title}</p>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{t.review_text}</p>
                    </td>
                    <td className="py-2.5 px-2">
                      <DecimalStarRating rating={Number(t.rating)} size="sm" showNumeric />
                    </td>
                    <td className="py-2.5 px-2 text-slate-600">{t.source_business}</td>
                    <td className="py-2.5 px-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(t)}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                          t.is_published && t.approval_status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {t.is_published && t.approval_status === 'Approved' ? 'Published' : t.approval_status}
                      </button>
                    </td>
                    <td className="py-2.5 pl-2 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTestId(t.id);
                          setTestForm({
                            customer_name: t.customer_name || '',
                            customer_type: t.customer_type || '',
                            review_title: t.review_title,
                            review_text: t.review_text,
                            original_feedback_reference: t.original_feedback_reference || '',
                            source_business: t.source_business || 'Colorflu',
                            rating: String(t.rating),
                            review_date: t.review_date || '',
                            is_featured: Boolean(t.is_featured),
                            is_published: Boolean(t.is_published),
                            approval_status: t.approval_status || 'Draft',
                            display_order: t.display_order || 100,
                          });
                        }}
                        className="text-[#D97745] font-semibold hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTest(t.id)}
                        className="text-rose-600 hover:underline inline-flex items-center cursor-pointer"
                        aria-label="Delete testimonial"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
