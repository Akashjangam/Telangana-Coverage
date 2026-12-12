-- Phase 1 Alignment Migration 000012: Align all 10 required categories (bilingual, idempotent)
-- Required categories:
--   1. Politics (politics — రాజకీయాలు)
--   2. Crime (crime — క్రైమ్)
--   3. Education (education — విద్య)
--   4. Jobs (jobs — ఉద్యోగాలు)
--   5. Agriculture (agriculture — వ్యవసాయం)
--   6. Business (business — వ్యాపారం)
--   7. Sports (sports — క్రీడలు)
--   8. Entertainment (entertainment — వినోదం)
--   9. Technology (technology — టెక్నాలజీ)
--  10. Local News (local-news — స్థానిక వార్తలు)

DO $$
DECLARE
  v_cinema_id uuid;
  v_entertainment_id uuid;
  v_edu_jobs_id uuid;
  v_education_id uuid;
  v_gov_jobs_id uuid;
  v_jobs_id uuid;
BEGIN
  -- 1. Migrate legacy 'cinema' category cleanly into 'entertainment'
  SELECT id INTO v_cinema_id FROM public.categories WHERE slug = 'cinema';
  SELECT id INTO v_entertainment_id FROM public.categories WHERE slug = 'entertainment';

  IF v_cinema_id IS NOT NULL AND v_entertainment_id IS NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.categories WHERE name_en = 'Entertainment' AND id <> v_cinema_id
    ) THEN
      UPDATE public.categories
      SET
        slug = 'entertainment',
        name_en = 'Entertainment',
        name_te = 'వినోదం',
        description_en = 'Cinema, Tollywood, cultural events, interviews, and entertainment news.',
        description_te = 'సినిమా, టాలీవుడ్, సాంస్కృతిక కార్యక్రమాలు, ఇంటర్వ్యూలు మరియు వినోద వార్తలు.',
        is_active = true
      WHERE id = v_cinema_id;
    END IF;
  ELSIF v_cinema_id IS NOT NULL AND v_entertainment_id IS NOT NULL THEN
    UPDATE public.articles
    SET category_id = v_entertainment_id
    WHERE category_id = v_cinema_id;

    UPDATE public.categories
    SET is_active = false
    WHERE id = v_cinema_id;
  END IF;

  -- 2. Migrate legacy 'education-jobs' category cleanly into 'education'
  SELECT id INTO v_edu_jobs_id FROM public.categories WHERE slug = 'education-jobs';
  SELECT id INTO v_education_id FROM public.categories WHERE slug = 'education';

  IF v_edu_jobs_id IS NOT NULL AND v_education_id IS NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.categories WHERE name_en = 'Education' AND id <> v_edu_jobs_id
    ) THEN
      UPDATE public.categories
      SET
        slug = 'education',
        name_en = 'Education',
        name_te = 'విద్య',
        description_en = 'Schools, universities, board exams, scholarships, and academic news.',
        description_te = 'పాఠశాలలు, విశ్వవిద్యాలయాలు, పరీక్షలు, ఉపకారవేతనాలు మరియు విద్యా వార్తలు.',
        is_active = true
      WHERE id = v_edu_jobs_id;
    END IF;
  ELSIF v_edu_jobs_id IS NOT NULL AND v_education_id IS NOT NULL THEN
    UPDATE public.articles
    SET category_id = v_education_id
    WHERE category_id = v_edu_jobs_id;

    UPDATE public.categories
    SET is_active = false
    WHERE id = v_edu_jobs_id;
  END IF;

  -- 3. Migrate legacy 'government-jobs' category cleanly into 'jobs'
  SELECT id INTO v_gov_jobs_id FROM public.categories WHERE slug = 'government-jobs';
  SELECT id INTO v_jobs_id FROM public.categories WHERE slug = 'jobs';

  IF v_gov_jobs_id IS NOT NULL AND v_jobs_id IS NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.categories WHERE name_en = 'Jobs' AND id <> v_gov_jobs_id
    ) THEN
      UPDATE public.categories
      SET
        slug = 'jobs',
        name_en = 'Jobs',
        name_te = 'ఉద్యోగాలు',
        description_en = 'Government job notifications, recruitment drives, TSPSC updates, and career opportunities.',
        description_te = 'ప్రభుత్వ ఉద్యోగ ప్రకటనలు, నియామకాలు, టీఎస్‌పీఎస్‌సీ అప్‌డేట్స్ మరియు ఉపాధి అవకాశాలు.',
        is_active = true
      WHERE id = v_gov_jobs_id;
    END IF;
  ELSIF v_gov_jobs_id IS NOT NULL AND v_jobs_id IS NOT NULL THEN
    UPDATE public.articles
    SET category_id = v_jobs_id
    WHERE category_id = v_gov_jobs_id;

    UPDATE public.categories
    SET is_active = false
    WHERE id = v_gov_jobs_id;
  END IF;
END $$;

INSERT INTO public.categories (
  name_en,
  name_te,
  slug,
  description_en,
  description_te,
  display_order,
  is_active
)
VALUES
  ('Telangana', 'తెలంగాణ', 'telangana', 'Statewide news, governance, and public affairs across Telangana.', 'తెలంగాణ రాష్ట్రవ్యాప్త వార్తలు, పాలన మరియు ప్రజా వ్యవహారాలు.', 1, true),
  ('Local News', 'స్థానిక వార్తలు', 'local-news', 'Town, mandal, municipal, and hyper-local community dispatches across Telangana.', 'పట్టణ, మండల, మున్సిపల్ మరియు స్థానిక ప్రజా సమస్యల వార్తలు.', 2, true),
  ('Politics', 'రాజకీయాలు', 'politics', 'Political developments, legislative sessions, and party updates.', 'రాజకీయ పరిణామాలు, అసెంబ్లీ సమావేశాలు మరియు పార్టీ వార్తలు.', 3, true),
  ('Crime', 'క్రైమ్', 'crime', 'Law and order, police investigations, and public safety reports.', 'శాంతిభద్రతలు, పోలీసు దర్యాప్తులు మరియు ప్రజా భద్రత వార్తలు.', 4, true),
  ('Education', 'విద్య', 'education', 'Schools, universities, board exams, scholarships, and academic news.', 'పాఠశాలలు, విశ్వవిద్యాలయాలు, పరీక్షలు, ఉపకారవేతనాలు మరియు విద్యా వార్తలు.', 5, true),
  ('Jobs', 'ఉద్యోగాలు', 'jobs', 'Government job notifications, recruitment drives, TSPSC updates, and career opportunities.', 'ప్రభుత్వ ఉద్యోగ ప్రకటనలు, నియామకాలు, టీఎస్‌పీఎస్‌సీ అప్‌డేట్స్ మరియు ఉపాధి అవకాశాలు.', 6, true),
  ('Agriculture', 'వ్యవసాయం', 'agriculture', 'Farming, irrigation projects, crop prices, and rural welfare.', 'వ్యవసాయం, సాగునీటి ప్రాజెక్టులు, పంట ధరలు మరియు గ్రామీణ సంక్షేమం.', 7, true),
  ('Business', 'వ్యాపారం', 'business', 'Economy, startups, markets, and industrial growth in Telangana.', 'ఆర్థిక వ్యవస్థ, స్టార్టప్‌లు, మార్కెట్లు మరియు పారిశ్రామిక ప్రగతి.', 8, true),
  ('Sports', 'క్రీడలు', 'sports', 'Cricket, athletics, local tournaments, and national sports coverage.', 'క్రికెట్, అథ్లెటిక్స్, స్థానిక టోర్నమెంట్లు మరియు జాతీయ క్రీడా వార్తలు.', 9, true),
  ('Entertainment', 'వినోదం', 'entertainment', 'Cinema, Tollywood, cultural events, interviews, and entertainment news.', 'సినిమా, టాలీవుడ్, సాంస్కృతిక కార్యక్రమాలు, ఇంటర్వ్యూలు మరియు వినోద వార్తలు.', 10, true),
  ('Technology', 'టెక్నాలజీ', 'technology', 'IT corridor, AI, gadgets, digital innovation, and cybersecurity.', 'ఐటీ కారిడార్, ఏఐ, గ్యాడ్జెట్లు, డిజిటల్ ఆవిష్కరణలు మరియు సైబర్ భద్రత.', 11, true),
  ('Hyderabad', 'హైదరాబాద్', 'hyderabad', 'Greater Hyderabad civic updates, infrastructure, and city life.', 'గ్రేటర్ హైదరాబాద్ నగర వార్తలు, మౌలిక సదుపాయాలు మరియు నగర జీవనం.', 12, true),
  ('Districts', 'జిల్లాలు', 'districts', 'Ground reports from all 33 districts of Telangana.', 'తెలంగాణలోని 33 జిల్లాల నుండి క్షేత్రస్థాయి వార్తలు.', 13, true),
  ('National', 'జాతీయం', 'national', 'Major national news, policy decisions, and Parliament updates.', 'ప్రధాన జాతీయ వార్తలు, విధాన నిర్ణయాలు మరియు పార్లమెంట్ సమాచారం.', 14, true),
  ('International', 'అంతర్జాతీయం', 'international', 'Global affairs, diaspora stories, and world headlines.', 'అంతర్జాతీయ వ్యవహారాలు, ప్రవాస భారతీయుల వార్తలు మరియు ప్రపంచ విశేషాలు.', 15, true)
ON CONFLICT (slug) DO UPDATE SET
  name_en = EXCLUDED.name_en,
  name_te = EXCLUDED.name_te,
  description_en = EXCLUDED.description_en,
  description_te = EXCLUDED.description_te,
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active;
