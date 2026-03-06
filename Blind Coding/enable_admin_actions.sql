-- Allow anonymous delete on rounds (for admin panel)
create policy "Public delete rounds"
on public.rounds for delete
to anon
using (true);

-- Allow anonymous update on rounds (if not already fully covered)
-- The prev script had "Public update rounds" for UPDATE using (true), so that should be fine.
-- But let's double check by not failing if it exists.
-- (Supabase SQL editor handles existing policies gracefully usually or throws, but we assume it's additive).

-- Allow anonymous delete on scores (for Reset Leaderboard button)
create policy "Public delete scores"
on public.scores for delete
to anon
using (true);

-- Ensure update policy covers all columns (target_text) for rounds
-- (The update policy usually allows all columns unless restricted)
