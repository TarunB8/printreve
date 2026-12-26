'use client';

import React, {useState} from 'react';
import {getAuthHeaders} from '@/lib/supabase';
import {ARTWORK_ACCEPT, validateArtworkFile} from '@/lib/artwork';

export default function ProofPublisher({orderId, onPublished}: {orderId:string; onPublished:() => void}) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const publish = async () => {
    if (!file) return;
    const invalid = validateArtworkFile(file);
    if (invalid) {setMessage(invalid); return;}
    setBusy(true); setMessage('');
    try {
      const headers = await getAuthHeaders();
      const fd = new FormData(); fd.append('file', file);
      const upload = await fetch('/api/upload-artwork', {method:'POST', headers, body:fd});
      const uploaded = await upload.json();
      if (!upload.ok || !uploaded.success) throw new Error(uploaded.error || 'Upload failed.');
      const res = await fetch(`/api/orders/${orderId}/proof`, {method:'POST', headers:{...headers,'Content-Type':'application/json'}, body:JSON.stringify({action:'publish', url:uploaded.url})});
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Publishing failed.');
      setMessage('Proof published for customer review.'); setFile(null); onPublished();
    } catch (e) {setMessage(e instanceof Error ? e.message : 'Publishing failed.');}
    finally {setBusy(false);}
  };
  return <div className="rounded-xl border border-slate-300 p-4 space-y-2">
    <h4 className="font-bold text-sm">Publish customer proof</h4>
    <p className="text-xs">Upload the actual proof for the customer to approve or request changes.</p>
    <label className="block text-xs">Proof file<input type="file" accept={ARTWORK_ACCEPT} className="block mt-2" onChange={e => {setFile(e.target.files?.[0] || null); setMessage('');}} /></label>
    <button type="button" disabled={!file || busy} onClick={publish} className="rounded-lg bg-[#D97745] px-4 py-2 text-white text-xs font-semibold disabled:opacity-50">{busy ? 'Publishing…' : 'Publish proof'}</button>
    {message && <p role="status" className="text-xs">{message}</p>}
  </div>;
}
