-- Enable RLS on tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_balances ENABLE ROW LEVEL SECURITY;

-- PROFILES
-- Everyone can view profiles (needed for Manager to see Employee names)
CREATE POLICY "Profiles are viewable by everyone" 
ON public.profiles FOR SELECT 
USING ( true );

-- Users can update their own profile
CREATE POLICY "Users can update own profile" 
ON public.profiles FOR UPDATE 
USING ( auth.uid() = id );

-- LEAVE TYPES
-- Readable by authenticated users
CREATE POLICY "Leave types are viewable by authenticated users" 
ON public.leave_types FOR SELECT 
TO authenticated 
USING ( true );

-- LEAVE REQUESTS
-- 1. Users can view their own requests
CREATE POLICY "Users can view own requests" 
ON public.leave_requests FOR SELECT 
TO authenticated 
USING ( auth.uid() = profile_id );

-- 2. Managers can view requests of their direct reports
CREATE POLICY "Managers can view direct reports requests" 
ON public.leave_requests FOR SELECT 
TO authenticated 
USING ( 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = leave_requests.profile_id 
    AND profiles.manager_id = auth.uid()
  )
);

-- 3. Users can create their own requests
CREATE POLICY "Users can create own requests" 
ON public.leave_requests FOR INSERT 
TO authenticated 
WITH CHECK ( auth.uid() = profile_id );

-- 4. Managers can update requests (approve/deny) of their direct reports
CREATE POLICY "Managers can update direct reports requests" 
ON public.leave_requests FOR UPDATE
TO authenticated 
USING ( 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = leave_requests.profile_id 
    AND profiles.manager_id = auth.uid()
  )
);

-- LEAVE BALANCES
-- Users view own balances
CREATE POLICY "Users view own balances" 
ON public.leave_balances FOR SELECT 
USING ( auth.uid() = profile_id );
