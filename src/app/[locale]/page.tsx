import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionHeader } from "@/components/home/SectionHeader";
import { ArticleCard } from "@/components/news/ArticleCard";
import { AdSlot } from "@/components/shared/AdSlot";
import {
  getHomepageData,
  HOMEPAGE_CATEGORY_SLUGS,
  type HomepageCategorySlug,
} from "@/data/articles";
import {
  getActiveBreakingNews,
  getActiveLiveStream,
  getPublishedVideos,
} from "@/data/media-ads";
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

  const [homepageData, breakingItems, liveStream, videos, dbDistricts] =
    await Promise.all([
      getHomepageData(locale),
      getActiveBreakingNews(5),
      getActiveLiveStream(),
      getPublishedVideos(4),
      getActiveDistricts(),
    ]);

  const districts =
    dbDistricts.length > 0 ? dbDistricts : TELANGANA_DISTRICTS;
  const liveEmbedUrl = liveStream
    ? getYouTubeEmbedUrl(liveStream.youtube_url || liveStream.youtube_video_id)
    : null;

  const telanganaStories = homepageData.categoryStories.telangana;
  const otherCategorySlugs = HOMEPAGE_CATEGORY_SLUGS.filter(
    (slug) =>
      slug !== "telangana" && homepageData.categoryStories[slug].length > 0
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-3 py-3 sm:px-4 sm:py-5">
      {/* Prominent Breaking News Ticker directly beneath navigation */}
      <section
        aria-label={isTelugu ? "బ్రేకింగ్ న్యూస్" : "Breaking news"}
        className="flex items-stretch overflow-hidden rounded border border-tc-red/40 bg-tc-white shadow-2xs"
      >
        <div className="flex shrink-0 items-center gap-1.5 bg-tc-red px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-tc-white sm:px-4 sm:text-xs">
          <span className="h-2 w-2 rounded-full bg-tc-white animate-pulse" />
          <span>{isTelugu ? "బ్రేకింగ్" : "BREAKING"}</span>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-5 overflow-x-auto px-3 py-1.5 text-xs font-semibold text-tc-black sm:px-4 sm:text-sm no-scrollbar">
          {breakingItems.length > 0 ? (
            breakingItems.map((item) => {
              const text = isTelugu ? item.text_te : item.text_en;
              return item.link_url ? (
                <Link
                  key={item.id}
                  href={item.link_url}
                  className="shrink-0 whitespace-nowrap transition-colors hover:text-tc-red hover:underline"
                >
                  {text}
                </Link>
              ) : (
                <span key={item.id} className="shrink-0 whitespace-nowrap">
                  {text}
                </span>
              );
            })
          ) : (
            <span className="truncate">
              {isTelugu
                ? "తెలంగాణ కవరేజ్ — 33 జిల్లాల తాజా వార్తలు, రాజకీయ విశ్లేషణలు మరియు లైవ్ అప్‌డేట్స్."
                : "Telangana Coverage — Verified breaking updates across all 33 districts of Telangana."}
            </span>
          )}
        </div>
      </section>

      {/* Main Regional Newsroom Grid: Lead Story + Supporting + Stacked Latest News | Sidebar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {/* Lead Story */}
          {homepageData.leadStory ? (
            <ArticleCard article={homepageData.leadStory} variant="featured" />
          ) : (
            <article className="overflow-hidden rounded-md border border-tc-border bg-tc-white">
              <div className="relative flex aspect-video w-full items-center justify-center border-b border-tc-border bg-tc-surface">
                <div className="px-6 text-center">
                  <span className="inline-block rounded bg-tc-red px-2.5 py-0.5 text-xs font-bold uppercase text-tc-white">
                    {isTelugu ? "ప్రధాన వార్త" : "LEAD STORY"}
                  </span>
                  <p className="mt-2.5 text-xs text-tc-ink-muted sm:text-sm">
                    {isTelugu
                      ? "ప్రధాన కథనం మీడియా ఫ్రేమ్ (16:9)"
                      : "Lead Story Media Frame (16:9)"}
                  </p>
                </div>
              </div>
              <div className="p-4">
                <h1 className="text-xl font-extrabold leading-snug tracking-tight text-tc-black sm:text-2xl">
                  {isTelugu
                    ? "తెలంగాణ అంతటా సమగ్ర జిల్లా వార్తల కోసం ప్రత్యేక డిజిటల్ వేదిక"
                    : "Comprehensive District-Level Journalism Across Telangana"}
                </h1>
                <p className="mt-2 text-sm text-tc-ink-muted">
                  {isTelugu
                    ? "ఎడిటోరియల్ డెస్క్ నుండి కథనాలు ప్రచురించబడిన వెంటనే ఇక్కడ ప్రధాన వార్తలు అందుబాటులో ఉంటాయి."
                    : "Featured lead reporting and bilingual editorial dispatches will populate here once published."}
                </p>
              </div>
            </article>
          )}

          {/* 2 Supporting Stories */}
          {homepageData.supportingStories.length > 0 ? (
            <div className="grid grid-cols-1 gap-3">
              {homepageData.supportingStories.map((story) => (
                <ArticleCard
                  key={story.id}
                  article={story}
                  variant="horizontal"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[1, 2].map((slot) => (
                <article
                  key={slot}
                  className="flex flex-row items-stretch overflow-hidden rounded-md border border-tc-border bg-tc-white sm:flex-col"
                >
                  <div className="flex w-28 shrink-0 items-center justify-center border-r border-tc-border bg-tc-surface px-2 text-center text-[11px] font-medium text-tc-ink-muted sm:aspect-video sm:w-full sm:border-b sm:border-r-0">
                    {isTelugu
                      ? `ప్రధాన వార్త #${slot}`
                      : `Supporting #${slot}`}
                  </div>
                  <div className="p-3">
                    <span className="text-[11px] font-bold text-tc-red">
                      {slot === 1
                        ? isTelugu
                          ? "రాజకీయాలు"
                          : "Politics"
                        : isTelugu
                          ? "వ్యవసాయం"
                          : "Agriculture"}
                    </span>
                    <h2 className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-tc-black">
                      {slot === 1
                        ? isTelugu
                          ? "రాష్ట్ర రాజకీయ పరిణామాలు & అసెంబ్లీ అప్‌డేట్స్"
                          : "State Policy & Legislative Assembly Updates"
                        : isTelugu
                          ? "రైతులు, సాగునీరు మరియు పంటల మార్కెట్ వివరాలు"
                          : "Irrigation Projects, Crop Markets & Rural Coverage"}
                    </h2>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Compact Stacked Latest News Feed (6-8 scannable headlines) */}
          <section className="space-y-3">
            <SectionHeader
              title={isTelugu ? "తాజా వార్తలు" : "Latest News"}
              href={`/${locale}/news`}
              viewAllLabel={isTelugu ? "అన్నీ చూడండి →" : "View All →"}
            />
            {homepageData.latestStories.length > 0 ? (
              <div className="space-y-2.5">
                {homepageData.latestStories.map((story) => (
                  <ArticleCard
                    key={story.id}
                    article={story}
                    variant="horizontal"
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

        {/* Right Sidebar: Live TV Widget + Ads + 33-Districts Directory */}
        <aside className="space-y-5 lg:col-span-4">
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

          <AdSlot placement="sidebar_top" locale={locale} />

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

          <AdSlot placement="sidebar_bottom" locale={locale} />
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

      <AdSlot placement="footer_banner" locale={locale} />
    </div>
  );
}
