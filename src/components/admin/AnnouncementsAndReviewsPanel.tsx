'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, Megaphone, Plus, Star, Trash2 } from 'lucide-react';
import type { AnnouncementRecord } from '@/app/api/announcements/route';
import type { GoogleReviewsConfig } from '@/app/api/google-reviews/route';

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

export default function AnnouncementsAndReviewsPanel({ authFetch }: Props) {
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [rotationSeconds, setRotationSeconds] = useState<number>(5);
  const [loadingAnn, setLoadingAnn] = useState(true);
  const [annStatus, setAnnStatus] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    message: '',
    link_url: '/bulk-orders',
    announcement_type: 'General',
    display_order: 10,
    priority: 5,
    is_active: true,
    starts_at: '',
    expires_at: '',
  });

  const [reviewsConfig, setReviewsConfig] = useState<GoogleReviewsConfig>({
    enabled: true,
    profile_confirmed: false,
    business_name: 'Colorflu',
    place_id: 'ChIJQ3YOKOjlNToRGJH0Sgf0-KE',
    heading: 'Trusted by Our Customers',
    supporting_text: 'Real experiences from customers of our associated printing business, Colorflu.',
    max_reviews: 5,
  });
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);
  const [reviewsAvailable, setReviewsAvailable] = useState<boolean>(false);
  const [reviewsReason, setReviewsReason] = useState<string | null>(null);
  const [savingReviews, setSavingReviews] = useState(false);
  const [reviewsStatus, setReviewsStatus] = useState<string | null>(null);

  const loadAll = async () => {
    setLoadingAnn(true);
    try {
      const [annRes, revRes] = await Promise.all([
        authFetch('/api/announcements?all=1'),
        authFetch('/api/google-reviews?admin=1'),
      ]);
      const annData = await annRes.json();
      if (annData?.success) {
        setAnnouncements(annData.announcements || []);
        setRotationSeconds(annData.rotationSeconds || 5);
      }
      const revData = await revRes.json();
      if (revData?.config) setReviewsConfig(revData.config);
      setHasApiKey(Boolean(revData?.hasApiKey));
      setReviewsAvailable(Boolean(revData?.available));
      setReviewsReason(revData?.reason || null);
    } catch {
      // ignore
    } finally {
      setLoadingAnn(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      message: '',
      link_url: '/bulk-orders',
      announcement_type: 'General',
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
    const method = editingId ? 'PUT' : 'POST';
    const payload = editingId ? { id: editingId, ...form } : form;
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
    setAnnStatus(editingId ? 'Announcement updated.' : 'Announcement created.');
    resetForm();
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

  const handleToggleActive = async (item: AnnouncementRecord) => {
    await authFetch('/api/announcements', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, is_active: !item.is_active }),
    });
    loadAll();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this announcement?')) return;
    await authFetch(`/api/announcements?id=${id}`, { method: 'DELETE' });
    loadAll();
  };

  const handleSaveReviewsConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingReviews(true);
    setReviewsStatus(null);
    try {
      const res = await authFetch('/api/google-reviews', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewsConfig),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setReviewsStatus(data.error || 'Failed to save Google Reviews settings.');
      } else {
        setReviewsStatus('Google Reviews settings saved.');
        loadAll();
      }
    } finally {
      setSavingReviews(false);
    }
  };

  return (
    <div className="space-y-8 text-xs">
      {/* 1. DYNAMIC ANNOUNCEMENT MANAGEMENT */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-5 h-5 text-[#D97745]" />
            <div>
              <h2 className="font-heading text-base font-bold text-slate-900">
                Dynamic Announcement Bar Management
              </h2>
              <p className="text-[11px] text-slate-500">
                Create, schedule, prioritize, and preview rotating announcements (default 5s).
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
        <div className="rounded-xl bg-[#171717] text-[#F7F5F0] px-4 py-2.5 text-center">
          <span className="text-[10px] uppercase tracking-wider text-[#E88758] mr-2 font-bold">
            Preview:
          </span>
          <span>{form.message || announcements.find((a) => a.is_active)?.message || 'Custom T-Shirts & Hoodies for Teams, Events & Brands.'}</span>
        </div>

        {annStatus && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{annStatus}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSaveAnnouncement} className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
          <div className="md:col-span-6">
            <label className="block font-semibold text-slate-700 mb-1">Announcement Message *</label>
            <input
              type="text"
              required
              maxLength={220}
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="e.g. Order More, Save More — Explore Our Bulk Pricing."
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Destination URL</label>
            <input
              type="text"
              value={form.link_url}
              onChange={(e) => setForm((p) => ({ ...p, link_url: e.target.value }))}
              placeholder="/bulk-orders"
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Type</label>
            <select
              value={form.announcement_type}
              onChange={(e) => setForm((p) => ({ ...p, announcement_type: e.target.value }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            >
              {ANNOUNCEMENT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Priority</label>
            <input
              type="number"
              value={form.priority}
              onChange={(e) => setForm((p) => ({ ...p, priority: Number(e.target.value) || 0 }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Display Order</label>
            <input
              type="number"
              value={form.display_order}
              onChange={(e) => setForm((p) => ({ ...p, display_order: Number(e.target.value) || 100 }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Starts At (optional)</label>
            <input
              type="datetime-local"
              value={form.starts_at}
              onChange={(e) => setForm((p) => ({ ...p, starts_at: e.target.value }))}
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block font-semibold text-slate-700 mb-1">Expires At (optional)</label>
            <input
              type="datetime-local"
              value={form.expires_at}
              onChange={(e) => setForm((p) => ({ ...p, expires_at: e.target.value }))}
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <div className="md:col-span-2 flex items-end gap-2">
            <button
              type="submit"
              className="w-full h-9 px-3 rounded-xl bg-[#D97745] text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingId ? 'Update' : 'Add'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Table */}
        {loadingAnn ? (
          <div className="py-6 flex items-center gap-2 text-slate-500">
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
                        onClick={() => handleToggleActive(a)}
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
                          setEditingId(a.id);
                          setForm({
                            message: a.message,
                            link_url: a.link_url || '',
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
                        onClick={() => handleDelete(a.id)}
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

      {/* 2. GOOGLE REVIEWS CONFIGURATION (COLORFLU) */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Star className="w-5 h-5 text-[#D97745]" />
            <div>
              <h2 className="font-heading text-base font-bold text-slate-900">
                Authentic Google Reviews Configuration
              </h2>
              <p className="text-[11px] text-slate-500">
                Read-only Places API integration. Individual review text and ratings cannot be edited.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                hasApiKey && reviewsAvailable
                  ? 'bg-emerald-100 text-emerald-800'
                  : hasApiKey
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {hasApiKey && reviewsAvailable
                ? 'Live Places API Connected'
                : hasApiKey
                ? `API Issue (${reviewsReason || 'check Place ID'})`
                : 'Missing GOOGLE_PLACES_API_KEY in server env'}
            </span>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(reviewsConfig.business_name)}&query_place_id=${encodeURIComponent(reviewsConfig.place_id)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1 rounded-lg border border-slate-200 font-semibold inline-flex items-center gap-1 hover:border-[#D97745]"
            >
              <span>Maps Profile</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {reviewsStatus && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
            {reviewsStatus}
          </div>
        )}

        <form onSubmit={handleSaveReviewsConfig} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex items-center gap-2 font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={reviewsConfig.enabled}
              onChange={(e) => setReviewsConfig((p) => ({ ...p, enabled: e.target.checked }))}
            />
            <span>Enable Google Reviews section on homepage</span>
          </label>

          <label className="flex items-center gap-2 font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={reviewsConfig.profile_confirmed}
              onChange={(e) => setReviewsConfig((p) => ({ ...p, profile_confirmed: e.target.checked }))}
            />
            <span>Confirm Colorflu is the verified associated business profile</span>
          </label>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Business Name</label>
            <input
              type="text"
              value={reviewsConfig.business_name}
              onChange={(e) => setReviewsConfig((p) => ({ ...p, business_name: e.target.value }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Google Place ID</label>
            <input
              type="text"
              value={reviewsConfig.place_id}
              onChange={(e) => setReviewsConfig((p) => ({ ...p, place_id: e.target.value }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Section Heading</label>
            <input
              type="text"
              value={reviewsConfig.heading}
              onChange={(e) => setReviewsConfig((p) => ({ ...p, heading: e.target.value }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Displayed Reviews (1–5)</label>
            <input
              type="number"
              min={1}
              max={5}
              value={reviewsConfig.max_reviews}
              onChange={(e) =>
                setReviewsConfig((p) => ({
                  ...p,
                  max_reviews: Math.min(5, Math.max(1, Number(e.target.value) || 5)),
                }))
              }
              className="w-full h-9 px-3 rounded-xl border border-slate-200"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Supporting Attribution Text</label>
            <input
              type="text"
              value={reviewsConfig.supporting_text}
              onChange={(e) => setReviewsConfig((p) => ({ ...p, supporting_text: e.target.value }))}
              className="w-full h-9 px-3 rounded-xl border border-slate-200"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={savingReviews}
              className="h-9 px-5 rounded-xl bg-slate-900 text-white font-bold cursor-pointer disabled:opacity-50"
            >
              {savingReviews ? 'Saving...' : 'Save Google Reviews Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
