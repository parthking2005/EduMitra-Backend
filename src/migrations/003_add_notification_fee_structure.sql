-- Migration: Add notification and fee structure support

-- Add last_reminded_at and semester to fees table
ALTER TABLE public.fees ADD COLUMN IF NOT EXISTS last_reminded_at timestamp with time zone;
ALTER TABLE public.fees ADD COLUMN IF NOT EXISTS semester text;

-- Create fee_structure table for standard-based fee configuration
CREATE TABLE IF NOT EXISTS public.fee_structure (
    id bigint NOT NULL PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    standard text NOT NULL,
    amount numeric NOT NULL,
    semester text NOT NULL,
    description text,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    UNIQUE(standard, semester)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_fee_structure_standard ON public.fee_structure(standard);
CREATE INDEX IF NOT EXISTS idx_fee_structure_semester ON public.fee_structure(semester);
CREATE INDEX IF NOT EXISTS idx_fees_semester ON public.fees(semester);
CREATE INDEX IF NOT EXISTS idx_fees_last_reminded ON public.fees(last_reminded_at);
CREATE INDEX IF NOT EXISTS idx_fees_status_due_date ON public.fees(status, due_date);

