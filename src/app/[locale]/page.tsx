import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionHeader } from "@/components/home/SectionHeader";
import { ArticleCard } from "@/components/news/ArticleCard";
import { MainNewsCarousel } from "@/components/news/MainNewsCarousel";
import { TrendingWidget } from "@/components/news/TrendingWidget";
import { AdSlot } from "@/components/shared/AdSlot";
import { WhatsAppChannelBanner } from "@/components/shared/WhatsAppChannelBanner";
import {
  getHomepageData,
  getTrendingArticles,
  HOMEPAGE_CATEGORY_SLUGS,
  type HomepageCategorySlug,
} from "@/data/articles";
import {
  getActiveLiveStream,
  getPublishedVideos,
} from "@/data/media-ads";
import { getPublicSiteSettings } from "@/data/site-settings";
import { getActiveDistricts } from "@/data/taxonomy";
import { isValidLocale } from "@/i18n/config";
import { TELANGANA_DISTRICTS } from "@/lib/constants/telangana";
import { formatIstDateTime } from "@/lib/utils/date";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";

export const revalidate = 60;

const CATEGORY_LABELS: Record<
  HomepageCategorySlug,
  { te: string; en: string }
> = {
  telangana: { te: "తెలంగాణ", en: "Telangana" },
  "local-news": { te: "స్థానిక వార్తలు", en: "Local News" },
  politics: { te: "రాజకీయాలు", en: "Politics" },
  crime: { te: "క్రైమ్", en: "Crime" },
  education: { te: "విద్య", en: "Education" },
  jobs: { te: "ఉద్యోగాలు", en: "Jobs" },
  agriculture: { te: "వ్యవసాయం", en: "Agriculture" },
  business: { te: "వ్యాపారం", en: "Business" },
  sports: { te: "క్రీడలు", en: "Sports" },
  entertainment: { te: "వినోదం", en: "Entertainment" },
  technology: { te: "టెక్నాలజీ", en: "Technology" },
};

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const isTelugu = locale === "te";

  const [
    homepageData,
    trendingArticles,
    liveStream,
    videos,
    dbDistricts,
    siteSettings,
  ] = await Promise.all([
    getHomepageData(locale),
    getTrendingArticles(locale, 6),
    getActiveLiveStream(),
    getPublishedVideos(4),
    getActiveDistricts(),
    getPublicSiteSettings(),
  ]);

  const districts =
    dbDistricts.length > 0 ? dbDistricts : TELANGANA_DISTRICTS;
  const liveEmbedUrl = liveStream
    ? getYouTubeEmbedUrl(liveStream.youtube_url || liveStream.youtube_video_id)
    : null;

  const latestGridStories = homepageData.latestStories.slice(0, 9);
  const sidebarLatestStories = homepageData.latestStories.slice(0, 6);
  const telanganaStories = homepageData.categoryStories.telangana;
  const otherCategorySlugs = HOMEPAGE_CATEGORY_SLUGS.filter(
    (slug) =>
      slug !== "telangana" && homepageData.categoryStories[slug].length > 0
  );

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 py-3 sm:px-4 sm:py-5">
      {/* Full-Width WhatsApp Community CTA Banner */}
      <WhatsAppChannelBanner
        locale={locale}
        whatsappUrl={siteSettings.whatsappChannelUrl}
      />

      {/* 2-Column Editorial Grid (~68% Left Column / ~32% Right Sidebar) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Top Hero In-Feed Banner Ad (collapses cleanly when unscheduled) */}
          <AdSlot placement="homepage_in_feed" locale={locale} hideWhenEmpty />

          {/* MAIN NEWS Interactive Hero Carousel */}
          <MainNewsCarousel
            articles={homepageData.heroSlides}
            locale={locale}
          />

          {/* LATEST 3-Column Story Grid */}
          <section className="space-y-3">
            <SectionHeader
              title={isTelugu ? "తాజా వార్తలు" : "LATEST"}
              href={`/${locale}/news`}
              viewAllLabel={isTelugu ? "అన్నీ చూడండి →" : "View All →"}
            />
            {latestGridStories.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {latestGridStories.map((story) => (
                  <ArticleCard
                    key={story.id}
                    article={story}
                    variant="grid"
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-tc-border bg-tc-surface p-5 text-center text-sm text-tc-ink-muted">
                {isTelugu
                  ? "తాజా వార్తలు ప్రచురించబడిన వెంటనే ఇక్కడ కనిపిస్తాయి."
                  : "Latest published news updates will appear here."}
              </div>
            )}
          </section>

          {/* Telangana State News Block */}
          <section className="space-y-3">
            <SectionHeader
              title={isTelugu ? "తెలంగాణ రాష్ట్ర వార్తలు" : "Telangana State News"}
              href={`/${locale}/categories/telangana`}
              viewAllLabel={isTelugu ? "మరిన్ని →" : "View All →"}
            />
            {telanganaStories.length > 0 ? (
              <div className="grid grid-cols-1 gap-x-5 sm:grid-cols-2">
                {telanganaStories.map((story) => (
                  <ArticleCard
                    key={story.id}
                    article={story}
                    variant="compact"
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-tc-border bg-tc-surface p-5 text-center text-sm text-tc-ink-muted">
                {isTelugu
                  ? "తెలంగాణ రాష్ట్ర విభాగంలోని కథనాలు ఇక్కడ ప్రదర్శించబడతాయి."
                  : "Statewide Telangana reports will appear here."}
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar (lg:col-span-4): TRENDING + Sidebar Ad + LATEST + Live TV + Districts */}
        <aside className="space-y-5 lg:col-span-4">
          {/* 1. TRENDING Widget */}
          <TrendingWidget
            articles={trendingArticles}
            locale={locale}
            title={isTelugu ? "ట్రెండింగ్" : "TRENDING"}
            maxItems={6}
            showRank
          />

          {/* Sidebar Top Ad Slot (collapses cleanly when unscheduled) */}
          <AdSlot placement="sidebar_top" locale={locale} hideWhenEmpty />

          {/* 2. LATEST UPDATES Sidebar List */}
          <TrendingWidget
            articles={sidebarLatestStories}
            locale={locale}
            title={isTelugu ? "తాజా అప్‌డేట్స్" : "LATEST"}
            viewAllHref={`/${locale}/news`}
            maxItems={6}
            showRank={false}
          />

          {/* Live TV Widget */}
          <section
            id="live-tv"
            className="overflow-hidden rounded-md border border-tc-border bg-tc-black text-tc-white"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-tc-red animate-pulse" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider sm:text-sm">
                  {isTelugu ? "తెలంగాణ కవరేజ్ లైవ్ టీవీ" : "YouTube Live TV"}
                </h2>
              </div>
              <Link
                href={`/${locale}/live`}
                className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-tc-success hover:bg-zinc-700"
              >
                {liveEmbedUrl
                  ? isTelugu
                    ? "లైవ్"
                    : "LIVE"
                  : isTelugu
                    ? "చూడండి"
                    : "WATCH"}
              </Link>
            </div>

            {liveEmbedUrl && liveStream ? (
              <div>
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={liveEmbedUrl}
                    title={
                      isTelugu ? liveStream.title_te : liveStream.title_en
                    }
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <p className="px-3.5 py-2 text-xs font-medium text-zinc-200">
                  {isTelugu ? liveStream.title_te : liveStream.title_en}
                </p>
              </div>
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center bg-zinc-900 px-4 text-center">
                <p className="text-sm font-semibold text-zinc-200">
                  {isTelugu
                    ? "YouTube లైవ్ స్ట్రీమ్ ప్లేయర్"
                    : "YouTube Live Stream Container"}
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  {isTelugu
                    ? "ప్రస్తుతం లైవ్ ప్రసారం ఆఫ్‌లో ఉంది. తాజా వీడియోల కోసం వీడియో గ్యాలరీ చూడండి."
                    : "No active live broadcast right now. Watch latest bulletins in Video Gallery."}
                </p>
                <Link
                  href={`/${locale}/videos`}
                  className="mt-3 rounded bg-tc-red px-3 py-1.5 text-xs font-semibold text-tc-white hover:bg-tc-red-dark"
                >
                  {isTelugu ? "వీడియోలు చూడండి" : "Watch Videos"}
                </Link>
              </div>
            )}
          </section>

          {/* 33-Districts Directory Card */}
          <section
            aria-label={
              isTelugu ? "33 జిల్లాల వార్తలు" : "33 Telangana Districts"
            }
            className="rounded-md border border-tc-border bg-tc-white p-3.5"
          >
            <SectionHeader
              title={isTelugu ? "33 జిల్లాల వార్తలు" : "33 Telangana Districts"}
              href={`/${locale}/districts`}
              viewAllLabel={isTelugu ? "అన్నీ →" : "View All →"}
              className="mb-3"
            />

            <ul className="grid max-h-72 grid-cols-2 gap-1.5 overflow-y-auto pr-1 text-xs">
              {districts.map((district) => (
                <li key={district.slug}>
                  <Link
                    href={`/${locale}/districts/${district.slug}`}
                    className="block truncate rounded border border-tc-border bg-tc-surface px-2.5 py-1 font-medium text-tc-black transition-colors hover:border-tc-red hover:text-tc-red"
                  >
                    {isTelugu ? district.name_te : district.name_en}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <AdSlot placement="sidebar_bottom" locale={locale} hideWhenEmpty />
        </aside>
      </div>

      {/* Category-Grouped Sections */}
      {otherCategorySlugs.length > 0 && (
        <section className="border-t border-tc-border pt-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {otherCategorySlugs.map((catSlug) => {
              const items = homepageData.categoryStories[catSlug];
              const label = CATEGORY_LABELS[catSlug];
              return (
                <div
                  key={catSlug}
                  className="rounded-md border border-tc-border bg-tc-white p-3.5"
                >
                  <SectionHeader
                    title={isTelugu ? label.te : label.en}
                    href={`/${locale}/categories/${catSlug}`}
                    viewAllLabel={isTelugu ? "మరిన్ని →" : "View All →"}
                    className="mb-2"
                  />
                  <div>
                    {items.map((item) => (
                      <ArticleCard
                        key={item.id}
                        article={item}
                        variant="compact"
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* YouTube Video Section */}
      <section className="space-y-3 border-t border-tc-border pt-5">
        <SectionHeader
          title={isTelugu ? "తాజా వీడియో వార్తలు" : "YouTube Video Bulletins"}
          href={`/${locale}/videos`}
          viewAllLabel={isTelugu ? "అన్ని వీడియోలు →" : "View All →"}
        />

        {videos.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {videos.map((video) => {
              const embedUrl = getYouTubeEmbedUrl(
                video.youtube_url || video.youtube_video_id
              );
              const title = isTelugu ? video.title_te : video.title_en;
              return (
                <article
                  key={video.id}
                  className="overflow-hidden rounded-md border border-tc-border bg-tc-white"
                >
                  <div className="aspect-video w-full bg-tc-black">
                    {embedUrl ? (
                      <iframe
                        src={embedUrl}
                        title={title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : null}
                  </div>
                  <div className="p-3">
                    <h3 className="line-clamp-2 text-sm font-bold leading-snug text-tc-black">
                      {title}
                    </h3>
                    <time
                      dateTime={video.published_at}
                      className="mt-1 block text-[11px] text-zinc-500"
                    >
                      {formatIstDateTime(video.published_at, locale)}
                    </time>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-tc-border bg-tc-surface p-5 text-center text-sm text-tc-ink-muted">
            {isTelugu
              ? "వీడియో గ్యాలరీలో కొత్త YouTube వార్తలు జోడించబడినప్పుడు ఇక్కడ కనిపిస్తాయి."
              : "Curated YouTube news videos will appear here once published."}
          </div>
        )}
      </section>
    </div>
  );
}
