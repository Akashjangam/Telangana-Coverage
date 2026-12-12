-- Phase 1 Seed Data: All 33 Telangana Districts and 15 Aligned News Categories (including all 10 required categories)

INSERT INTO public.districts (name_en, name_te, slug, region, display_order, is_active)
VALUES
  ('Adilabad', 'ఆదిలాబాద్', 'adilabad', 'North Telangana', 1, true),
  ('Bhadradri Kothagudem', 'భద్రాద్రి కొత్తగూడెం', 'bhadradri-kothagudem', 'East Telangana', 2, true),
  ('Hanumakonda', 'హనుమకొండ', 'hanumakonda', 'Central Telangana', 3, true),
  ('Hyderabad', 'హైదరాబాద్', 'hyderabad', 'Greater Hyderabad', 4, true),
  ('Jagtial', 'జగిత్యాల', 'jagtial', 'North Telangana', 5, true),
  ('Jangaon', 'జనగామ', 'jangaon', 'Central Telangana', 6, true),
  ('Jayashankar Bhupalpally', 'జయశంకర్ భూపాలపల్లి', 'jayashankar-bhupalpally', 'East Telangana', 7, true),
  ('Jogulamba Gadwal', 'జోగులాంబ గద్వాల్', 'jogulamba-gadwal', 'South Telangana', 8, true),
  ('Kamareddy', 'కామారెడ్డి', 'kamareddy', 'North Telangana', 9, true),
  ('Karimnagar', 'కరీంనగర్', 'karimnagar', 'North Telangana', 10, true),
  ('Khammam', 'ఖమ్మం', 'khammam', 'East Telangana', 11, true),
  ('Komaram Bheem Asifabad', 'కొమరం భీమ్ ఆసిఫాబాద్', 'komaram-bheem-asifabad', 'North Telangana', 12, true),
  ('Mahabubabad', 'మహబూబాబాద్', 'mahabubabad', 'East Telangana', 13, true),
  ('Mahabubnagar', 'మహబూబ్‌నగర్', 'mahabubnagar', 'South Telangana', 14, true),
  ('Mancherial', 'మంచిర్యాల', 'mancherial', 'North Telangana', 15, true),
  ('Medak', 'మెదక్', 'medak', 'Central Telangana', 16, true),
  ('Medchal–Malkajgiri', 'మేడ్చల్–మల్కాజ్‌గిరి', 'medchal-malkajgiri', 'Greater Hyderabad', 17, true),
  ('Mulugu', 'ములుగు', 'mulugu', 'East Telangana', 18, true),
  ('Nagarkurnool', 'నాగర్‌కర్నూల్', 'nagarkurnool', 'South Telangana', 19, true),
  ('Nalgonda', 'నల్గొండ', 'nalgonda', 'South Telangana', 20, true),
  ('Narayanpet', 'నారాయణపేట', 'narayanpet', 'South Telangana', 21, true),
  ('Nirmal', 'నిర్మల్', 'nirmal', 'North Telangana', 22, true),
  ('Nizamabad', 'నిజామాబాద్', 'nizamabad', 'North Telangana', 23, true),
  ('Peddapalli', 'పెద్దపల్లి', 'peddapalli', 'North Telangana', 24, true),
  ('Rajanna Sircilla', 'రాజన్న సిరిసిల్ల', 'rajanna-sircilla', 'North Telangana', 25, true),
  ('Ranga Reddy', 'రంగారెడ్డి', 'ranga-reddy', 'Greater Hyderabad', 26, true),
  ('Sangareddy', 'సంగారెడ్డి', 'sangareddy', 'Central Telangana', 27, true),
  ('Siddipet', 'సిద్దిపేట', 'siddipet', 'Central Telangana', 28, true),
  ('Suryapet', 'సూర్యాపేట', 'suryapet', 'South Telangana', 29, true),
  ('Vikarabad', 'వికారాబాద్', 'vikarabad', 'South Telangana', 30, true),
  ('Wanaparthy', 'వనపర్తి', 'wanaparthy', 'South Telangana', 31, true),
  ('Warangal', 'వరంగల్', 'warangal', 'Central Telangana', 32, true),
  ('Yadadri Bhuvanagiri', 'యాదాద్రి భువనగిరి', 'yadadri-bhuvanagiri', 'Central Telangana', 33, true)
ON CONFLICT (slug) DO UPDATE SET
  name_en = EXCLUDED.name_en,
  name_te = EXCLUDED.name_te,
  region = EXCLUDED.region,
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active;

INSERT INTO public.categories (name_en, name_te, slug, description_en, description_te, display_order, is_active)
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
