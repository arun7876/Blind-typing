-- PATCH: Allow Score Inserts for All Users (Anonymous & Authenticated)
-- Run this in your Supabase SQL Editor to fix the "new row violates row-level security policy" error.

-- 1. Drop existing policy if it exists (to avoid conflicts/duplicates)
drop policy if exists "Public insert scores" on public.scores;
drop policy if exists "Enable insert for all users" on public.scores;

-- 2. Create the policy to allow INSERT for everyone
create policy "Enable insert for all users"
on public.scores
for insert
to anon, authenticated
with check (true);

-- 3. Ensure RLS is enabled (just in case)
alter table public.scores enable row level security;
