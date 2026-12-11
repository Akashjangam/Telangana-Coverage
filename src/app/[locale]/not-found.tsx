import Link from "next/link";

export default function LocaleNotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="overflow-hidden rounded-xl border border-tc-border bg-tc-white text-center shadow-sm">
        <div className="bg-tc-black px-6 py-4 text-tc-white">
          <p className="text-lg font-extrabold tracking-tight">
            <span className="text-tc-red">TELANGANA</span> COVERAGE
          </p>
          <p className="text-xs text-zinc-300">తెలంగాణ కవరేజ్</p>
        </div>

        <div className="p-8">
          <p className="text-5xl font-extrabold text-tc-red">404</p>
          <h1 className="mt-3 text-2xl font-bold text-tc-black">
            Story or Page Not Found • కథనం లభించలేదు
          </h1>
          <p className="mt-2 text-sm text-tc-ink-muted">
            మీరు వెతుకుతున్న వార్త లేదా విభాగం ప్రస్తుతం అందుబాటులో లేదు.
            <br />
            The story or section you are looking for is unavailable.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/te"
              className="rounded-md bg-tc-red px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-tc-red-dark"
            >
              తెలుగు హోమ్ (/te)
            </Link>
            <Link
              href="/en"
              className="rounded-md border border-tc-black bg-tc-white px-5 py-2.5 text-sm font-semibold text-tc-black transition-colors hover:bg-tc-surface"
            >
              English Home (/en)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
