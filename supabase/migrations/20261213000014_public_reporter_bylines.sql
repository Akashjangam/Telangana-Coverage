-- Public read access for safe author byline metadata (no email/phone exposure)

CREATE OR REPLACE FUNCTION public.get_public_author_bylines(p_author_ids uuid[])
RETURNS TABLE (
  id uuid,
  full_name text,
  full_name_te text,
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
    p.avatar_url,
    p.role,
    p.bio,
    p.assigned_district_id
  FROM public.profiles p
  WHERE p.id = ANY(p_author_ids);
$$;

GRANT EXECUTE ON FUNCTION public.get_public_author_bylines(uuid[]) TO anon, authenticated;
