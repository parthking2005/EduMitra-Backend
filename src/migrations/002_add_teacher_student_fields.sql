-- Migration: Add phone, standard, subjects fields for teachers and phone, standard for students
-- Also add 'teacher' role to users table

-- Add 'teacher' role to users table role check constraint
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE public.users ADD CONSTRAINT users_role_check CHECK (role IN ('owner', 'staff', 'admin', 'teacher'));

-- Add phone, standard, and subjects fields to users table (for teachers)
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS standard text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subjects text[];

-- Add phone and standard fields to students table
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS standard text;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_users_phone ON public.users(phone);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_students_phone ON public.students(phone);
CREATE INDEX IF NOT EXISTS idx_students_standard ON public.students(standard);

