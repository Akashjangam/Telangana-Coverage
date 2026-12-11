-- Phase 1 Migration 000004: Helper Functions and Strict RLS Policies on All 14 Tables

-- Role helper functions (SECURITY DEFINER to avoid recursive RLS checks on profiles)
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'owner'
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_reporter()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'reporter'
      AND is_active = true
  );
$$;

-- Defense-in-depth trigger preventing non-owners from escalating role or activation status
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_owner() THEN
    IF NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Only an owner can modify user role or active status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER guard_profile_privilege_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- Enable RLS on all 14 tables
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_streams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.breaking_news ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advertisements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 1. districts
CREATE POLICY "Public can read active districts"
  ON public.districts FOR SELECT
  USING (is_active = true);

CREATE POLICY "Owners can manage districts"
  ON public.districts FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 2. categories
CREATE POLICY "Public can read active categories"
  ON public.categories FOR SELECT
  USING (is_active = true);

CREATE POLICY "Owners can manage categories"
  ON public.categories FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 3. profiles
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Users can update own non-privileged profile fields"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
    AND is_active = (SELECT p.is_active FROM public.profiles p WHERE p.id = auth.uid())
  );

CREATE POLICY "Owners can manage all profiles"
  ON public.profiles FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 4. media
CREATE POLICY "Public can read media"
  ON public.media FOR SELECT
  USING (true);

CREATE POLICY "Active reporters can upload media"
  ON public.media FOR INSERT
  WITH CHECK (
    public.is_active_reporter()
    AND uploader_id = auth.uid()
  );

CREATE POLICY "Active reporters can delete own media"
  ON public.media FOR DELETE
  USING (
    public.is_active_reporter()
    AND uploader_id = auth.uid()
  );

CREATE POLICY "Owners can manage all media"
  ON public.media FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 5. articles (Reporters cannot approve or publish; only owners can publish)
CREATE POLICY "Public can read published articles"
  ON public.articles FOR SELECT
  USING (status = 'published');

CREATE POLICY "Active reporters can read own articles"
  ON public.articles FOR SELECT
  USING (
    public.is_active_reporter()
    AND author_id = auth.uid()
  );

CREATE POLICY "Active reporters can create drafts or submit for review"
  ON public.articles FOR INSERT
  WITH CHECK (
    public.is_active_reporter()
    AND author_id = auth.uid()
    AND status IN ('draft', 'pending_review')
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND published_by IS NULL
    AND published_at IS NULL
  );

CREATE POLICY "Active reporters can update own editable articles without publishing"
  ON public.articles FOR UPDATE
  USING (
    public.is_active_reporter()
    AND author_id = auth.uid()
    AND status IN ('draft', 'changes_requested')
  )
  WITH CHECK (
    public.is_active_reporter()
    AND author_id = auth.uid()
    AND status IN ('draft', 'pending_review', 'changes_requested')
    AND published_by IS NULL
    AND published_at IS NULL
  );

CREATE POLICY "Active reporters can delete own drafts"
  ON public.articles FOR DELETE
  USING (
    public.is_active_reporter()
    AND author_id = auth.uid()
    AND status = 'draft'
  );

CREATE POLICY "Owners can manage all articles"
  ON public.articles FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 6. article_translations
CREATE POLICY "Public can read translations of published articles"
  ON public.article_translations FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.articles a
      WHERE a.id = article_id
        AND a.status = 'published'
    )
  );

CREATE POLICY "Active reporters can read translations of own articles"
  ON public.article_translations FOR SELECT
  USING (
    public.is_active_reporter()
    AND EXISTS (
      SELECT 1
      FROM public.articles a
      WHERE a.id = article_id
        AND a.author_id = auth.uid()
    )
  );

CREATE POLICY "Active reporters can insert translations for own editable articles"
  ON public.article_translations FOR INSERT
  WITH CHECK (
    public.is_active_reporter()
    AND EXISTS (
      SELECT 1
      FROM public.articles a
      WHERE a.id = article_id
        AND a.author_id = auth.uid()
        AND a.status IN ('draft', 'changes_requested')
    )
  );

CREATE POLICY "Active reporters can update translations for own editable articles"
  ON public.article_translations FOR UPDATE
  USING (
    public.is_active_reporter()
    AND EXISTS (
      SELECT 1
      FROM public.articles a
      WHERE a.id = article_id
        AND a.author_id = auth.uid()
        AND a.status IN ('draft', 'changes_requested')
    )
  )
  WITH CHECK (
    public.is_active_reporter()
    AND EXISTS (
      SELECT 1
      FROM public.articles a
      WHERE a.id = article_id
        AND a.author_id = auth.uid()
        AND a.status IN ('draft', 'changes_requested')
    )
  );

CREATE POLICY "Owners can manage all article translations"
  ON public.article_translations FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 7. article_reviews
CREATE POLICY "Active reporters can read reviews on own articles"
  ON public.article_reviews FOR SELECT
  USING (
    public.is_active_reporter()
    AND EXISTS (
      SELECT 1
      FROM public.articles a
      WHERE a.id = article_id
        AND a.author_id = auth.uid()
    )
  );

CREATE POLICY "Owners can manage all article reviews"
  ON public.article_reviews FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 8. videos
CREATE POLICY "Public can read published videos"
  ON public.videos FOR SELECT
  USING (is_published = true);

CREATE POLICY "Owners can manage videos"
  ON public.videos FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 9. live_streams
CREATE POLICY "Public can read active live streams"
  ON public.live_streams FOR SELECT
  USING (is_live = true);

CREATE POLICY "Owners can manage live streams"
  ON public.live_streams FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 10. breaking_news
CREATE POLICY "Public can read active breaking news"
  ON public.breaking_news FOR SELECT
  USING (
    is_active = true
    AND (expires_at IS NULL OR expires_at > timezone('utc', now()))
  );

CREATE POLICY "Owners can manage breaking news"
  ON public.breaking_news FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 11. advertisements
CREATE POLICY "Public can read active advertisements"
  ON public.advertisements FOR SELECT
  USING (
    is_active = true
    AND (starts_at IS NULL OR starts_at <= timezone('utc', now()))
    AND (ends_at IS NULL OR ends_at >= timezone('utc', now()))
  );

CREATE POLICY "Owners can manage advertisements"
  ON public.advertisements FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 12. notifications
CREATE POLICY "Users can read own notifications"
  ON public.notifications FOR SELECT
  USING (recipient_id = auth.uid());

CREATE POLICY "Users can mark own notifications read"
  ON public.notifications FOR UPDATE
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

CREATE POLICY "Owners can manage all notifications"
  ON public.notifications FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 13. feedback
CREATE POLICY "Public can submit feedback"
  ON public.feedback FOR INSERT
  WITH CHECK (
    is_resolved = false
    AND resolved_by IS NULL
    AND resolved_at IS NULL
  );

CREATE POLICY "Owners can manage feedback"
  ON public.feedback FOR SELECT
  USING (public.is_owner());

CREATE POLICY "Owners can update feedback"
  ON public.feedback FOR UPDATE
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

CREATE POLICY "Owners can delete feedback"
  ON public.feedback FOR DELETE
  USING (public.is_owner());

-- 14. audit_logs
CREATE POLICY "Owners can read audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_owner());

CREATE POLICY "Owners can insert audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (public.is_owner());
