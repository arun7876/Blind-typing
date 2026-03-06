-- PATCH: Allow Admins to Read Rounds
-- Paste this into your Supabase SQL Editor and run it.

-- Allow authenticated users (Admins) to SELECT (view) rounds
CREATE POLICY "Authenticated read rounds"
ON public.rounds
FOR SELECT
TO authenticated
USING (true);
