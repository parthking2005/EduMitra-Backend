-- Migration: Add standard to batches and create batch_teachers junction table for many-to-many relationship
-- This migration:
-- 1. Adds standard column to batches table
-- 2. Creates batch_teachers junction table for many-to-many relationship between batches and teachers
-- 3. Preserves all existing fields and relationships

-- Add standard column to batches table
ALTER TABLE public.batches 
  ADD COLUMN IF NOT EXISTS standard text;

-- Create batch_teachers junction table for many-to-many relationship
CREATE TABLE IF NOT EXISTS public.batch_teachers (
    id bigint NOT NULL PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    batch_id bigint NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
    teacher_id bigint NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    UNIQUE(batch_id, teacher_id)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_batch_teachers_batch_id ON public.batch_teachers(batch_id);
CREATE INDEX IF NOT EXISTS idx_batch_teachers_teacher_id ON public.batch_teachers(teacher_id);
CREATE INDEX IF NOT EXISTS idx_batches_standard ON public.batches(standard);

