import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { YouTubeFacadePlayer } from "@/components/media/YouTubeFacadePlayer";
import { AdSlot } from "@/components/shared/AdSlot";
import { Pagination } from "@/components/shared/Pagination";
import { YouTubeLineIcon } from "@/components/shared/social-icons";
import { getPaginatedVideos } from "@/data/media-ads";
import { isValidLocale } from "@/i18n/config";
import { buildPublicListingMetadata } from "@/lib/seo/metadata";
import { formatIstDateTime } from "@/lib/utils/date";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    return { title: "Video Gallery | Telangana Coverage" };
  }

  return buildPublicListingMetadata({
    locale,
    path: "/videos",
    title:
      "Telangana Video News & Bulletins | వీడియో వార్తలు - Telangana Coverage",
    description:
      "Watch special Telugu video reports, district ground dispatches, interviews, and bulletins from Telangana Coverage.",
  });
}

const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@TelanganaCoverage";

export default async function VideosPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ locale }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);

  if (!isValidLocale(locale)) {
    notFound();
  }

  const page = Math.max(
    1,
    Number.parseInt(resolvedSearchParams.page ?? "1", 10) || 1
  );
  const result = await getPaginatedVideos({ page, pageSize: 12 });

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-7 lg:px-8">
      <div className="flex flex-col gap-4 border-b-2 border-tc-red pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold uppercase tracking-tight text-tc-black sm:text-3xl">
            Video Gallery
          </h1>
          <p className="mt-1 text-sm text-tc-ink-muted">
            Special video reports, interviews, and district dispatches from
            Telangana Coverage.
          </p>
        </div>

        <a
          href={YOUTUBE_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] max-w-full shrink-0 items-center justify-center gap-2 rounded-md bg-tc-red px-4 py-2 text-center text-xs font-bold text-tc-white transition-colors hover:bg-tc-red-dark sm:text-sm"
        >
          <YouTubeLineIcon className="h-4 w-4 shrink-0" />
          <span>Watch &amp; Subscribe on YouTube (@TelanganaCoverage)</span>
        </a>
      </div>

      {result.videos.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {result.videos.map((video) => {
              const title = video.title_te || video.title_en;
              const description =
                video.description_te || video.description_en;

              return (
                <article
                  key={video.id}
                  className="flex flex-col overflow-hidden rounded-lg border border-tc-border bg-tc-white shadow-xs"
                >
                  <YouTubeFacadePlayer
                    videoIdOrUrl={video.youtube_url || video.youtube_video_id}
                    title={title}
                    locale={locale}
                  />

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h2 className="line-clamp-2 text-base font-bold text-tc-black">
                        {title}
                      </h2>
                      {description && (
                        <p className="mt-1.5 line-clamp-2 text-xs text-tc-ink-muted">
                          {description}
                        </p>
                      )}
                    </div>
                    <time
                      dateTime={video.published_at}
                      className="mt-3 text-xs text-zinc-500"
                    >
                      {formatIstDateTime(video.published_at, "en")}
                    </time>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination
            locale={locale}
            basePath={`/${locale}/videos`}
            currentPage={result.page}
            totalPages={result.totalPages}
          />
        </>
      ) : (
        <div className="rounded-lg border border-dashed border-tc-border bg-tc-surface p-10 text-center">
          <p className="text-base font-semibold text-tc-black">
            No videos published yet.
          </p>
          <p className="mt-1 text-sm text-tc-ink-muted">
            Curated YouTube news bulletins will appear here once added from the
            admin desk.
          </p>
        </div>
      )}

      <AdSlot placement="footer_banner" locale={locale} />
    </div>
  );
}
