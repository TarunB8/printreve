'use client';

import React, {useState} from 'react';
import Link from 'next/link';

const questions = [
  {category:'Ordering', q:'Can I mix sizes in one order?', a:'Yes. Enter a quantity for each size on the product page or split quantities in the studio. The total determines the product quantity tier.'},
  {category:'Ordering', q:'How is the price calculated?', a:'The garment price follows the available product tiers. Printing is added per piece for the selected placement. Review the cart for shipping and the total before ordering.'},
  {category:'Artwork', q:'Which files can I upload?', a:'PNG, JPG, WebP, SVG and PDF files up to 20 MB are accepted. Use a sharp image with a transparent background where possible. PDF files are retained for review and cannot be shown in the studio preview.'},
  {category:'Artwork', q:'Can I send artwork later?', a:'Choose Send Art Later on the product page or in the studio. You can add a revised artwork file from your order page when signed in.'},
  {category:'Artwork', q:'Can I change placement or remove a background?', a:'Use the studio to move, resize and rotate a layer. For browser supported images, select Crop or remove background and review the result before applying it. The original file is retained.'},
  {category:'Proofs', q:'How do I approve a proof?', a:'When the studio publishes a proof, open the proof link from your order or private link. Approve the displayed version or send revision notes. The studio can publish a new version for review.'},
  {category:'Proofs', q:'When will my proof be ready?', a:'A fixed proof turnaround is not published here. Contact the team with your order reference for an update.'},
  {category:'Delivery', q:'Where can I check delivery and order progress?', a:'Sign in and open My Account to see the current order status. Contact the team for a delivery estimate or to report an issue with your order.'},
];

export default function HelpFaq() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [open, setOpen] = useState<string | null>(null);
  const filtered = questions.filter(q => (category === 'All' || q.category === category) && `${q.q} ${q.a}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="space-y-3 text-[var(--ink-primary)]">
    <p className="text-xs font-bold uppercase tracking-wider text-[#E88758]">Frequently asked questions</p>
    <h2 className="text-2xl font-bold">Ordering and printing help</h2>
    <label className="block text-sm">Search help<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search artwork, proof, delivery…" className="mt-1 block w-full rounded-xl border border-slate-500/50 bg-[var(--surface-bg)] p-3" /></label>
    <div className="flex flex-wrap gap-2">{['All','Ordering','Artwork','Proofs','Delivery'].map(c => <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={`rounded-full border px-3 py-1.5 text-xs ${category === c ? 'bg-[#D97745] text-white border-[#D97745]' : 'border-slate-500/50'}`}>{c}</button>)}</div>
    {filtered.length === 0 && <p role="status" className="text-sm">No matching questions. Try another search or category.</p>}
    {filtered.map(q => <div key={q.q} className="rounded-xl border border-slate-500/35 p-3">
      <button type="button" aria-expanded={open === q.q} onClick={() => setOpen(open === q.q ? null : q.q)} className="w-full text-left text-sm font-semibold flex justify-between gap-2"><span>{q.q}</span><span aria-hidden>{open === q.q ? '−' : '+'}</span></button>
      {open === q.q && <p className="mt-2 text-sm text-[var(--ink-muted)]">{q.a}</p>}
    </div>)}
    <Link href="/#contact" className="text-sm text-[#E88758] underline">Contact the team</Link>
  </div>;
}
