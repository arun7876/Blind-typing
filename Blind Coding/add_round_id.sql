-- Add round_id to scores to track which round was played
alter table public.scores add column if not exists round_id bigint references public.rounds(id);

-- Optional: Allow reading own scores for progress check (if RLS is on)
-- (We already have public read scores policy, so this is fine)
