export default function PortalLoading() {
  return (
    <div
      className="min-h-screen portal-student bg-[var(--sp-gray)] text-[var(--sp-ink)]"
      aria-busy="true"
      aria-label="Loading page"
    >
      {/* Fixed Top Navigation Skeleton */}
      <header className="fixed top-0 inset-x-0 z-40 px-3 sm:px-4 lg:px-5 py-3 bg-[var(--sp-gray)]/90 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3 w-full">
          {/* Left: Mobile menu + Brand pill */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="lg:hidden w-10 h-10 rounded-full sp-skeleton" />
            <div className="h-10 w-36 rounded-full sp-pill-surface flex items-center gap-2 px-2">
              <div className="w-7 h-7 rounded-full sp-skeleton-purple shrink-0" />
              <div className="h-3.5 w-16 rounded-full sp-skeleton" />
            </div>
          </div>

          {/* Center: Floating pill nav */}
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 h-12 rounded-full sp-pill-surface">
            <div className="h-8 w-20 rounded-full sp-skeleton-purple" />
            <div className="h-7 w-20 rounded-full sp-skeleton" />
            <div className="h-7 w-20 rounded-full sp-skeleton" />
            <div className="h-7 w-24 rounded-full sp-skeleton" />
            <div className="h-7 w-16 rounded-full sp-skeleton" />
          </div>

          {/* Right: Action pills + Avatar */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block w-20 h-10 rounded-full sp-pill-surface sp-skeleton" />
            <div className="w-10 h-10 rounded-full sp-skeleton" />
            <div className="w-10 h-10 rounded-full sp-skeleton" />
          </div>
        </div>
      </header>

      {/* Fixed Left Floating Rail Skeleton (Desktop) */}
      <aside className="hidden lg:flex fixed left-4 top-[76px] bottom-4 w-14 flex-col items-center justify-between py-3 rounded-full sp-pill-surface">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-full sp-skeleton-purple" />
          <div className="w-8 h-8 rounded-full sp-skeleton" />
          <div className="w-8 h-8 rounded-full sp-skeleton" />
          <div className="w-8 h-8 rounded-full sp-skeleton" />
          <div className="w-8 h-8 rounded-full sp-skeleton" />
        </div>
        <div className="w-8 h-8 rounded-full sp-skeleton" />
      </aside>

      {/* Main Full-Page Bento Workspace Skeleton */}
      <main className="w-full px-3 sm:px-4 lg:px-5 pt-[76px] lg:pl-[88px] pb-6 space-y-4">
        {/* Title Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-2">
            <div className="h-8 w-52 sm:w-64 rounded-xl sp-skeleton" />
            <div className="h-4 w-64 sm:w-80 rounded-full sp-skeleton" />
          </div>
          <div className="h-10 w-36 rounded-full sp-skeleton-purple" />
        </div>

        {/* Full Bento Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          {/* Left Column (4 cols) */}
          <div className="xl:col-span-4 flex flex-col gap-4">
            {/* Summary Card */}
            <div className="sp-card p-5 space-y-5">
              <div className="flex items-center justify-between">
                <div className="h-4 w-28 rounded-full sp-skeleton" />
                <div className="h-6 w-20 rounded-full sp-skeleton-purple" />
              </div>
              <div className="space-y-2">
                <div className="h-11 w-24 rounded-xl sp-skeleton" />
                <div className="h-3.5 w-40 rounded-full sp-skeleton" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="h-11 rounded-full sp-skeleton-purple" />
                <div className="h-11 rounded-full sp-skeleton" />
              </div>
              <div className="sp-tile p-3 grid grid-cols-3 gap-2">
                <div className="h-16 rounded-xl sp-skeleton" />
                <div className="h-16 rounded-xl sp-skeleton" />
                <div className="h-16 rounded-xl sp-skeleton" />
              </div>
            </div>

            {/* Progress Card */}
            <div className="sp-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1.5">
                  <div className="h-4 w-32 rounded-full sp-skeleton" />
                  <div className="h-3 w-44 rounded-full sp-skeleton" />
                </div>
                <div className="h-7 w-14 rounded-full sp-skeleton-purple" />
              </div>
              <div className="h-4 w-full rounded-full sp-skeleton" />
              <div className="flex items-center gap-4">
                <div className="h-3 w-16 rounded-full sp-skeleton" />
                <div className="h-3 w-16 rounded-full sp-skeleton" />
                <div className="h-3 w-16 rounded-full sp-skeleton" />
              </div>
            </div>
          </div>

          {/* Right Column (8 cols) */}
          <div className="xl:col-span-8 flex flex-col gap-4 min-w-0">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* 2x2 KPI Cards */}
              <div className="lg:col-span-6 sp-card p-3 grid grid-cols-2 gap-3">
                <div className="h-[126px] rounded-[20px] sp-skeleton-purple p-4 flex flex-col justify-between">
                  <div className="h-4 w-20 rounded-full bg-white/25" />
                  <div className="h-8 w-12 rounded-lg bg-white/30" />
                </div>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="sp-tile h-[126px] p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <div className="h-3.5 w-20 rounded-full sp-skeleton" />
                      <div className="w-7 h-7 rounded-full sp-skeleton" />
                    </div>
                    <div className="h-8 w-14 rounded-lg sp-skeleton" />
                  </div>
                ))}
              </div>

              {/* Activity Chart Skeleton */}
              <div className="lg:col-span-6 sp-card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="h-4 w-36 rounded-full sp-skeleton" />
                  <div className="h-3 w-48 rounded-full sp-skeleton" />
                </div>
                <div className="sp-tile p-4 h-[196px] flex items-end justify-between gap-3">
                  {[35, 65, 50, 85, 45, 70, 55].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-lg sp-skeleton-purple"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Table Skeleton */}
            <div className="sp-card overflow-hidden flex-1">
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--sp-hairline)]">
                <div className="space-y-1.5">
                  <div className="h-4 w-44 rounded-full sp-skeleton" />
                  <div className="h-3 w-56 rounded-full sp-skeleton" />
                </div>
                <div className="h-10 w-full sm:w-56 rounded-full sp-skeleton" />
              </div>

              <div className="divide-y divide-[var(--sp-hairline)]">
                {[0, 1, 2, 3, 4].map((row) => (
                  <div
                    key={row}
                    className="px-5 py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-16 h-6 rounded-lg sp-skeleton shrink-0" />
                      <div className="w-8 h-8 rounded-full sp-skeleton shrink-0 hidden sm:block" />
                      <div className="space-y-1.5 min-w-0 flex-1 max-w-[220px]">
                        <div className="h-3.5 w-full rounded-full sp-skeleton" />
                        <div className="h-3 w-2/3 rounded-full sp-skeleton" />
                      </div>
                    </div>
                    <div className="h-6 w-20 rounded-full sp-skeleton-purple shrink-0" />
                    <div className="h-3.5 w-20 rounded-full sp-skeleton shrink-0 hidden md:block" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
