/**
 * PrintReve Phase 6: Order Lifecycle State Machine
 * Defines all permitted order statuses, validation rules, transitions, and timeline generation.
 */

export type OrderWorkflowType = 'approval_first' | 'payment_first';

export type OrderStatus =
  | 'PENDING_REVIEW'
  | 'AWAITING_ARTWORK'
  | 'ARTWORK_REVISION_REQUIRED'
  | 'ARTWORK_APPROVED'
  | 'AWAITING_PAYMENT'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_CONFIRMED'
  | 'READY_FOR_PRODUCTION'
  | 'IN_PRODUCTION'
  | 'QUALITY_CHECK'
  | 'READY_TO_SHIP'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUND_REQUESTED'
  | 'REFUNDED'
  // Backward compatibility with Phase 1-5 legacy values:
  | 'confirmed'
  | 'awaiting_design_confirmation'
  | 'approved_for_printing'
  | 'processing'
  | 'shipped'
  | 'delivered';

export type ArtworkApprovalStatus =
  | 'AWAITING_REVIEW'
  | 'REVISION_REQUIRED'
  | 'APPROVED'
  | 'REJECTED';

export type PaymentStatus =
  | 'pending'
  | 'advance_paid'
  | 'fully_paid'
  | 'failed'
  | 'refunded';

export interface StatusMeta {
  label: string;
  badgeClass: string;
  description: string;
}

export const ORDER_STATUS_METADATA: Record<string, StatusMeta> = {
  PENDING_REVIEW: {
    label: 'Pending Review',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    description: 'Order registered. Awaiting initial technical review.',
  },
  AWAITING_ARTWORK: {
    label: 'Awaiting Artwork',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
    description: 'Waiting for customer artwork upload.',
  },
  ARTWORK_REVISION_REQUIRED: {
    label: 'Artwork Revision Required',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    description: 'Modifications requested by PrintReve studio specialists.',
  },
  ARTWORK_APPROVED: {
    label: 'Artwork Approved',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Artwork proofs passed technical print checks.',
  },
  AWAITING_PAYMENT: {
    label: 'Awaiting Payment',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'Ready for customer payment confirmation.',
  },
  PAYMENT_PENDING: {
    label: 'Payment Pending',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    description: 'Payment initiated or awaiting confirmation.',
  },
  PAYMENT_CONFIRMED: {
    label: 'Payment Confirmed',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Order payment verified and settled.',
  },
  READY_FOR_PRODUCTION: {
    label: 'Ready for Production',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    description: 'Approved artwork and payment confirmed. Queued for print fleet.',
  },
  IN_PRODUCTION: {
    label: 'In Production',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
    description: 'Garments currently in printing, curing, and embroidery.',
  },
  QUALITY_CHECK: {
    label: 'Quality Check',
    badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
    description: 'Detailed inspection of stitch lines, color fastness, and print finish.',
  },
  READY_TO_SHIP: {
    label: 'Ready to Ship',
    badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    description: 'Packed, labeled, and staged for courier handover.',
  },
  SHIPPED: {
    label: 'Shipped',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'In transit with pan-India courier partner.',
  },
  DELIVERED: {
    label: 'Delivered',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Delivered to customer shipping address.',
  },
  CANCELLED: {
    label: 'Cancelled',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-200',
    description: 'Order was cancelled.',
  },
  REFUND_REQUESTED: {
    label: 'Refund Requested',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    description: 'Customer requested a refund.',
  },
  REFUNDED: {
    label: 'Refunded',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-200',
    description: 'Funds returned to customer source or wallet.',
  },
  // Legacy aliases:
  confirmed: {
    label: 'Confirmed',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'Order confirmed.',
  },
  awaiting_design_confirmation: {
    label: 'Awaiting Artwork Review',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    description: 'Awaiting digital proof sign-off.',
  },
  approved_for_printing: {
    label: 'Approved for Printing',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Approved for production.',
  },
};

/**
 * Valid transitions matrix
 */
const VALID_TRANSITIONS: Record<string, string[]> = {
  PENDING_REVIEW: ['AWAITING_ARTWORK', 'ARTWORK_REVISION_REQUIRED', 'ARTWORK_APPROVED', 'AWAITING_PAYMENT', 'CANCELLED'],
  AWAITING_ARTWORK: ['PENDING_REVIEW', 'ARTWORK_APPROVED', 'CANCELLED'],
  ARTWORK_REVISION_REQUIRED: ['PENDING_REVIEW', 'AWAITING_ARTWORK', 'ARTWORK_APPROVED', 'CANCELLED'],
  ARTWORK_APPROVED: ['AWAITING_PAYMENT', 'PAYMENT_CONFIRMED', 'READY_FOR_PRODUCTION', 'CANCELLED'],
  AWAITING_PAYMENT: ['PAYMENT_PENDING', 'PAYMENT_CONFIRMED', 'CANCELLED'],
  PAYMENT_PENDING: ['PAYMENT_CONFIRMED', 'AWAITING_PAYMENT', 'CANCELLED'],
  PAYMENT_CONFIRMED: ['READY_FOR_PRODUCTION', 'PENDING_REVIEW', 'REFUND_REQUESTED', 'CANCELLED'],
  READY_FOR_PRODUCTION: ['IN_PRODUCTION', 'CANCELLED'],
  IN_PRODUCTION: ['QUALITY_CHECK', 'CANCELLED'],
  QUALITY_CHECK: ['READY_TO_SHIP', 'IN_PRODUCTION'],
  READY_TO_SHIP: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'REFUND_REQUESTED'],
  DELIVERED: ['REFUND_REQUESTED'],
  REFUND_REQUESTED: ['REFUNDED', 'DELIVERED'],
  CANCELLED: [],
  REFUNDED: [],

  // Legacy mappings
  confirmed: ['PENDING_REVIEW', 'awaiting_design_confirmation', 'approved_for_printing', 'IN_PRODUCTION', 'CANCELLED'],
  awaiting_design_confirmation: ['ARTWORK_REVISION_REQUIRED', 'ARTWORK_APPROVED', 'approved_for_printing', 'CANCELLED'],
  approved_for_printing: ['READY_FOR_PRODUCTION', 'IN_PRODUCTION', 'CANCELLED'],
};

export function canTransitionStatus(fromStatus: string, toStatus: string): boolean {
  if (fromStatus === toStatus) return true;
  const allowed = VALID_TRANSITIONS[fromStatus];
  if (!allowed) return true; // Graceful permissive fallback for legacy states
  return allowed.includes(toStatus);
}

/**
 * Generates an ordered timeline based on the order workflow type
 */
export function getWorkflowSteps(workflow: OrderWorkflowType = 'approval_first') {
  if (workflow === 'approval_first') {
    return [
      { key: 'PENDING_REVIEW', label: 'Order Placed & Review', icon: 'FileText' },
      { key: 'ARTWORK_APPROVED', label: 'Artwork Approval', icon: 'CheckCircle' },
      { key: 'PAYMENT_CONFIRMED', label: 'Payment Settlement', icon: 'CreditCard' },
      { key: 'IN_PRODUCTION', label: 'Print Production', icon: 'Printer' },
      { key: 'QUALITY_CHECK', label: 'Quality Audit', icon: 'ShieldCheck' },
      { key: 'SHIPPED', label: 'Courier Transit', icon: 'Truck' },
      { key: 'DELIVERED', label: 'Delivered', icon: 'PackageCheck' },
    ];
  } else {
    // Payment First Workflow
    return [
      { key: 'PENDING_REVIEW', label: 'Order Placed', icon: 'FileText' },
      { key: 'PAYMENT_CONFIRMED', label: 'Advance Payment', icon: 'CreditCard' },
      { key: 'ARTWORK_APPROVED', label: 'Artwork Sign-off', icon: 'CheckCircle' },
      { key: 'IN_PRODUCTION', label: 'Print Production', icon: 'Printer' },
      { key: 'QUALITY_CHECK', label: 'Quality Audit', icon: 'ShieldCheck' },
      { key: 'SHIPPED', label: 'Courier Transit', icon: 'Truck' },
      { key: 'DELIVERED', label: 'Delivered', icon: 'PackageCheck' },
    ];
  }
}
