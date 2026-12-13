-- Add designation column to public.profiles and expose it safely via get_public_author_bylines

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS designation text;

DROP FUNCTION IF EXISTS public.get_public_author_bylines(uuid[]);

CREATE FUNCTION public.get_public_author_bylines(p_author_ids uuid[])
RETURNS TABLE (
  id uuid,
  full_name text,
  full_name_te text,
  designation text,
  avatar_url text,
  role public.user_role,
  bio text,
  assigned_district_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    p.full_name,
    p.full_name_te,
    p.designation,
    p.avatar_url,
    p.role,
    p.bio,
    p.assigned_district_id
  FROM public.profiles p
  WHERE p.id = ANY(p_author_ids);
$$;

GRANT EXECUTE ON FUNCTION public.get_public_author_bylines(uuid[]) TO anon, authenticated;
