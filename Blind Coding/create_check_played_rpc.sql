-- Create a secure function to check if a user has already played
-- This bypasses RLS for the specific purpose of checking existence, returning a simple boolean.

CREATE OR REPLACE FUNCTION check_if_played(email_input text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER -- Runs with privileges of the creator (Admin)
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.scores 
    WHERE player_email = email_input
  );
END;
$$;
