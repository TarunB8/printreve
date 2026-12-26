import { NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'crypto';
import { supabase } from '@/lib/supabase';
import { getAuthenticatedUser } from '@/lib/auth-server';
import { respondToProof } from '@/lib/proof-state';

type Params = { params: Promise<{id:string}> };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const failure = (error: string, status: number) => NextResponse.json({success:false, error}, {status});

async function access(request: Request, id: string) {
  if (!uuid.test(id)) return {response:failure('Order not found.',404)};
  const {user, profile} = await getAuthenticatedUser(request);
  const admin = profile?.role === 'admin' || profile?.role === 'super_admin';
  const {data:order, error} = await supabase.from('orders').select('*').eq('id',id).single();
  if (error || !order) return {response:failure('Order not found.',404)};
  const meta = order.shipping_address?._order_meta || {};
  const token = request.headers.get('x-proof-token') || '';
  const hash = createHash('sha256').update(token).digest();
  const stored = typeof meta.proof_token_hash === 'string' ? Buffer.from(meta.proof_token_hash,'hex') : Buffer.alloc(0);
  const tokenValid = !!token && stored.length === hash.length && timingSafeEqual(stored, hash);
  const owner = !!user?.email && user.email.toLowerCase() === order.customer_email?.toLowerCase();
  if (!admin && !owner && !tokenValid) return {response:failure('Sign in or open your private proof link.',403)};
  return {order, meta, admin, owner, tokenValid};
}

export async function GET(request: Request, {params}: Params) {
  const a = await access(request, (await params).id);
  if (a.response) return a.response;
  return NextResponse.json({success:true, order:{id:a.order.id, number:a.order.order_number,
    proof:a.meta.customer_proof || null, items:(a.order.items || []).map((i: any) => ({name:i.name, color:i.selectedColor, size:i.selectedSize, quantity:i.quantity}))}});
}

export async function POST(request: Request, {params}: Params) {
  const a = await access(request, (await params).id);
  if (a.response) return a.response;
  let body;
  try { body = await request.json(); } catch { return failure('Invalid request.',400); }
  if (!body || typeof body !== 'object') return failure('Invalid request.',400);
  const proof = a.meta.customer_proof;
  const now = new Date().toISOString();
  let nextProof: any, status = a.order.order_status;
  if (body.action === 'publish') {
    if (!a.admin) return failure('Only the studio can publish a proof.',403);
    if (['IN_PRODUCTION','READY_FOR_PRODUCTION','SHIPPED','DELIVERED','CANCELLED','REFUNDED'].includes(status)) return failure('This order can no longer be changed.',409);
    if (typeof body.url !== 'string' || !(/^(https:\/\/|\/uploads\/artworks\/)/.test(body.url))) return failure('A valid proof file is required.',400);
    nextProof = {url:body.url, version:(proof?.version || 0)+1, status:'AWAITING_CUSTOMER', publishedAt:now,
      history:[...(proof?.history || []), ...(proof ? [{version:proof.version, url:proof.url, status:proof.status, notes:proof.notes}] : [])]};
    status = 'PENDING_REVIEW';
  } else if (body.action === 'approve' || body.action === 'request_revision') {
    const response = respondToProof(proof, body.action, body.version, body.notes, now);
    if ('error' in response) return failure(response.error || 'Invalid proof response.', response.status || 400);
    nextProof = response.proof;
    status = body.action === 'approve' ? 'ARTWORK_APPROVED' : 'ARTWORK_REVISION_REQUIRED';
  } else return failure('Unsupported proof action.',400);
  const meta = {...a.meta, customer_proof:nextProof, artwork_approval_status:nextProof.status === 'APPROVED' ? 'APPROVED' : nextProof.status === 'REVISION_REQUESTED' ? 'REVISION_REQUIRED' : 'AWAITING_REVIEW',
    timeline:[...(a.meta.timeline || []), {status, title:'Proof ' + nextProof.status.toLowerCase().replace(/_/g,' '), description:`Proof version ${nextProof.version}`, timestamp:now}]};
  const {error} = await supabase.from('orders').update({order_status:status, shipping_address:{...a.order.shipping_address, _order_meta:meta}}).eq('id',a.order.id);
  if (error) return failure('Could not save the proof response. Please retry.',500);
  return NextResponse.json({success:true, proof:nextProof});
}
