'use client';

import React, { useState } from 'react';
import { Mail, Phone, MapPin, MessageCircle, Send, Check } from 'lucide-react';

export default function ContactInquirySection() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    category: 'Round Neck T-Shirts',
    quantity: '50',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/bulk-quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: formData.name,
          contactName: formData.name,
          email: formData.email,
          phone: formData.phone,
          productCategory: formData.category,
          quantity: Number(formData.quantity) || 50,
          customizationType: 'DTF / Embroidery',
          notes: formData.message,
        }),
      });
      if (res.ok) {
        setSubmitted(true);
      }
    } catch (err) {
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappMessage = encodeURIComponent(
    `Hello Printreve Team, I want to inquire about custom apparel printing.\nName: ${formData.name || 'Customer'}\nCategory: ${formData.category}\nQuantity: ${formData.quantity}`
  );

  return (
    <section id="contact" className="w-full py-16 sm:py-24 bg-white border-t border-[rgba(23,23,23,0.08)]">
      <div className="max-w-[1240px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Column: Contact details & WhatsApp quick CTA */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-bold text-[#D97745] uppercase tracking-wider block mb-1">
                Direct Contact &amp; Consultations
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#171717] tracking-tight mb-4">
                Have a Custom Project in Mind?
              </h2>
              <p className="text-[14px] text-[rgba(23,23,23,0.65)] leading-relaxed mb-8">
                Speak directly with our apparel specialists for fabric swatches, custom neck tag labels, embroidery placement, and express delivery timelines.
              </p>

              <div className="space-y-5 text-[14px] text-[#171717] mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F7F5F0] flex items-center justify-center text-[#D97745] shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-[rgba(23,23,23,0.5)] font-medium">Email Inquiries</div>
                    <div className="font-semibold">hello@printreve.in</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F7F5F0] flex items-center justify-center text-[#D97745] shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-[rgba(23,23,23,0.5)] font-medium">Call Support</div>
                    <div className="font-semibold">+91 98765 43210 (Mon-Sat, 9AM-8PM)</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F7F5F0] flex items-center justify-center text-[#D97745] shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-[rgba(23,23,23,0.5)] font-medium">Headquarters &amp; Print Lab</div>
                    <div className="font-semibold">Indiranagar, Bengaluru, Karnataka 560038</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Direct WhatsApp Quick Chat Box */}
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-[13.5px] font-bold text-emerald-950 flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 text-emerald-600 fill-emerald-600" />
                  Instant WhatsApp Proofing
                </h4>
                <p className="text-[12px] text-emerald-800 mt-0.5">
                  Chat with an apparel engineer in real-time.
                </p>
              </div>
              <a
                href={`https://wa.me/919876543210?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-semibold transition-all flex items-center gap-1.5 shrink-0 shadow-sm"
              >
                Chat Now
              </a>
            </div>
          </div>

          {/* Right Column: Inquiry Form */}
          <div className="lg:col-span-7 bg-[#F7F5F0] rounded-3xl border border-[rgba(23,23,23,0.08)] p-8 sm:p-10">
            <h3 className="font-heading text-xl font-bold text-[#171717] mb-2">
              Send an Inquiry or Request Fabric Swatches
            </h3>
            <p className="text-[13px] text-[rgba(23,23,23,0.6)] mb-6">
              Fill in your specifications and receive a formal digital quotation within 2 hours.
            </p>

            {submitted ? (
              <div className="p-8 rounded-2xl bg-white border border-emerald-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h4 className="font-heading text-lg font-bold text-[#171717]">
                  Inquiry Received Successfully
                </h4>
                <p className="text-[13px] text-[rgba(23,23,23,0.7)] max-w-sm mx-auto">
                  Our merchandiser will review your requirements and reach out via email and WhatsApp with formal pricing and print mockups.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 text-[12px] font-semibold text-[#D97745] hover:underline"
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[12px] font-semibold text-[#171717] block mb-1">
                      Your Name / Organization
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ishaan Mehra"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                    />
                  </div>

                  <div>
                    <label className="text-[12px] font-semibold text-[#171717] block mb-1">
                      Work Email
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. ishaan@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[12px] font-semibold text-[#171717] block mb-1">
                      WhatsApp Phone
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                    />
                  </div>

                  <div>
                    <label className="text-[12px] font-semibold text-[#171717] block mb-1">
                      Garment Line
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full h-11 px-3 rounded-xl bg-white border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                    >
                      <option value="Round Neck T-Shirts">Round Neck T-Shirts</option>
                      <option value="Polo T-Shirts">Polo T-Shirts</option>
                      <option value="Heavyweight Hoodies">Heavyweight Hoodies</option>
                      <option value="Mixed Apparel Batch">Mixed Apparel Batch</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[12px] font-semibold text-[#171717] block mb-1">
                      Estimated Quantity
                    </label>
                    <input
                      type="number"
                      min={10}
                      placeholder="50"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-[#171717] block mb-1">
                    Customization Details / Deadlines (Optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Provide details about print placements (front chest, back), required sizes, or festival dates..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full p-3 rounded-xl bg-white border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-[13.5px] font-semibold transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Submitting Quote Request...' : 'Submit Inquiry & Get Quote'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
