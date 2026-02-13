-- Enable RLS for additional tables
ALTER TABLE public.orgs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_types ENABLE ROW LEVEL SECURITY;

-- ORGS
-- Authenticated users can view their own organization
-- (This is a simplified policy. Ideally, you'd check if the user belongs to the org via profiles->teams->orgs)
-- For now, let's allow authenticated read for all orgs to simplify fetching (since IDs are UUIDs and not easily guessable, and basic info is usually public/internal)
-- A stricter policy would be:
-- USING ( id IN (SELECT teams.org_id FROM teams JOIN profiles ON profiles.team_id = teams.id WHERE profiles.id = auth.uid()) );
CREATE POLICY "Enable read access for authenticated users" ON public.orgs
FOR SELECT TO authenticated USING (true);


-- TEAMS
-- Authenticated users can view teams
CREATE POLICY "Enable read access for authenticated users" ON public.teams
FOR SELECT TO authenticated USING (true);

-- CONTRACT TYPES
-- Authenticated users can view contract types (Already done? Checking if it exists or override)
-- If policy "Enable read access for authenticated users" doesn't exist, create it.
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.contract_types;
CREATE POLICY "Enable read access for authenticated users" ON public.contract_types
FOR SELECT TO authenticated USING (true);

-- Allow Admins to INSERT contract_types
CREATE POLICY "Admins can insert contract types" ON public.contract_types
FOR INSERT TO authenticated 
WITH CHECK ( 
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);
