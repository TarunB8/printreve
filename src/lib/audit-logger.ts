import { supabase } from './supabase';

export interface AuditLogEntry {
  actor_id?: string;
  actor_email?: string;
  action_type:
    | 'ADMIN_LOGIN'
    | 'PRODUCT_CREATE'
    | 'PRODUCT_UPDATE'
    | 'PRODUCT_DELETE'
    | 'CATEGORY_CHANGE'
    | 'ORDER_STATUS_UPDATE'
    | 'ARTWORK_APPROVAL'
    | 'ARTWORK_REJECTION'
    | 'ARTWORK_REVISION_REQUEST'
    | 'BULK_QUOTE_OFFICIAL_ISSUE'
    | 'MANUAL_PAYMENT_VERIFIED'
    | 'MANUAL_PAYMENT_REJECTED'
    | 'REFUND_EXECUTED'
    | 'WALLET_ADMIN_ADJUSTMENT'
    | 'UNAUTHORIZED_ACCESS_ATTEMPT';
  target_resource: string;
  target_id?: string;
  details?: Record<string, any>;
  ip_address?: string;
  status?: 'SUCCESS' | 'BLOCKED' | 'FAILED';
}

/**
 * Centralized Audit Logging Service for Administrative Operations
 */
export async function recordAuditLog(entry: AuditLogEntry): Promise<void> {
  const timestamp = new Date().toISOString();
  const logRecord = {
    ...entry,
    created_at: timestamp,
    status: entry.status || 'SUCCESS',
  };

  try {
    // 1. Attempt database persistence to audit_logs table
    const { error } = await supabase.from('audit_logs').insert([logRecord]);
    if (error) {
      // Non-blocking fallback to structured server log
      console.log(`[AUDIT LOG ${logRecord.status}] ${logRecord.action_type} on ${logRecord.target_resource}:`, JSON.stringify(logRecord));
    }
  } catch (err) {
    console.log(`[AUDIT LOG ${logRecord.status}] ${logRecord.action_type} on ${logRecord.target_resource}:`, JSON.stringify(logRecord));
  }
}
