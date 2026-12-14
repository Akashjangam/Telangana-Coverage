export interface DistrictFallbackItem {
  slug: string;
  name_te: string;
  name_en: string;
  region: string;
}

export const TELANGANA_DISTRICTS: ReadonlyArray<DistrictFallbackItem> = [
  { slug: "adilabad", name_te: "ఆదిలాబాద్", name_en: "Adilabad", region: "North Telangana" },
  { slug: "bhadradri-kothagudem", name_te: "భద్రాద్రి కొత్తగూడెం", name_en: "Bhadradri Kothagudem", region: "East Telangana" },
  { slug: "hanumakonda", name_te: "హనుమకొండ", name_en: "Hanumakonda", region: "Central Telangana" },
  { slug: "hyderabad", name_te: "హైదరాబాద్", name_en: "Hyderabad", region: "Greater Hyderabad" },
  { slug: "jagtial", name_te: "జగిత్యాల", name_en: "Jagtial", region: "North Telangana" },
  { slug: "jangaon", name_te: "జనగామ", name_en: "Jangaon", region: "Central Telangana" },
  { slug: "jayashankar-bhupalpally", name_te: "జయశంకర్ భూపాలపల్లి", name_en: "Jayashankar Bhupalpally", region: "East Telangana" },
  { slug: "jogulamba-gadwal", name_te: "జోగులాంబ గద్వాల్", name_en: "Jogulamba Gadwal", region: "South Telangana" },
  { slug: "kamareddy", name_te: "కామారెడ్డి", name_en: "Kamareddy", region: "North Telangana" },
  { slug: "karimnagar", name_te: "కరీంనగర్", name_en: "Karimnagar", region: "North Telangana" },
  { slug: "khammam", name_te: "ఖమ్మం", name_en: "Khammam", region: "East Telangana" },
  { slug: "komaram-bheem-asifabad", name_te: "కొమరం భీమ్ ఆసిఫాబాద్", name_en: "Komaram Bheem Asifabad", region: "North Telangana" },
  { slug: "mahabubabad", name_te: "మహబూబాబాద్", name_en: "Mahabubabad", region: "East Telangana" },
  { slug: "mahabubnagar", name_te: "మహబూబ్‌నగర్", name_en: "Mahabubnagar", region: "South Telangana" },
  { slug: "mancherial", name_te: "మంచిర్యాల", name_en: "Mancherial", region: "North Telangana" },
  { slug: "medak", name_te: "మెదక్", name_en: "Medak", region: "Central Telangana" },
  { slug: "medchal-malkajgiri", name_te: "మేడ్చల్–మల్కాజ్‌గిరి", name_en: "Medchal–Malkajgiri", region: "Greater Hyderabad" },
  { slug: "mulugu", name_te: "ములుగు", name_en: "Mulugu", region: "East Telangana" },
  { slug: "nagarkurnool", name_te: "నాగర్‌కర్నూల్", name_en: "Nagarkurnool", region: "South Telangana" },
  { slug: "nalgonda", name_te: "నల్గొండ", name_en: "Nalgonda", region: "South Telangana" },
  { slug: "narayanpet", name_te: "నారాయణపేట", name_en: "Narayanpet", region: "South Telangana" },
  { slug: "nirmal", name_te: "నిర్మల్", name_en: "Nirmal", region: "North Telangana" },
  { slug: "nizamabad", name_te: "నిజామాబాద్", name_en: "Nizamabad", region: "North Telangana" },
  { slug: "peddapalli", name_te: "పెద్దపల్లి", name_en: "Peddapalli", region: "North Telangana" },
  { slug: "rajanna-sircilla", name_te: "రాజన్న సిరిసిల్ల", name_en: "Rajanna Sircilla", region: "North Telangana" },
  { slug: "ranga-reddy", name_te: "రంగారెడ్డి", name_en: "Ranga Reddy", region: "Greater Hyderabad" },
  { slug: "sangareddy", name_te: "సంగారెడ్డి", name_en: "Sangareddy", region: "Central Telangana" },
  { slug: "siddipet", name_te: "సిద్దిపేట", name_en: "Siddipet", region: "Central Telangana" },
  { slug: "suryapet", name_te: "సూర్యాపేట", name_en: "Suryapet", region: "South Telangana" },
  { slug: "vikarabad", name_te: "వికారాబాద్", name_en: "Vikarabad", region: "South Telangana" },
  { slug: "wanaparthy", name_te: "వనపర్తి", name_en: "Wanaparthy", region: "South Telangana" },
  { slug: "warangal", name_te: "వరంగల్", name_en: "Warangal", region: "Central Telangana" },
  { slug: "yadadri-bhuvanagiri", name_te: "యాదాద్రి భువనగిరి", name_en: "Yadadri Bhuvanagiri", region: "Central Telangana" },
];

export interface CategoryFallbackItem {
  slug: string;
  name_te: string;
  name_en: string;
}

export const DEFAULT_ACTIVE_CATEGORIES: ReadonlyArray<CategoryFallbackItem> = [
  { slug: "telangana", name_te: "తెలంగాణ", name_en: "Telangana" },
  { slug: "local-news", name_te: "స్థానిక వార్తలు", name_en: "Local News" },
  { slug: "politics", name_te: "రాజకీయాలు", name_en: "Politics" },
  { slug: "crime", name_te: "క్రైమ్", name_en: "Crime" },
  { slug: "health", name_te: "ఆరోగ్యం", name_en: "Health" },
  { slug: "education", name_te: "విద్య", name_en: "Education" },
  { slug: "jobs", name_te: "ఉద్యోగాలు", name_en: "Jobs" },
  { slug: "agriculture", name_te: "వ్యవసాయం", name_en: "Agriculture" },
  { slug: "business", name_te: "వ్యాపారం", name_en: "Business" },
  { slug: "sports", name_te: "క్రీడలు", name_en: "Sports" },
  { slug: "entertainment", name_te: "వినోదం", name_en: "Entertainment" },
  { slug: "technology", name_te: "టెక్నాలజీ", name_en: "Technology" },
  { slug: "hyderabad", name_te: "హైదరాబాద్", name_en: "Hyderabad" },
  { slug: "districts", name_te: "జిల్లాలు", name_en: "Districts" },
  { slug: "national", name_te: "జాతీయం", name_en: "National" },
  { slug: "international", name_te: "అంతర్జాతీయం", name_en: "International" },
];

export const CATEGORY_FALLBACK_LABELS: Record<
  string,
  { te: string; en: string }
> = {
  telangana: { te: "తెలంగాణ", en: "Telangana" },
  "local-news": { te: "స్థానిక వార్తలు", en: "Local News" },
  politics: { te: "రాజకీయాలు", en: "Politics" },
  hyderabad: { te: "హైదరాబాద్", en: "Hyderabad" },
  districts: { te: "జిల్లాలు", en: "Districts" },
  national: { te: "జాతీయం", en: "National" },
  international: { te: "అంతర్జాతీయం", en: "International" },
  business: { te: "వ్యాపారం", en: "Business" },
  agriculture: { te: "వ్యవసాయం", en: "Agriculture" },
  "education-jobs": { te: "విద్య", en: "Education" },
  education: { te: "విద్య", en: "Education" },
  jobs: { te: "ఉద్యోగాలు", en: "Jobs" },
  "government-jobs": { te: "ఉద్యోగాలు", en: "Jobs" },
  crime: { te: "క్రైమ్", en: "Crime" },
  health: { te: "ఆరోగ్యం", en: "Health" },
  cinema: { te: "వినోదం", en: "Entertainment" },
  entertainment: { te: "వినోదం", en: "Entertainment" },
  sports: { te: "క్రీడలు", en: "Sports" },
  technology: { te: "టెక్నాలజీ", en: "Technology" },
};
