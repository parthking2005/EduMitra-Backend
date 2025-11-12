-- Migration: Remove subject from batches, add schedule fields
-- This migration:
-- 1. Removes the subject column from batches table
-- 2. Adds schedule fields: start_time, end_time, days_of_week
-- 3. Makes teacher_name nullable (since we have user_id relation)

-- Add schedule fields
ALTER TABLE public.batches 
  ADD COLUMN IF NOT EXISTS start_time time,
  ADD COLUMN IF NOT EXISTS end_time time,
  ADD COLUMN IF NOT EXISTS days_of_week text[];

-- Make teacher_name nullable (we have user_id for the relation)
ALTER TABLE public.batches 
  ALTER COLUMN teacher_name DROP NOT NULL;

-- Remove subject column (after ensuring no critical dependencies)
-- Note: This will remove all subject data. Make sure to backup if needed.
ALTER TABLE public.batches 
  DROP COLUMN IF EXISTS subject;

-- Add index for better query performance on schedule fields
CREATE INDEX IF NOT EXISTS idx_batches_user_id ON public.batches(user_id);

