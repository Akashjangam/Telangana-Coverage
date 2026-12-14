export function HomeSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading newsroom feed"
      className="mx-auto w-full max-w-[1320px] animate-pulse space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-7 lg:px-8"
    >
      {/* Top Leaderboard Placeholder */}
      <div className="h-20 w-full rounded bg-zinc-200/80 sm:h-24" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          <div className="flex items-center justify-between border-b-2 border-zinc-200 pb-2">
            <div className="h-5 w-32 rounded bg-zinc-200" />
            <div className="flex gap-1.5">
              <div className="h-8 w-8 rounded bg-zinc-200" />
              <div className="h-8 w-8 rounded bg-zinc-200" />
            </div>
          </div>

          <div className="aspect-video w-full rounded bg-zinc-200/90" />

          <div className="space-y-3.5">
            <div className="h-5 w-28 rounded bg-zinc-200" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded border border-zinc-200 bg-white"
                >
                  <div className="aspect-video w-full bg-zinc-200/80" />
                  <div className="space-y-2 p-3.5">
                    <div className="h-4 w-full rounded bg-zinc-200" />
                    <div className="h-4 w-3/4 rounded bg-zinc-200" />
                    <div className="h-3 w-1/2 rounded bg-zinc-100" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="aspect-video w-full rounded bg-zinc-800/20" />
          <div className="h-28 w-full rounded border border-zinc-200 bg-white p-4">
            <div className="h-4 w-2/3 rounded bg-zinc-200" />
            <div className="mt-3 h-9 w-full rounded bg-emerald-200/60" />
          </div>
          <div className="h-56 w-full rounded bg-zinc-200/70" />
          <div className="space-y-3 rounded border border-zinc-200 bg-white p-3.5">
            <div className="h-5 w-32 rounded bg-zinc-200" />
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="flex gap-3 pt-2">
                <div className="h-14 w-20 shrink-0 rounded bg-zinc-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-full rounded bg-zinc-200" />
                  <div className="h-3.5 w-2/3 rounded bg-zinc-200" />
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function ArticleListSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading stories"
      className="mx-auto w-full max-w-[1320px] animate-pulse space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-7 lg:px-8"
    >
      <div className="border-b-2 border-zinc-200 pb-4">
        <div className="h-3 w-36 rounded bg-zinc-200" />
        <div className="mt-3 h-8 w-64 rounded bg-zinc-200" />
        <div className="mt-2 h-4 w-80 max-w-full rounded bg-zinc-100" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-4 lg:col-span-8">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="flex overflow-hidden rounded border border-zinc-200 bg-white"
            >
              <div className="m-2 h-20 w-28 shrink-0 rounded bg-zinc-200 sm:m-0 sm:h-28 sm:w-44 sm:rounded-none" />
              <div className="flex-1 space-y-2.5 p-3">
                <div className="h-3 w-28 rounded bg-zinc-200" />
                <div className="h-4 w-full rounded bg-zinc-200" />
                <div className="h-4 w-4/5 rounded bg-zinc-200" />
                <div className="h-3 w-1/3 rounded bg-zinc-100" />
              </div>
            </div>
          ))}
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div className="h-56 w-full rounded bg-zinc-200/80" />
          <div className="h-56 w-full rounded bg-zinc-200/80" />
        </aside>
      </div>
    </div>
  );
}

export function ArticleDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading article"
      className="mx-auto w-full max-w-[1320px] animate-pulse px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
    >
      <div className="mb-4 h-3 w-48 rounded bg-zinc-200" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-4 lg:col-span-8">
          <div className="flex gap-2">
            <div className="h-5 w-20 rounded bg-zinc-200" />
            <div className="h-5 w-24 rounded bg-zinc-200" />
          </div>
          <div className="h-9 w-full rounded bg-zinc-200" />
          <div className="h-9 w-4/5 rounded bg-zinc-200" />
          <div className="h-4 w-64 rounded bg-zinc-100" />
          <div className="aspect-video w-full rounded bg-zinc-200/90" />
          <div className="h-12 w-full rounded bg-zinc-100" />
          <div className="space-y-3 pt-2">
            <div className="h-4 w-full rounded bg-zinc-200/80" />
            <div className="h-4 w-full rounded bg-zinc-200/80" />
            <div className="h-4 w-11/12 rounded bg-zinc-200/80" />
            <div className="h-4 w-full rounded bg-zinc-200/80" />
            <div className="h-4 w-3/4 rounded bg-zinc-200/80" />
          </div>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div className="h-56 w-full rounded bg-zinc-200/80" />
          <div className="h-72 w-full rounded border border-zinc-200 bg-white p-4" />
        </aside>
      </div>
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading workspace"
      className="animate-pulse space-y-6"
    >
      <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
        <div className="space-y-2">
          <div className="h-6 w-56 rounded bg-zinc-200" />
          <div className="h-4 w-80 max-w-full rounded bg-zinc-100" />
        </div>
        <div className="h-9 w-32 rounded bg-zinc-200" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 rounded border border-zinc-200 bg-white p-4"
          >
            <div className="h-3 w-24 rounded bg-zinc-200" />
            <div className="mt-3 h-7 w-16 rounded bg-zinc-200" />
          </div>
        ))}
      </div>

      <div className="space-y-3 rounded border border-zinc-200 bg-white p-5">
        <div className="h-5 w-40 rounded bg-zinc-200" />
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="h-12 w-full rounded bg-zinc-100" />
        ))}
      </div>
    </div>
  );
}
