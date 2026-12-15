-- Migration: Server-side IP-hash deduplicated article view tracking and reader analytics

CREATE TABLE IF NOT EXISTS public.article_view_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  viewer_ip_hash text NOT NULL,
  view_date date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date,
  city text,
  region text,
  country text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT article_view_events_unique_daily_ip UNIQUE (article_id, viewer_ip_hash, view_date)
);

CREATE INDEX IF NOT EXISTS idx_article_view_events_article_date
  ON public.article_view_events (article_id, view_date);

CREATE INDEX IF NOT EXISTS idx_article_view_events_view_date_desc
  ON public.article_view_events (view_date DESC);

ALTER TABLE public.article_view_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners can read article view events" ON public.article_view_events;
CREATE POLICY "Owners can read article view events"
  ON public.article_view_events
  FOR SELECT
  TO authenticated
  USING (public.is_owner());

REVOKE ALL ON TABLE public.article_view_events FROM anon;
GRANT SELECT ON TABLE public.article_view_events TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.article_view_events TO service_role;

CREATE OR REPLACE FUNCTION public.record_unique_article_view(
  p_article_id uuid,
  p_viewer_ip_hash text,
  p_city text DEFAULT NULL,
  p_region text DEFAULT NULL,
  p_country text DEFAULT NULL
)
RETURNS TABLE (views integer, counted boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inserted boolean := false;
  v_current_views integer := 0;
  v_clean_hash text := NULLIF(btrim(p_viewer_ip_hash), '');
  v_ist_date date := (now() AT TIME ZONE 'Asia/Kolkata')::date;
BEGIN
  IF p_article_id IS NULL OR v_clean_hash IS NULL THEN
    RETURN QUERY SELECT 0, false;
    RETURN;
  END IF;

  SELECT a.view_count
  INTO v_current_views
  FROM public.articles a
  WHERE a.id = p_article_id
    AND a.status = 'published';

  IF NOT FOUND THEN
    RETURN QUERY SELECT 0, false;
    RETURN;
  END IF;

  INSERT INTO public.article_view_events (
    article_id,
    viewer_ip_hash,
    view_date,
    city,
    region,
    country
  )
  VALUES (
    p_article_id,
    v_clean_hash,
    v_ist_date,
    NULLIF(left(btrim(COALESCE(p_city, '')), 120), ''),
    NULLIF(left(btrim(COALESCE(p_region, '')), 120), ''),
    NULLIF(left(btrim(COALESCE(p_country, '')), 64), '')
  )
  ON CONFLICT (article_id, viewer_ip_hash, view_date) DO NOTHING;

  v_inserted := FOUND;

  IF v_inserted THEN
    UPDATE public.articles
    SET view_count = public.articles.view_count + 1
    WHERE id = p_article_id
      AND status = 'published'
    RETURNING public.articles.view_count INTO v_current_views;
  END IF;

  RETURN QUERY SELECT COALESCE(v_current_views, 0), v_inserted;
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_unique_article_view(uuid, text, text, text, text)
  TO anon, authenticated, service_role;
