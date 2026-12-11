-- Transactional RLS Verification Script for Telangana Coverage
-- Run in Supabase SQL Editor or psql; rolls back all test fixtures cleanly.

BEGIN;

-- 1. Seed temporary test fixtures as postgres/superuser
DO $$
DECLARE
  v_owner_id uuid := '11111111-1111-4111-8111-111111111111';
  v_reporter_id uuid := '22222222-2222-4222-8222-222222222222';
  v_category_id uuid;
  v_draft_article_id uuid := '33333333-3333-4333-8333-333333333333';
  v_pending_article_id uuid := '44444444-4444-4444-8444-444444444444';
BEGIN
  SELECT id INTO v_category_id FROM public.categories LIMIT 1;
  IF v_category_id IS NULL THEN
    INSERT INTO public.categories (name_en, name_te, slug, display_order, is_active)
    VALUES ('Test Category', 'టెస్ట్', 'test-rls-cat', 999, true)
    RETURNING id INTO v_category_id;
  END IF;

  INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
  VALUES
    (v_owner_id, 'rls-owner@telanganacoverage.local', 'hashed', now(), '{"provider":"email"}', '{"full_name":"RLS Owner"}', 'authenticated', 'authenticated'),
    (v_reporter_id, 'rls-reporter@telanganacoverage.local', 'hashed', now(), '{"provider":"email"}', '{"full_name":"RLS Reporter"}', 'authenticated', 'authenticated')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, email, full_name, role, is_active)
  VALUES
    (v_owner_id, 'rls-owner@telanganacoverage.local', 'RLS Owner', 'owner', true),
    (v_reporter_id, 'rls-reporter@telanganacoverage.local', 'RLS Reporter', 'reporter', true)
  ON CONFLICT (id) DO UPDATE SET
    role = EXCLUDED.role,
    is_active = EXCLUDED.is_active;

  INSERT INTO public.articles (id, slug, author_id, category_id, status)
  VALUES
    (v_draft_article_id, 'rls-test-draft', v_reporter_id, v_category_id, 'draft'),
    (v_pending_article_id, 'rls-test-pending', v_reporter_id, v_category_id, 'pending_review');
END $$;

-- 2. Verify (a): anon CANNOT select draft or pending_review articles
SET LOCAL ROLE anon;
DO $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.articles
  WHERE id IN ('33333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444');

  IF v_count > 0 THEN
    RAISE EXCEPTION 'RLS FAILURE: anon was able to read % non-published article(s).', v_count;
  END IF;
END $$;
RESET ROLE;

-- 3. Verify (b): authenticated reporter CANNOT publish an article or escalate own role
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);

DO $$
DECLARE
  v_blocked boolean := false;
BEGIN
  -- Attempt 1: Reporter tries to publish own draft
  BEGIN
    UPDATE public.articles
    SET status = 'published'
    WHERE id = '33333333-3333-4333-8333-333333333333';
  EXCEPTION WHEN OTHERS THEN
    v_blocked := true;
  END;

  IF NOT v_blocked THEN
    IF EXISTS (
      SELECT 1 FROM public.articles
      WHERE id = '33333333-3333-4333-8333-333333333333'
        AND status = 'published'
    ) THEN
      RAISE EXCEPTION 'RLS FAILURE: reporter was able to publish an article.';
    END IF;
  END IF;

  -- Attempt 2: Reporter tries to escalate own profile role to owner
  v_blocked := false;
  BEGIN
    UPDATE public.profiles
    SET role = 'owner'
    WHERE id = '22222222-2222-4222-8222-222222222222';
  EXCEPTION WHEN OTHERS THEN
    v_blocked := true;
  END;

  IF NOT v_blocked THEN
    IF EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = '22222222-2222-4222-8222-222222222222'
        AND role = 'owner'
    ) THEN
      RAISE EXCEPTION 'RLS FAILURE: reporter was able to escalate own role to owner.';
    END IF;
  END IF;
END $$;
RESET ROLE;

-- 4. Verify (c): authenticated owner CAN review and publish articles
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

DO $$
DECLARE
  v_published_status public.article_status;
BEGIN
  INSERT INTO public.article_reviews (article_id, reviewer_id, decision, comments)
  VALUES (
    '44444444-4444-4444-8444-444444444444',
    '11111111-1111-4111-8111-111111111111',
    'approved',
    'Verified for RLS test'
  );

  UPDATE public.articles
  SET status = 'published',
      published_by = '11111111-1111-4111-8111-111111111111',
      published_at = now()
  WHERE id = '44444444-4444-4444-8444-444444444444'
  RETURNING status INTO v_published_status;

  IF v_published_status <> 'published' THEN
    RAISE EXCEPTION 'RLS FAILURE: owner could not publish article.';
  END IF;
END $$;
RESET ROLE;

ROLLBACK;
