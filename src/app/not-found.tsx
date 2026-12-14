import Link from "next/link";

export default function RootNotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-tc-surface px-4 py-12">
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-tc-border bg-tc-white text-center shadow-sm">
        <div className="bg-tc-black px-6 py-4 text-tc-white">
          <p className="text-lg font-extrabold tracking-tight">
            <span className="text-tc-red">TELANGANA</span> COVERAGE
          </p>
          <p className="text-xs text-zinc-300">Telangana&apos;s Independent News Portal</p>
        </div>

        <div className="p-8">
          <p className="text-5xl font-extrabold text-tc-red">404</p>
          <h1 className="mt-3 text-2xl font-bold text-tc-black">
            Page Not Found
          </h1>
          <p className="mt-2 text-sm text-tc-ink-muted">
            The news report or page you requested could not be found or has been
            moved.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/te"
              className="rounded-md bg-tc-red px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-tc-red-dark"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
