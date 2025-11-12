-- Migration: Add notifications table for tracking all notifications sent to students

-- Create notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
    id bigint NOT NULL PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    student_id bigint REFERENCES public.students(id) ON DELETE SET NULL,
    batch_id bigint REFERENCES public.batches(id) ON DELETE SET NULL,
    phone_number text NOT NULL,
    title text NOT NULL,
    subject text,
    message text NOT NULL,
    notification_type text NOT NULL CHECK (notification_type IN ('attendance', 'homework', 'notice', 'fee', 'other')),
    status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'failed', 'pending')),
    sent_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now(),
    metadata jsonb
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_notifications_student_id ON public.notifications(student_id);
CREATE INDEX IF NOT EXISTS idx_notifications_batch_id ON public.notifications(batch_id);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON public.notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_notifications_sent_at ON public.notifications(sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON public.notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_phone ON public.notifications(phone_number);

