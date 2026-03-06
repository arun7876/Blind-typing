-- PATCH: Fix Admin RLS Policies for 'rounds' table
-- Paste this into your Supabase SQL Editor and run it.

-- 1. Allow authenticated users (Admins) to INSERT new rounds
CREATE POLICY "Authenticated insert rounds"
ON public.rounds
FOR INSERT
TO authenticated
WITH CHECK (true);

-- 2. Allow authenticated users (Admins) to DELETE rounds
CREATE POLICY "Authenticated delete rounds"
ON public.rounds
FOR DELETE
TO authenticated
USING (true);

-- Note: The UPDATE policy for authenticated users was already present in 'admin_policies.sql'
-- as: CREATE POLICY "Authenticated update rounds" ON public.rounds FOR UPDATE TO authenticated USING (true);
