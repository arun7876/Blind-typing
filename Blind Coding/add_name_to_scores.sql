-- Add player_name column to scores table
alter table public.scores add column if not exists player_name text;

-- Optional: Update existing records to have a default name (derived from email) if needed
-- update public.scores set player_name = split_part(player_email, '@', 1) where player_name is null;
