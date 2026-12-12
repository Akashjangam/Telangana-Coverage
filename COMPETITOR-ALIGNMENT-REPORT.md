# Competitor Alignment & Architectural Audit Report

**Project:** `D:\telangana-coverage` (Telangana Coverage / తెలంగాణ కవరేజ్)  
**Audit Date:** 2026-12-12  
**Audit Scope:** Read-only code, schema, UI/UX, and SEO audit (zero `src/` or `supabase/` modifications performed)  
**Primary Benchmark:** `https://khammamcoverage.in/p/1-50`  
**Secondary Reference:** `https://nizamnews.in/index.html?news=1796795568352`

---

## 1. Executive Summary & Strict Verification Disclosure

### Benchmark Verification Status
- **Primary Benchmark (`https://khammamcoverage.in/p/1-50`):** Public web search (`site:khammamcoverage.in` and `"khammamcoverage.in/p/1-50"`) returned **no indexed pages or retrievable HTML/DOM content**. In strict compliance with the audit verification rule, **every visual, layout, and functional attribute of `khammamcoverage.in` is explicitly marked `NOT VERIFIED`**.
- **Secondary Reference (`https://nizamnews.in/index.html?news=1796795568352`):** Public web search returned partial structural evidence confirming:
  - Brand header (`NIZAM NEWS`) with utility links (`Home`, `About Us`, `Contact Us`, `Privacy Policy`, `Login` for Admin Dashboard).
  - Category bar featuring `Spot News (స్పాట్ న్యూస్)`, `Local News (లోకల్ న్యూస్)`, `Crime News (క్రైమ్ న్యూస్)`, `Politics (రాజకీయాలు)`, `Education (విద్య)`, and `Sports (క్రీడలు)`.
  - Prominent `"బ్రేకింగ్ / Breaking"` ticker directly beneath the navigation/category headers.
  - Footer containing `Privacy Policy`, `About Us`, `Contact Us`, copyright notice, social links (`WhatsApp`, `YouTube`, `Facebook`, `Instagram`, `X/Twitter`), and visitor tracking references.
  - All unretrieved visual/DOM details of `nizamnews.in` (exact CSS grid proportions, mobile drawer mechanics, typography weights, ad unit sizes, and article detail DOM) are explicitly marked `NOT VERIFIED`.
- **Industry Standards (Explicitly Labeled):** Where competitor specifics are `NOT VERIFIED`, comparisons reference established **Telugu Regional News Portal Industry Standards** (e.g., Eenadu, Sakshi, Andhrajyothy, Samayam Telugu, Oneindia Telugu).

### Overall Codebase Verdict
`D:\telangana-coverage` has a strong Next.js 16 + Supabase SSR/ISR foundation: bilingual `/te` and `/en` routes, 33 districts dynamically backed by Supabase, `NewsArticle` + `BreadcrumbJsonLd` structured data, privacy-enhanced `youtube-nocookie.com` embeds, CSP headers, and clean editorial workflows. However, the audit uncovered **critical taxonomy drift** against the 10 required categories, **hardcoded navigation menus** disconnected from Supabase `categories`, **missing mobile search/drawer access**, a **non-animating static breaking news bar**, **missing scheduled-publish filtering (`published_at <= now()`) on public article queries**, **unused `homepage_in_feed` ads & `view_count` trending data**, and **missing Trust/Compliance pages (`/privacy`, `/terms`)**.

---

## 2. 12-Row Feature Comparison Table

| # | Feature Area | `khammamcoverage.in` (Primary) | `nizamnews.in` (Secondary) | Telugu Regional Industry Standard | `telangana-coverage` Current State (File Evidence) | Priority |
|---|---|---|---|---|---|---|
| 1 | **Header Masthead & Dynamic Logo** | `NOT VERIFIED` | Displays `NIZAM NEWS` brand title + utility links (`Home`, `About Us`, `Contact Us`, `Privacy Policy`, `Login`) | Brand logo (image or wordmark), IST date, edition toggle, social icons, 728×90 desktop ad | Text-only masthead (`TELANGANA COVERAGE`), IST date, desktop `header_banner` ad, `SocialIconBar`; `site_settings.logo_url` is stored in DB but ignored by `src/data/site-settings.ts` and `src/components/layout/Header.tsx` | **High** |
| 2 | **Navigation Bar & Mobile Drawer** | `NOT VERIFIED` | Top utility bar + category strip (`Spot News`, `Local News`, `Crime`, `Politics`, `Education`, `Sports`) | Sticky horizontal category strip + mobile hamburger drawer with Search, Videos, District directory, Policy links | Sticky red category strip (`src/components/layout/Header.tsx`) + `DistrictBar` (`src/components/layout/DistrictBar.tsx`); `NAV_CATEGORIES` is hardcoded instead of DB-driven; **no mobile hamburger drawer**, and Search/Videos links are hidden on `<640px` (`hidden sm:inline`) | **Critical** |
| 3 | **10 Required Categories Coverage** | `NOT VERIFIED` | Verified: `Spot News`, `Local News`, `Crime News`, `Politics`, `Education`, `Sports` (`Technology`, `Jobs`, `Agriculture`, `Business`, `Entertainment` `NOT VERIFIED`) | Dedicated top-level categories for Politics, Crime, Education, Jobs, Agriculture, Business, Sports, Entertainment, Technology, Local News | **Drift found:** `supabase/seed.sql` seeds 13 categories (`education-jobs` combined, `cinema` instead of `entertainment`, **no `local-news`**, **no separate `jobs` or `education`**); `src/data/articles.ts` (`HOMEPAGE_CATEGORY_SLUGS`) omits `technology` and aliases `education` + `government-jobs` to the same `education-jobs` rows | **Critical** |
| 4 | **33 Telangana Districts Directory & Filtering** | `NOT VERIFIED` | Regional focus verified; full 33-district breakdown `NOT VERIFIED` | Dedicated 33-district strip, grouped regional directory, and per-district news feeds | **Fully backed:** All 33 districts seeded in `supabase/seed.sql`, mirrored in `src/lib/constants/telangana.ts`, queried via `src/data/taxonomy.ts`, shown in `DistrictBar.tsx`, `/[locale]/districts`, and `/[locale]/districts/[slug]`; lacks region filter tabs on `/districts` | **Low** |
| 5 | **Breaking News Ticker** | `NOT VERIFIED` | Verified: Prominent `"బ్రేకింగ్ / Breaking"` ticker directly beneath navigation/category headers | Continuous auto-scrolling ticker with live red pulse, clickable headlines, pause-on-hover, visible across site | Static `overflow-x-auto` flex strip only on homepage (`src/app/[locale]/page.tsx` lines 76–111); **no marquee/auto-scroll animation**, not shown on inner pages (`news/[slug]`, `categories/[slug]`, `districts/[slug]`) | **High** |
| 6 | **Homepage Hero, Blocks & Trending Feed** | `NOT VERIFIED` | `NOT VERIFIED` | Lead hero + supporting stories + Latest News + Most Read / Trending widget + category grid blocks | Lead + 2 supporting + 8 latest + Telangana block + Live TV + 33-district widget + category grid (`src/app/[locale]/page.tsx`); **no Trending/Most Read widget** despite `articles.view_count` existing in DB (`src/data/articles.ts` line 625); `technology` block omitted | **High** |
| 7 | **News Cards & Metadata Hierarchy** | `NOT VERIFIED` | `NOT VERIFIED` | 16:9 / 4:3 thumbnail, category pill, district tag, concise headline, relative IST timestamp, quick share | 3 clean variants (`featured`, `horizontal`, `compact`) in `src/components/news/ArticleCard.tsx`; `compact` variant renders category/district as plain `<span>` (non-clickable) and lacks breaking badge; `featured` uses `<h1>` inside card component | **Medium** |
| 8 | **Article Detail Experience** | `NOT VERIFIED` | `NOT VERIFIED` | Rich formatted body, reading time, `A-/A+` font-size toggle, author bio box, gallery lightbox, share bar, related & continuous feed | Strong SEO (`NewsArticle` JSON-LD, `hreflang`), top/bottom `ShareButtons`, `in_article` ad, gallery, `relatedArticles`, `districtArticles`, continuous feed (`src/app/[locale]/news/[slug]/page.tsx`); **missing rich text formatting, reading time, `A-/A+` font toggle, author avatar/bio rendering, and gallery lightbox** | **High** |
| 9 | **Search, Filters & Pagination** | `NOT VERIFIED` | `NOT VERIFIED` | Header search box, `/search` with keyword + category + district + date filters, numbered pagination with result counts | `Header.tsx` links `"Search"` to `/${locale}/news` instead of `/${locale}/search`; `src/app/[locale]/search/page.tsx` lacks category/district filters and `noindex` metadata; `queryPaginatedArticles` (`src/data/articles.ts`) only searches `article_translations` via `ilike` (misses district/category names) | **High** |
| 10 | **Ad Placements & Monetization Slots** | `NOT VERIFIED` | `NOT VERIFIED` | Header 728×90, mobile top/in-feed banners, sidebar 300×250, in-article, footer banner | `AdSlot.tsx` supports 10 `AdPlacement` keys (`src/data/media-ads.ts` aliases legacy + Phase 6 placements); **`homepage_in_feed` is defined in DB enum & `AdSlot` but never rendered on homepage**, and mobile (`<768px`) hides `header_banner` without a mobile banner fallback | **Medium** |
| 11 | **Videos & Live TV Performance** | `NOT VERIFIED` | `NOT VERIFIED` | Live YouTube stream + standby fallback, lazy-loaded video thumbnail cards (facade), video pagination, share bar | `/[locale]/live` (`src/app/[locale]/live/page.tsx`) works well with standby state, but lacks `ShareButtons` and `generateMetadata`; `/[locale]/videos` (`src/app/[locale]/videos/page.tsx`) embeds **up to 24 eager `<iframe>` players at once** with **no pagination** | **Medium** |
| 12 | **Footer, Social, Share & Policy Compliance** | `NOT VERIFIED` | Verified: `Privacy Policy`, `About Us`, `Contact Us`, copyright, social links (WhatsApp, YouTube, FB, IG, X), visitor tracking | Multi-column dark footer with sections, Privacy Policy, Terms, Editorial Standards, social tiles, WhatsApp/Telegram/FB/X/Copy share | `Footer.tsx` + `SocialIconBar.tsx` + `ShareButtons.tsx` work well with WhatsApp/FB/X/Telegram/Copy/Native Share; **`FOOTER_SECTIONS` is hardcoded**; **no `/privacy`, `/terms`, or `/editorial-policy` pages** | **Medium** |

---

## 3. Detailed Architectural & Code Audit (Sections 1–15)

### Section 1: Benchmark Verification Methodology & Constraints
- All claims about `khammamcoverage.in` and unretrieved aspects of `nizamnews.in` are labeled `NOT VERIFIED` rather than inferred.
- Every finding on `D:\telangana-coverage` is backed by direct file inspection across `src/app/`, `src/components/`, `src/data/`, `src/lib/`, and `supabase/`.

### Section 2: Header, Masthead, Logo & Top Utility Bar (`src/components/layout/Header.tsx`, `src/data/site-settings.ts`)
- **What works:** Compact black utility strip (`bg-tc-black`) with localized IST date (`formatIstDate`), 33-district badge, `LIVE TV` pulsing pill, and `LanguageSwitcher`. Masthead displays bilingual branding (`TELANGANA COVERAGE` / `తెలంగాణ కవరేజ్`), `SocialIconBar`, and desktop `AdSlot` (`header_banner`).
- **Gaps & bugs found:**
  1. **Broken Search link target (`Header.tsx` line 57):** `"Search"` links to `/${locale}/news` instead of `/${locale}/search`.
  2. **Unused uploaded logo (`src/data/site-settings.ts` lines 59–65, `Header.tsx` lines 91–97):** Owners can upload a brand logo via `SiteSettingsForm.tsx` (`logo_url`), and `site_settings.logo_url` exists in DB (`types/database.ts` line 65), yet `getPublicSiteSettings()` never selects `logo_url` and `Header.tsx` hardcodes text only.
  3. **No header search input:** Neither desktop nor mobile header offers a quick keyword search box.

### Section 3: Navigation Architecture & Mobile Menu/Drawer (`src/components/layout/Header.tsx`, `src/components/layout/DistrictBar.tsx`)
- **What works:** Sticky red category bar (`sticky top-0 z-40 bg-tc-red`) and horizontal scrollable `DistrictBar` (`no-scrollbar`) prevent desktop/mobile overflow.
- **Gaps & bugs found:**
  1. **Hardcoded `NAV_CATEGORIES` (`Header.tsx` lines 14–33):** Does not query Supabase `getActiveCategories()`, so category additions, renames, or `display_order` edits in `/admin/categories` are ignored in the navbar.
  2. **Mobile navigation gap (`Header.tsx` lines 56–68):** Search and Videos links use `hidden sm:inline`. There is no hamburger menu or slide-over mobile drawer giving mobile readers access to Search, Videos, About, Contact, Privacy Policy, or vertical category list.
  3. **Dual category slug mismatch:** `Header.tsx` links `/categories/education-jobs` and `/categories/cinema`, while the homepage (`src/app/[locale]/page.tsx`) links `/categories/education`, `/categories/government-jobs`, and `/categories/entertainment`.

### Section 4: Footer, Policy Links & Newsroom Portals (`src/components/layout/Footer.tsx`)
- **What works:** 4-column responsive dark footer (`bg-tc-black`) with `SocialIconBar`, bilingual sections, Media & Info links (`Latest News`, `Live TV`, `Video Gallery`, `About Us`, `Contact & Feedback`), language switcher links, and subtle staff portal links (`/reporter/login`, `/admin/login`).
- **Gaps & bugs found:**
  1. **Missing Legal & Trust Pages:** Unlike `nizamnews.in` (which exposes `Privacy Policy` in header and footer) and industry standards, `D:\telangana-coverage` has no `/[locale]/privacy`, `/[locale]/terms`, or `/[locale]/editorial-policy` routes.
  2. **Hardcoded `FOOTER_SECTIONS` (`Footer.tsx` lines 10–21):** Hardcoded to 6 slugs instead of dynamically sourced from `getActiveCategories()`.

### Section 5: SocialIconBar & ShareButtons (`src/components/shared/SocialIconBar.tsx`, `src/components/shared/ShareButtons.tsx`, `src/components/shared/social-icons.tsx`)
- **What works:** Clean outline SVG icons (`Facebook`, `Instagram`, `WhatsApp`, `X`, `YouTube`, `Telegram`), `SOCIAL_TILE_BASE_CLASSES` consistent neutral styling, `e.preventDefault()` / `e.stopPropagation()` event isolation inside card links, native Web Share API + clipboard copy fallback with `"Copied!"` badge, and graceful fallback to `/${locale}/contact` when `site_settings` social links are unconfigured.
- **Minor gaps:**
  - `SocialIconBar` uses `buildWhatsAppUrl(row.contact_phone)` (`src/data/site-settings.ts` lines 33–38) instead of a dedicated WhatsApp channel/community URL field (e.g., `whatsapp_channel_url`) in `site_settings`.
  - Article `ShareButtons` only appear on `variant="featured"` cards by default (`ArticleCard.tsx` line 24) and on the Article Detail page; `LiveTvPage` has no `ShareButtons`.

### Section 6: Breaking News Ticker (`src/app/[locale]/page.tsx`, `src/data/media-ads.ts`)
- **What works:** Placed immediately above the hero grid (`page.tsx` lines 76–111) with pulsing white dot on `tc-red` badge (`బ్రేకింగ్` / `BREAKING`) and dynamic `breaking_news` DB queries (`getActiveBreakingNews`) respecting `starts_at`, `expires_at`, and `priority`.
- **Gaps & bugs found:**
  1. **No auto-scrolling ticker animation:** Items sit in a static horizontal scroll strip (`overflow-x-auto`). Without CSS marquee animation (with pause-on-hover/focus and `prefers-reduced-motion: reduce`), items beyond the viewport width are invisible unless manually swiped.
  2. **Homepage-only visibility:** Inner pages (`/news/[slug]`, `/categories/[slug]`, `/districts/[slug]`) do not show the breaking ticker.

### Section 7: Homepage Layout, Hero Grid, Category Blocks & Trending (`src/app/[locale]/page.tsx`, `src/data/articles.ts`)
- **What works:** Clear 8/4 desktop grid (`lg:col-span-8` / `lg:col-span-4`) with Lead Story (`isLead`), 2 Supporting Stories (`isSupporting`), 8 Latest Stories, Telangana State block, right-sidebar Live TV + Top/Bottom Ads + 33-Districts card, Category-grouped 3-column grid, and 4-column Video Bulletins.
- **Gaps & bugs found:**
  1. **Missing Scheduled Publish Gate in `src/data/articles.ts`:** Public queries (`fetchHomepageDataCached`, `queryPaginatedArticles`, `fetchArticleBySlugCached`) filter `.eq("status", "published")` **without** `.lte("published_at", nowIso)` (even though `src/app/sitemap.ts` line 91 does check `.lte("published_at", nowIso)`). Future-dated published articles would appear prematurely.
  2. **No Trending / Most Read Module:** `articles.view_count` is incremented on every article view via `incrementArticleViews` RPC (`src/app/[locale]/news/[slug]/page.tsx` line 110), but **never queried or surfaced** in any public sidebar or homepage ranking block.
  3. **Missing `technology` & `local-news` blocks on Homepage:** `HOMEPAGE_CATEGORY_SLUGS` (`src/data/articles.ts` lines 54–64) has 9 keys and omits `technology` and `local-news`, while `education` and `government-jobs` collide on `education-jobs`.
  4. **Homepage fetch limit (`limit(60)` at `src/data/articles.ts` line 255):** Category blocks are sliced from the single 60-most-recent articles pool. Lower-volume categories (e.g., Sports, Business, Agriculture) will disappear from the homepage once >60 newer Politics/Telangana articles exist.

### Section 8: News Cards & Metadata Hierarchy (`src/components/news/ArticleCard.tsx`)
- **What works:** Three clean variants (`featured`, `horizontal`, `compact`), responsive mobile-first horizontal cards (thumbnail-left / headline-right from `390px+`), relative IST timestamps (`formatRelativeIstTime`), and breaking badge on `featured`.
- **Gaps & bugs found:**
  1. `variant="featured"` renders `<h1>` (`ArticleCard.tsx` line 92), coupling card layout to page heading level.
  2. `variant="compact"` renders category and district as non-interactive `<span>` tags and omits breaking badges.

### Section 9: Advertisements & Monetization Placements (`src/components/shared/AdSlot.tsx`, `src/data/media-ads.ts`)
- **What works:** Clean `AdSlot` dimensions for 10 `AdPlacement` types, `PLACEMENT_ALIASES` bridging legacy (`sidebar_top`, `sidebar_bottom`, `in_article`, `footer_banner`) and Phase 6 placements (`homepage_sidebar`, `article_sidebar`, `article_in_content`, `footer`, `homepage_in_feed`), `noopener noreferrer sponsored`, and safe URL validation.
- **Gaps & bugs found:**
  1. **`homepage_in_feed` is orphaned:** Defined in `supabase/migrations/20261211000010_phase6_extensions.sql` and `AdSlot.tsx` lines 29–34, but **never rendered** on `src/app/[locale]/page.tsx`.
  2. **Article detail uses legacy placement keys (`news/[slug]/page.tsx` lines 336, 454, 500):** Uses `sidebar_top`, `sidebar_bottom`, `in_article` (aliased to `homepage_sidebar`, `article_sidebar`, `article_in_content`). On `/news/[slug]`, `sidebar_top` aliases to `homepage_sidebar` instead of `article_sidebar`!
  3. **Empty ad slot placeholders shown publicly:** When no active ad is configured for a placement, `AdSlot` renders dashed placeholder boxes (`"Header Banner Ad Slot (728×90)"`) to public readers instead of optionally collapsing or showing a house promo/clean fallback.

### Section 10: Article Detail Page & Continuous Reading (`src/app/[locale]/news/[slug]/page.tsx`)
- **What works:** Complete SEO (`NewsArticle` JSON-LD, `BreadcrumbJsonLd`, canonical + `hreflang` alternates), bilingual `RegisterAlternateRoute`, top & bottom `ShareButtons` + `LanguageSwitcher`, `in_article` ad slot after paragraph 2, `media` photo gallery, `relatedArticles`, `districtArticles`, and continuous reading feed below the article.
- **Gaps & bugs found:**
  1. **Plain-text paragraph splitting (`line 141–144`):** `article.content.split(/\n{2,}/)` has no support for subheadings (`##`), bullet lists, blockquotes, bold emphasis, or inline links.
  2. **Fetched `author.avatar_url` unused:** `ARTICLE_SELECT` selects `author.avatar_url` (`src/data/articles.ts` line 164), yet `news/[slug]/page.tsx` only displays plain text `reporterName` and never shows an author bio card or avatar.
  3. **Missing reader ergonomics:** No estimated reading time, no `A- / A / A+` font-size adjuster for Telugu body copy, no `featuredImage` caption, and no gallery lightbox modal.

### Section 11: Pagination, Search & Discovery Filtering (`src/components/shared/Pagination.tsx`, `src/app/[locale]/search/page.tsx`, `src/app/[locale]/news/page.tsx`)
- **What works:** `Pagination.tsx` preserves query params, handles ellipsis truncation cleanly, and is wired on `/news`, `/search`, `/categories/[slug]`, and `/districts/[slug]`.
- **Gaps & bugs found:**
  1. **No Category or District filter on `/[locale]/search` or `/[locale]/news`:** Readers cannot filter search results by category or district.
  2. **No item range summary or SEO `noindex` on Search:** `/search` lacks `generateMetadata` (`robots: { index: false, follow: true }`) and result range indicator (`Showing 1–12 of N`).
  3. **Basic `ilike` search only (`src/data/articles.ts` lines 401–406):** Misses district/category names and lacks PostgreSQL `pg_trgm` / `tsvector` indexing for fast search at scale.

### Section 12: 10 Required Categories Verification (`supabase/seed.sql`, `src/data/taxonomy.ts`, `src/data/articles.ts`, `src/lib/constants/telangana.ts`)
Verification of the **10 required categories** (`Politics, Crime, Education, Jobs, Agriculture, Business, Sports, Entertainment, Technology, Local News`):

| Required Category | Seeded in `supabase/seed.sql`? | Slug in DB (`seed.sql`) | Dynamic Supabase Query? | In `Header.tsx` Nav? | On Homepage (`page.tsx`)? | Status |
|---|---|---|---|---|---|---|
| **1. Politics** | Yes | `politics` | Yes | Yes | Yes | **Verified** |
| **2. Crime** | Yes | `crime` | Yes | Yes | Yes | **Verified** |
| **3. Education** | Partial (combined) | `education-jobs` | Aliased in `articles.ts` | Combined (`education-jobs`) | Aliased (`education` -> `education-jobs`) | **Needs Split (`education`)** |
| **4. Jobs** | Partial (combined) | `education-jobs` | Aliased (`government-jobs` -> `education-jobs`; `/categories/jobs` 404s!) | Combined (`education-jobs`) | Aliased (`government-jobs`) | **Gap (`/categories/jobs` missing)** |
| **5. Agriculture** | Yes | `agriculture` | Yes | Yes | Yes | **Verified** |
| **6. Business** | Yes | `business` | Yes | Yes | Yes | **Verified** |
| **7. Sports** | Yes | `sports` | Yes | Yes | Yes | **Verified** |
| **8. Entertainment** | Slug mismatch | `cinema` | Aliased (`entertainment` -> `cinema`) | Links `/categories/cinema` | Links `/categories/entertainment` | **Mismatch (`cinema` vs `entertainment`)** |
| **9. Technology** | Yes | `technology` | Yes | Yes | **No (omitted)** | **Missing from Homepage** |
| **10. Local News** | **No** | None (`districts`/`hyderabad` only) | **No (`/categories/local-news` 404s!)** | **No** | **No** | **Critical Missing** |

- Additionally, `src/app/[locale]/category/[slug]/page.tsx` correctly redirects legacy `/category/[slug]` to `/categories/[slug]`, and `src/app/[locale]/categories/[slug]/page.tsx` queries `getCategoryBySlug(slug)` and `getPaginatedArticles({ categorySlug: slug })` dynamically from Supabase.

### Section 13: All 33 Telangana Districts Verification (`supabase/seed.sql`, `src/lib/constants/telangana.ts`, `src/data/taxonomy.ts`)
- **Verified 33/33 Districts Dynamically Backed by Supabase:**
  `Adilabad`, `Bhadradri Kothagudem`, `Hanumakonda`, `Hyderabad`, `Jagtial`, `Jangaon`, `Jayashankar Bhupalpally`, `Jogulamba Gadwal`, `Kamareddy`, `Karimnagar`, `Khammam`, `Komaram Bheem Asifabad`, `Mahabubabad`, `Mahabubnagar`, `Mancherial`, `Medak`, `Medchal–Malkajgiri`, `Mulugu`, `Nagarkurnool`, `Nalgonda`, `Narayanpet`, `Nirmal`, `Nizamabad`, `Peddapalli`, `Rajanna Sircilla`, `Ranga Reddy`, `Sangareddy`, `Siddipet`, `Suryapet`, `Vikarabad`, `Wanaparthy`, `Warangal`, `Yadadri Bhuvanagiri`.
- **Dynamic Routes Verified:**
  - `src/components/layout/DistrictBar.tsx` -> `getActiveDistricts()`
  - `src/app/[locale]/districts/page.tsx` -> `getActiveDistricts()`
  - `src/app/[locale]/districts/[slug]/page.tsx` -> `getDistrictBySlug(slug)` + `getPaginatedArticles({ districtSlug: slug })`
  - `src/app/[locale]/district/[slug]/page.tsx` -> redirects to `/[locale]/districts/[slug]`
- **Improvement opportunity:** Add region filter pills (`Greater Hyderabad`, `North Telangana`, `Central Telangana`, `East Telangana`, `South Telangana`) on `/[locale]/districts` and an optional district quick-filter widget on `/[locale]/news` and `/[locale]/search`.

### Section 14: Videos & Live TV (`src/app/[locale]/videos/page.tsx`, `src/app/[locale]/live/page.tsx`, `src/lib/utils/youtube.ts`)
- **What works:** Strict YouTube host/ID validation (`extractYouTubeId`), privacy-enhanced `youtube-nocookie.com/embed/...`, clean `LiveTvPage` active/standby view + recent bulletins sidebar.
- **Gaps & bugs found:**
  1. **Heavy Video Page Load (`videos/page.tsx` lines 22, 54–61):** Renders up to **24 simultaneous YouTube `<iframe>` embeds** on initial page load instead of thumbnail facades (`getYouTubeThumbnailUrl` exists in `youtube.ts` line 80 but is unused!) with click-to-play or a hero player.
  2. **No Pagination on `/[locale]/videos`:** Hardcoded `getPublishedVideos(24)` without `Pagination`.
  3. **Missing `ShareButtons` and `generateMetadata` on `/[locale]/live` and `/[locale]/videos`.**

### Section 15: Mobile Responsiveness, Overflow, Typography & SEO (`src/app/layout.tsx`, `src/app/[locale]/layout.tsx`, `src/app/globals.css`, `src/app/sitemap.ts`)
- **What works:** `overflow-x: clip` on `html, body`, `.no-scrollbar` strips, Telugu line-height protection (`1.75` body, `1.45` headings), `Inter` + `Noto_Sans_Telugu` via `next/font/google`, dynamic `sitemap.ts` covering `/te` & `/en`, 33 districts, categories, and up to 1,000 published articles, plus `next.config.ts` CSP & security headers.
- **Gaps & bugs found:**
  1. **Static `<html lang="en">` in `src/app/layout.tsx` (line 31):** Telugu routes (`/te/...`) still emit `<html lang="en">` on the root `<html>` element (while `<div lang="te">` is nested inside `<body>`).
  2. **Missing `800` weight on `Noto_Sans_Telugu` (`src/app/layout.tsx` line 13):** Only `["400", "500", "600", "700"]` are loaded while `font-extrabold` (`800`) is used across all `h1`/`h2` headings.
  3. **Missing `WebSite` + `SearchAction` & `Organization` JSON-LD** on homepage / locale layout for Google Sitelinks Searchbox.
