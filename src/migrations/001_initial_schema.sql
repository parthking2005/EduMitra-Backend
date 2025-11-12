-- Create meta schema
CREATE SCHEMA IF NOT EXISTS meta;

-- Create vector extension
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;

-- Create migrations table
CREATE TABLE IF NOT EXISTS meta.migrations (
    version text NOT NULL PRIMARY KEY,
    name text,
    applied_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Create users table
CREATE TABLE IF NOT EXISTS public.users (
    id bigint NOT NULL PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    name text NOT NULL,
    email text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    role text NOT NULL CHECK (role IN ('owner', 'staff', 'admin')),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Create batches table
CREATE TABLE IF NOT EXISTS public.batches (
    id bigint NOT NULL PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    name text NOT NULL,
    subject text NOT NULL,
    teacher_name text NOT NULL,
    user_id bigint REFERENCES public.users(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Create students table
CREATE TABLE IF NOT EXISTS public.students (
    id bigint NOT NULL PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    name text NOT NULL,
    parent_name text NOT NULL,
    parent_phone text NOT NULL,
    email text NOT NULL,
    batch_id bigint REFERENCES public.batches(id) ON DELETE CASCADE,
    fee_amount numeric NOT NULL,
    fee_due_date date NOT NULL,
    joining_date date NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Create attendance table
CREATE TABLE IF NOT EXISTS public.attendance (
    id bigint NOT NULL PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    batch_id bigint REFERENCES public.batches(id) ON DELETE CASCADE,
    student_id bigint REFERENCES public.students(id) ON DELETE CASCADE,
    date date NOT NULL,
    status text NOT NULL CHECK (status IN ('present', 'absent')),
    created_at timestamp with time zone DEFAULT now()
);

-- Create fees table
CREATE TABLE IF NOT EXISTS public.fees (
    id bigint NOT NULL PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    student_id bigint REFERENCES public.students(id) ON DELETE CASCADE,
    amount numeric NOT NULL,
    due_date date NOT NULL,
    paid_on date,
    status text NOT NULL CHECK (status IN ('pending', 'paid', 'overdue')),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Create tests table
CREATE TABLE IF NOT EXISTS public.tests (
    id bigint NOT NULL PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    batch_id bigint REFERENCES public.batches(id) ON DELETE CASCADE,
    title text NOT NULL,
    date date NOT NULL,
    total_marks numeric NOT NULL
);

-- Create test_results table
CREATE TABLE IF NOT EXISTS public.test_results (
    id bigint NOT NULL PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    test_id bigint REFERENCES public.tests(id) ON DELETE CASCADE,
    student_id bigint REFERENCES public.students(id) ON DELETE CASCADE,
    marks_obtained numeric NOT NULL
);

-- Create homework_announcements table
CREATE TABLE IF NOT EXISTS public.homework_announcements (
    id bigint NOT NULL PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    batch_id bigint REFERENCES public.batches(id) ON DELETE CASCADE,
    title text NOT NULL,
    description text NOT NULL,
    sent_on timestamp with time zone DEFAULT now(),
    created_by bigint REFERENCES public.users(id) ON DELETE CASCADE
);

-- Create embeddings table
CREATE TABLE IF NOT EXISTS meta.embeddings (
    id bigint NOT NULL PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    content text NOT NULL,
    embedding public.vector(384) NOT NULL
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_batch_id ON public.students(batch_id);
CREATE INDEX IF NOT EXISTS idx_batch_id_attendance ON public.attendance(batch_id);
CREATE INDEX IF NOT EXISTS idx_batch_id_homework ON public.homework_announcements(batch_id);
CREATE INDEX IF NOT EXISTS idx_batch_id_tests ON public.tests(batch_id);
CREATE INDEX IF NOT EXISTS idx_student_id ON public.fees(student_id);
CREATE INDEX IF NOT EXISTS idx_student_id_attendance ON public.attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_student_id_test_results ON public.test_results(student_id);
CREATE INDEX IF NOT EXISTS idx_test_id ON public.test_results(test_id);

-- Create student_summary view
CREATE OR REPLACE VIEW public.student_summary AS
SELECT 
    s.id AS student_id,
    s.name AS student_name,
    SUM(f.amount) AS total_fees,
    SUM(CASE WHEN f.status = 'paid' THEN f.amount ELSE 0 END) AS paid_amount,
    SUM(CASE WHEN f.status = 'pending' THEN f.amount ELSE 0 END) AS pending_amount,
    ROUND((100.0 * SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END)::numeric) / NULLIF(COUNT(a.id), 0)::numeric, 2) AS attendance_percentage,
    COALESCE(MAX(tr.marks_obtained), 0) AS latest_test_score
FROM public.students s
LEFT JOIN public.fees f ON s.id = f.student_id
LEFT JOIN public.attendance a ON s.id = a.student_id
LEFT JOIN public.test_results tr ON s.id = tr.student_id
GROUP BY s.id, s.name;

