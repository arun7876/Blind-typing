-- PATCH: Fix RLS Policies
-- Paste this into your Supabase SQL Editor and run it.

-- 1. Allow creating new rounds
create policy "Public insert rounds"
on public.rounds for insert
to anon
with check (true);

-- 2. Allow deleting rounds (optional, if you want to clean up)
create policy "Public delete rounds"
on public.rounds for delete
to anon
using (true);

-- 3. Allow resetting the leaderboard (deleting scores)
create policy "Public delete scores"
on public.scores for delete
to anon
using (true);
