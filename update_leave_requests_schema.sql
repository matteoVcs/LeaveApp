-- Refactor: Switch from is_half_day to start_period/end_period
-- This allows ranges like "Mon PM to Fri AM"

DO $$
BEGIN
    -- Drop old columns if they exist (cleanup)
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_requests' AND column_name = 'is_half_day') THEN
        ALTER TABLE public.leave_requests DROP COLUMN is_half_day;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_requests' AND column_name = 'period') THEN
        ALTER TABLE public.leave_requests DROP COLUMN period;
    END IF;

    -- Add new columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_requests' AND column_name = 'start_period') THEN
        ALTER TABLE public.leave_requests ADD COLUMN start_period text DEFAULT 'AM' CHECK (start_period IN ('AM', 'PM'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_requests' AND column_name = 'end_period') THEN
        ALTER TABLE public.leave_requests ADD COLUMN end_period text DEFAULT 'PM' CHECK (end_period IN ('AM', 'PM'));
    END IF;
END $$;
