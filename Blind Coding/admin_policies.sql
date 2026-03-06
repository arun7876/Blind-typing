-- 1. Add duration column to rounds (Default 60 seconds)
ALTER TABLE public.rounds 
ADD COLUMN IF NOT EXISTS duration integer DEFAULT 60;

-- 2. Revoke Public Read Access to Scores
-- First, drop the existing policy if it exists (names might vary, check your dashboard if this fails)
DROP POLICY IF EXISTS "Public read scores" ON public.scores;

-- 3. Create Policy: Only authenticated users (Admins) can SELECT/READ scores
CREATE POLICY " authenticated read scores"
ON public.scores
FOR SELECT
TO authenticated
USING (true);

-- 4. Create Policy: Only authenticated users can DELETE scores
CREATE POLICY "Authenticated delete scores"
ON public.scores
FOR DELETE
TO authenticated
USING (true);

-- 5. Create Policy: Only authenticated users can UPDATE rounds (Active/Inactive, Text, Duration)
-- (Dropping potentially loose policies first if you want strict security, but adding this one ensures auth users can do it)
CREATE POLICY "Authenticated update rounds"
ON public.rounds
FOR UPDATE
TO authenticated
USING (true);

-- 6. Ensure Public (Anon) can still INSERT scores
-- (This usually exists, but ensuring it)
-- CREATE POLICY "Public insert scores" ON public.scores FOR INSERT TO anon WITH CHECK (true);
-- Note: If you already have "Public insert scores", you don't need to re-run it.

-- 7. Ensure Public (Anon) can still READ rounds (to get text/duration)
-- (This usually exists)
-- CREATE POLICY "Public read rounds" ON public.rounds FOR SELECT TO anon USING (true);
