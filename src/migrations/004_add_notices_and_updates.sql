-- Migration: Add general notices and enhance homework/attendance tracking

-- Add type field to homework_announcements to distinguish between homework and general notices
ALTER TABLE public.homework_announcements 
ADD COLUMN IF NOT EXISTS type text DEFAULT 'homework' CHECK (type IN ('homework', 'notice'));

-- Add updated_at to homework_announcements
ALTER TABLE public.homework_announcements 
ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now();

-- Create index for type
CREATE INDEX IF NOT EXISTS idx_homework_type ON public.homework_announcements(type);
CREATE INDEX IF NOT EXISTS idx_homework_batch_type ON public.homework_announcements(batch_id, type);

-- Add index for attendance date range queries
CREATE INDEX IF NOT EXISTS idx_attendance_batch_date ON public.attendance(batch_id, date DESC);

