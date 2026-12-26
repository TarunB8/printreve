export interface CustomerProof {
  url: string;
  version: number;
  status: 'AWAITING_CUSTOMER' | 'APPROVED' | 'REVISION_REQUESTED';
  notes?: string;
  publishedAt?: string;
  respondedAt?: string;
  history?: unknown[];
}

export function respondToProof(proof: CustomerProof | null | undefined, action: string, version: unknown, notes: unknown, now: string) {
  if (action !== 'approve' && action !== 'request_revision') return {error:'Unsupported proof action.', status:400} as const;
  if (!proof || proof.status !== 'AWAITING_CUSTOMER' || version !== proof.version) {
    return {error:'This proof is no longer awaiting your response. Refresh to see the latest version.', status:409} as const;
  }
  if (action === 'request_revision' && (typeof notes !== 'string' || !notes.trim())) {
    return {error:'Describe the changes you need.', status:400} as const;
  }
  return {proof:{...proof, status:action === 'approve' ? 'APPROVED' : 'REVISION_REQUESTED',
    notes:typeof notes === 'string' ? notes.trim().slice(0, 2000) : '', respondedAt:now} as CustomerProof};
}
