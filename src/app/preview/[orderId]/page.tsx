'use client';

import React, {useEffect, useState} from 'react';
import Link from 'next/link';
import {useParams} from 'next/navigation';
import {getAuthHeaders} from '@/lib/supabase';

export default function ProofPage() {
  const {orderId} = useParams<{orderId:string}>();
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState('');
  const [requestChanges, setRequestChanges] = useState(false);
  const headers = async () => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get('token');
    return {...await getAuthHeaders(), ...(token ? {'x-proof-token':token} : {})};
  };
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/proof`, {headers:await headers()});
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || 'Could not load proof.');
        if (live) setOrder(data.order);
      } catch (e) { if (live) setError(e instanceof Error ? e.message : 'Could not load proof.'); }
      finally { if (live) setLoading(false); }
    })();
    return () => {live = false;};
  }, [orderId]);
  const respond = async (action: 'approve'|'request_revision') => {
    setBusy(true); setError('');
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/proof`, {method:'POST',
        headers:{'Content-Type':'application/json', ...await headers()},
        body:JSON.stringify({action, version:order.proof.version, notes})});
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not save your response.');
      setOrder({...order, proof:data.proof}); setRequestChanges(false);
    } catch (e) {setError(e instanceof Error ? e.message : 'Could not save your response.');}
    finally {setBusy(false);}
  };
  const proof = order?.proof;
  return <main className="min-h-screen bg-[#06070a] text-[#e9edf5] px-4 py-12">
    <div className="max-w-3xl mx-auto space-y-5">
      <Link href="/account" className="text-sm text-[#E88758]">← My account</Link>
      <h1 className="text-3xl font-bold">Digital print proof</h1>
      {loading && <p role="status">Loading proof…</p>}
      {error && <p role="alert" className="rounded-xl bg-rose-950 text-rose-200 p-4">{error} {!order && <Link href="/login" className="underline">Sign in</Link>}</p>}
      {order && <section className="rounded-2xl border border-slate-700 bg-[#10141b] p-5 space-y-4">
        <h2 className="font-semibold">Order {order.number}</h2>
        {order.items.map((i:any, n:number) => <p key={n} className="text-sm text-slate-300">{i.name} · {i.color} · {i.size} · {i.quantity} pcs</p>)}
        {!proof ? <p className="text-slate-300">The studio has not published a proof yet. Return here when your proof is ready.</p> : <>
          <p className="text-sm font-semibold">Version {proof.version} · {proof.status.replace(/_/g,' ')}</p>
          {/\.pdf(?:$|\?)/i.test(proof.url) ? <a href={proof.url} target="_blank" rel="noreferrer" className="text-[#E88758] underline">Open PDF proof</a>
            : <img src={proof.url} alt="Published print proof" className="max-h-[65vh] w-full object-contain rounded-xl bg-slate-800" />}
          {proof.status === 'AWAITING_CUSTOMER' && <div className="space-y-3">
            <div className="flex flex-wrap gap-3">
              <button disabled={busy} onClick={() => respond('approve')} className="bg-emerald-700 px-4 py-3 rounded-xl font-semibold">Approve this proof</button>
              <button disabled={busy} onClick={() => setRequestChanges(!requestChanges)} className="border border-slate-600 px-4 py-3 rounded-xl">Request changes</button>
            </div>
            {requestChanges && <form onSubmit={e => {e.preventDefault(); respond('request_revision');}} className="space-y-2">
              <label className="block text-sm">Changes requested<textarea required maxLength={2000} value={notes} onChange={e => setNotes(e.target.value)} className="block w-full rounded-xl bg-slate-800 border border-slate-600 p-3" /></label>
              <button disabled={busy || !notes.trim()} className="bg-[#D97745] rounded-xl px-4 py-2">Send request</button>
            </form>}
          </div>}
          {proof.status === 'APPROVED' && <p role="status">Your approval was recorded.</p>}
          {proof.status === 'REVISION_REQUESTED' && <p role="status">Your revision request was recorded.</p>}
        </>}
      </section>}
    </div>
  </main>;
}
