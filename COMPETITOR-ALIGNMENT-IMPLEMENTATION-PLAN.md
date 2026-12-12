# Competitor Alignment Implementation Plan

**Project:** `D:\telangana-coverage`  
**Plan Scope:** Phased remediation roadmap based directly on `COMPETITOR-ALIGNMENT-REPORT.md`  
**Execution Status:** **PENDING USER APPROVAL** — No application code (`src/`) or database migrations (`supabase/`) have been modified yet.

---

## Phase 1 (Critical): 10-Category Alignment, Dynamic Navigation & Scheduled Publish Guardrails

### Objective
Eliminate taxonomy drift so all **10 required categories** (`Politics`, `Crime`, `Education`, `Jobs`, `Agriculture`, `Business`, `Sports`, `Entertainment`, `Technology`, `Local News`) and all **33 Telangana districts** are dynamically backed by Supabase, reflected in Header/Footer/Homepage, and properly gated by `published_at <= now()`.

### Database Changes
- **New Migration:** `supabase/migrations/20261212000001_align_required_categories.sql`
  - Upsert/split categories cleanly in `public.categories`:
    - Ensure distinct active categories exist for: `politics`, `crime`, `education`, `jobs`, `agriculture`, `business`, `sports`, `entertainment`, `technology`, `local-news` (alongside existing regional/general categories `telangana`, `hyderabad`, `districts`, `national`, `international`, preserving backward compatibility).
    - Migrate/preserve existing articles referencing `education-jobs` or `cinema` (keep `education-jobs` and `cinema` aliases or reassign/redirect cleanly without breaking existing URLs).
  - Add `whatsapp_channel_url text` to `public.site_settings` (optional dedicated channel link separate from `contact_phone`).
- **Update:** `supabase/seed.sql` to reflect the aligned category slugs and bilingual Telugu/English names/descriptions.

### Exact Files to Modify
- `src/data/articles.ts`
  - Update `HOMEPAGE_CATEGORY_SLUGS` to include all required sections (`telangana`, `local-news`, `politics`, `crime`, `education`, `jobs`, `agriculture`, `business`, `sports`, `entertainment`, `technology`).
  - Update `CATEGORY_SLUG_ALIASES` so legacy slugs (`cinema` ↔ `entertainment`, `government-jobs` / `education-jobs` ↔ `jobs` / `education`) resolve cleanly in `queryPaginatedArticles` (supporting `.in("category_id", matchingIds)`).
  - Fetch per-category homepage blocks safely (or increase/supplement per-category queries) so low-volume categories never drop off when >60 total articles exist.
  - Add `.lte("published_at", nowIso)` filter to public article queries (`fetchHomepageDataCached`, `queryPaginatedArticles`, `fetchArticleBySlugCached`, related/district queries).
- `src/lib/constants/telangana.ts`
  - Add `jobs`, `local-news`, `education`, `entertainment`, `technology` bilingual labels to `CATEGORY_FALLBACK_LABELS`.
- `src/app/[locale]/page.tsx`
  - Update `CATEGORY_LABELS` and homepage category section rendering for all aligned category slugs.
- `src/components/layout/Header.tsx` & `src/components/layout/Footer.tsx`
  - Replace hardcoded `NAV_CATEGORIES` and `FOOTER_SECTIONS` with dynamic active categories fetched from `getActiveCategories()` (preserving Home + Districts links and clean display order).

### Testing & Acceptance Criteria
- All 10 required category URLs (`/te/categories/<slug>` & `/en/categories/<slug>`) return HTTP 200 with dynamic Supabase filtering (`Politics`, `Crime`, `Education`, `Jobs`, `Agriculture`, `Business`, `Sports`, `Entertainment`, `Technology`, `Local News`).
- Legacy `/categories/cinema`, `/categories/education-jobs`, `/categories/government-jobs` continue resolving without 404s.
- All 33 district routes (`/te/districts/<slug>`, `/en/districts/<slug>`) continue returning HTTP 200.
- Articles with `published_at` in the future do not appear on public pages.

---

## Phase 2 (Critical): Header Search Entry, Mobile Navigation Drawer & Dynamic Masthead Logo

### Objective
Give mobile and desktop users one-tap access to Search, Categories, Districts, Videos, Live TV, and Policy links, fix the broken Search URL in the header, and render the owner-uploaded `logo_url`.

### New Files
- `src/components/layout/MobileNavDrawer.tsx` — Accessible client slide-over drawer for `<768px` screens containing: inline Search form (`/${locale}/search`), Portal links (`Home`, `Latest News`, `Videos`, `Live TV`, `33 Districts`, `About`, `Contact`, `Privacy Policy`), and full bilingual category list.

### Exact Files to Modify
- `src/data/site-settings.ts`
  - Include `logo_url` in `select(...)` and expose `logoUrl: string | null` on `PublicSiteSettings`.
- `src/components/layout/Header.tsx`
  - Fix Search link from `/${locale}/news` to `/${locale}/search`.
  - Add compact inline Search input/icon button visible on desktop and triggerable on mobile.
  - Render `<MobileNavDrawer />` in the sticky/utility bar for mobile viewports (`md:hidden`).
  - Render `siteSettings.logoUrl` via `next/image` (with graceful fallback to the `TELANGANA COVERAGE` wordmark).
- `src/app/layout.tsx` & `src/app/[locale]/layout.tsx`
  - Ensure `Noto_Sans_Telugu` loads weight `800` (or aligns heading weights) and evaluate `lang` attribute accuracy for `/te` vs `/en` routes.

### Testing & Acceptance Criteria
- On `375px`–`390px` mobile viewports, readers can open the mobile drawer with zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`), search keywords, and navigate to all categories/districts/videos/policy pages.
- Clicking Search in header routes to `/${locale}/search` (not `/${locale}/news`).
- Uploading a `logo_url` in `/admin/settings` renders the masthead logo in `Header`.

---

## Phase 3 (High): Animated Breaking News Ticker & Inner-Page Ticker Visibility

### Objective
Match regional Telugu portal breaking-news UX (`nizamnews.in` and industry standards) with a smooth, accessible auto-scrolling ticker that pauses on hover/focus and links directly to breaking stories.

### New Files
- `src/components/shared/BreakingTicker.tsx` — Reusable accessible ticker component supporting:
  - CSS horizontal marquee animation when multiple items exist, with `pause-on-hover`, `focus-within` pause, and `@media (prefers-reduced-motion: reduce)` fallback to clean scrollable/static list.
  - Bilingual `బ్రేకింగ్` / `BREAKING` pulsing badge and clickable links.

### Exact Files to Modify
- `src/app/globals.css`
  - Add `@keyframes tc-ticker-scroll` and `.tc-ticker-track` / `prefers-reduced-motion` styles.
- `src/app/[locale]/page.tsx`
  - Replace inline static breaking strip with `<BreakingTicker items={breakingItems} locale={locale} />`.
- `src/app/[locale]/categories/[slug]/page.tsx`, `src/app/[locale]/districts/[slug]/page.tsx`, `src/app/[locale]/news/[slug]/page.tsx` (or `src/app/[locale]/layout.tsx`)
  - Optionally display compact `<BreakingTicker />` below navigation so breaking alerts stay visible across inner pages.

### Testing & Acceptance Criteria
- Multiple active `breaking_news` items scroll smoothly without overflowing page width, pause on hover/keyboard focus, respect `prefers-reduced-motion`, and remain clickable.

---

## Phase 4 (High): Homepage Trending/Most-Read Feed, In-Feed Ads & Regional District Grouping

### Objective
Leverage existing `articles.view_count` telemetry to surface a **Trending / Most Read** module, activate the unused `homepage_in_feed` ad slot, and organize the 33 districts by region for faster discovery.

### Exact Files to Modify
- `src/data/articles.ts`
  - Add `getTrendingArticles(locale, limit = 5)` cached helper querying published articles (`published_at <= nowIso`) ordered by `view_count DESC, published_at DESC` (with time-window or recency tie-breaker).
- `src/app/[locale]/page.tsx`
  - Add a **Trending / Most Read** (`ట్రెండింగ్ వార్తలు` / `Most Read`) block in the right sidebar or beneath Latest News.
  - Render `<AdSlot placement="homepage_in_feed" locale={locale} />` between the Latest News/Telangana feed and the Category-Grouped grid.
- `src/app/[locale]/districts/page.tsx`
  - Group or add region filter tabs (`All 33`, `Greater Hyderabad`, `North Telangana`, `Central Telangana`, `East Telangana`, `South Telangana`) using the `region` column already stored in `public.districts`.
- `src/components/shared/AdSlot.tsx`
  - Add optional `collapseIfEmpty?: boolean` prop (or cleaner sponsor house-ad fallback) so unconfigured ad slots do not clutter mobile layouts with dashed boxes when desired.

### Testing & Acceptance Criteria
- Trending widget displays top viewed published articles dynamically and updates on ISR revalidation (`60s` or tag invalidation).
- `homepage_in_feed` ads created in `/admin/advertisements` render on the homepage.
- `/[locale]/districts` displays all 33 districts cleanly with region grouping/filtering.

---

## Phase 5 (High): Article Detail Reader Experience (Rich Formatting, Font-Size Control, Author Card & Lightbox)

### Objective
Elevate article reading ergonomics for Telugu and English readers on mobile and desktop without compromising SSR/ISR speed or security.

### New Files
- `src/components/news/ArticleReaderToolbar.tsx` — Client component providing **Estimated Reading Time** (`X min read` / `X నిమిషాల చదువు`) and **`A- / A / A+` Font Size Adjuster** (persisted in `localStorage` and scoped to article body container).
- `src/components/news/ArticleRichContent.tsx` — Safe structured renderer supporting headings (`##`, `###`), bullet/numbered lists, blockquotes, bold/italic, and sanitized links while preserving plain-text paragraph compatibility.
- `src/components/news/ArticleGalleryLightbox.tsx` — Lightweight accessible click-to-zoom modal for `galleryMedia` images with caption display and keyboard Escape support.

### Exact Files to Modify
- `src/app/[locale]/news/[slug]/page.tsx`
  - Integrate `ArticleReaderToolbar`, `ArticleRichContent`, and `ArticleGalleryLightbox`.
  - Render an **Author Byline & Bio Card** using `article.author.avatar_url`, `full_name` / `full_name_te` (and fetch `bio` in `ARTICLE_SELECT`).
  - Switch sidebar/in-article placements to `article_sidebar` and `article_in_content` (keeping `PLACEMENT_ALIASES` compatibility).
  - Show `updatedAt` badge when an article was updated after initial publication.
- `src/data/articles.ts`
  - Include `updated_at` and `author.bio` in `ARTICLE_SELECT` and `PublishedArticle`.

### Testing & Acceptance Criteria
- Existing plain-text articles render identically or cleaner; Markdown-formatted headings/lists/quotes render with proper Telugu line-height (`1.75`) and no raw HTML injection risk.
- `A- / A / A+` font controls resize body text smoothly and persist across page reloads.
- Clicking any gallery image opens the lightbox modal and closes cleanly via Escape or Close button.

---

## Phase 6 (Medium): Advanced Search Filters, Pagination UX & Lazy Video Facades

### Objective
Make `/[locale]/search`, `/[locale]/news`, and `/[locale]/videos` fast, filterable, and mobile-bandwidth-friendly.

### Database Changes (Optional Performance Migration)
- **Migration:** `supabase/migrations/20261212000002_search_indexes.sql`
  - Enable `pg_trgm` extension (if permitted) and add GIN trigram indexes on `article_translations (title gin_trgm_ops, summary gin_trgm_ops)` to accelerate `ilike` search queries.

### New Files
- `src/components/videos/VideoCardFacade.tsx` — Renders a YouTube thumbnail (`getYouTubeThumbnailUrl`) with a clean play button overlay and loads the `youtube-nocookie.com/embed/...` `<iframe>` only when clicked (preventing 24 concurrent YouTube iframe loads on `/videos`).

### Exact Files to Modify
- `src/app/[locale]/search/page.tsx` & `src/app/[locale]/news/page.tsx`
  - Add Category dropdown (`getActiveCategories()`), District dropdown (`getActiveDistricts()`), and Sort selector (`Latest` / `Most Read`).
  - Add `generateMetadata` on `/search` setting `robots: { index: false, follow: true }` and dynamic query title.
  - Display result range summary (`Showing 1–12 of N`).
- `src/data/articles.ts`
  - Add `sort?: "latest" | "popular"` to `PaginatedArticlesParams` and expand search to also match district/category context cleanly.
- `src/components/shared/Pagination.tsx`
  - Preserve all active filter query params (`q`, `category`, `district`, `sort`) and add optional result count summary.
- `src/app/[locale]/videos/page.tsx`
  - Paginate videos (`page`, `pageSize: 12` via `Pagination`) and replace eager `<iframe>` grid with `<VideoCardFacade />`.

### Testing & Acceptance Criteria
- Searching with keyword + category + district + sort filters works and preserves filters across `?page=2`.
- `/[locale]/videos` initially renders lightweight thumbnails and mounts YouTube `<iframe>` only upon user click, with working pagination.

---

## Phase 7 (Medium): Legal/Trust Pages & Live TV Shareability

### Objective
Match competitor trust baselines (`Privacy Policy`, `About Us`, `Contact Us` observed on `nizamnews.in`) and make Live TV broadcasts easily shareable.

### New Files
- `src/app/[locale]/privacy/page.tsx` — Bilingual Privacy Policy (`గోప్యతా విధానం` / `Privacy Policy`) covering cookies, reader feedback, analytics, and ad disclosures.
- `src/app/[locale]/terms/page.tsx` — Bilingual Terms of Use (`నిబంధనలు` / `Terms of Use`).
- `src/app/[locale]/editorial-policy/page.tsx` — Bilingual Editorial Standards & Corrections Policy.

### Exact Files to Modify
- `src/components/layout/Footer.tsx` & `src/components/layout/MobileNavDrawer.tsx`
  - Add links to `Privacy Policy`, `Terms of Use`, and `Editorial Policy`.
- `src/app/[locale]/live/page.tsx` & `src/app/[locale]/videos/page.tsx`
  - Add `generateMetadata` for SEO/OpenGraph previews and add `<ShareButtons />` on `LiveTvPage`.
- `src/app/sitemap.ts`
  - Include `/privacy`, `/terms`, and `/editorial-policy` in `staticPaths`.

### Testing & Acceptance Criteria
- `/te/privacy`, `/en/privacy`, `/te/terms`, `/en/terms`, `/te/editorial-policy`, `/en/editorial-policy` return HTTP 200 and appear in `/sitemap.xml`.
- `/[locale]/live` renders `ShareButtons` and proper OpenGraph metadata.

---

## Phase 8 (Low): Typography Polish, Structured Data & Card Micro-UX

### Objective
Polish Telugu/English typography weights, root `<html lang>`, SEO structured data, and minor card interactions.

### Exact Files to Modify
- `src/app/layout.tsx` & `src/app/[locale]/layout.tsx`
  - Load `Noto_Sans_Telugu` with available weights (`400`, `500`, `600`, `700`, `800` if supported by Google Font subset, otherwise adjust heading weight classes to `font-bold` for synthetic-bold avoidance in Telugu).
  - Dynamically synchronize `<html lang={locale}>` (using Next.js locale routing or reading pathname/headers cleanly if migrating root layout, or documenting Next.js App Router layout boundary).
  - Add `Organization` and `WebSite` (`SearchAction` targeting `/${locale}/search?q={search_term_string}`) JSON-LD on `src/app/[locale]/page.tsx`.
- `src/components/news/ArticleCard.tsx`
  - Make `compact` card category/district badges clickable `<Link>`s (or keep accessible layout without nested `<a>` tags) and support `breaking` pill on `horizontal` & `compact` cards.
  - Decouple `variant="featured"` heading tag via an optional `headingAs?: "h1" | "h2" | "h3"` prop (defaulting to `"h2"` so pages control single `<h1>` semantics).

### Testing & Acceptance Criteria
- Zero synthetic-bold artifacts in Telugu headlines; single `<h1>` per page verified across `/te`, `/en`, `/news/[slug]`, `/categories/[slug]`, `/districts/[slug]`.
- `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass with zero errors after each phase.
- Mobile (`390×844`) and desktop (`1280×800`) layout checks confirm zero horizontal overflow and zero console/hydration errors.
