-- ==============================================================================
-- PRINTREVE: EXPAND APPAREL COLLECTIONS (QUALITY, FIT, PRINTING OPTIONS)
-- Safe, additive, idempotent migration. Preserves all existing records & RLS.
-- ==============================================================================

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'quality_level'
    ) THEN
        ALTER TABLE public.products ADD COLUMN quality_level TEXT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'fit'
    ) THEN
        ALTER TABLE public.products ADD COLUMN fit TEXT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'printing_options'
    ) THEN
        ALTER TABLE public.products ADD COLUMN printing_options TEXT[] DEFAULT '{DTF,Screen Print,Embroidery}';
    END IF;
END $$;
