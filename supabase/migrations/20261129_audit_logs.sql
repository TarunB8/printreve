-- PrintReve Phase 8: Immutable Administrative Audit Log Schema
-- Created: 2026-11-29

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    actor_email TEXT,
    action_type TEXT NOT NULL,
    target_resource TEXT NOT NULL,
    target_id TEXT,
    ip_address TEXT,
    user_agent TEXT,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Security Policy: Administrators and Super Administrators can view audit logs
CREATE POLICY "Admins can view audit logs"
    ON public.audit_logs
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role IN ('admin', 'super_admin')
        )
    );

-- Security Policy: Service role or server-side functions can insert audit records
CREATE POLICY "Allow server-side audit insertions"
    ON public.audit_logs
    FOR INSERT
    TO authenticated, anon
    WITH CHECK (true);

-- Prevent unauthorized updates or deletions (Audit log immutability)
CREATE POLICY "Prevent updates to audit logs"
    ON public.audit_logs
    FOR UPDATE
    USING (false);

CREATE POLICY "Prevent deletions to audit logs"
    ON public.audit_logs
    FOR DELETE
    USING (false);

-- Index for rapid query by actor, target, action, and timestamp
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON public.audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON public.audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON public.audit_logs(target_resource, target_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action_type);
