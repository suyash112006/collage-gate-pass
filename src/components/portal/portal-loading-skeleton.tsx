export default function PortalLoading() {
  return (
    <div
      className="min-h-screen portal-student bg-[var(--sp-gray)] text-[var(--sp-ink)]"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="w-full px-3 sm:px-4 lg:px-5">
        {/* Top Navigation Bar — exact match to PortalShell */}
        <header className="fixed top-0 inset-x-0 z-40 px-3 sm:px-4 lg:px-5 py-3 bg-[var(--sp-gray)]/90 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 w-full">
            {/* Left: Mobile menu + Brand mark pill */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="lg:hidden w-10 h-10 rounded-full sp-skeleton" />
              <div className="inline-flex items-center gap-2 sp-pill-surface pl-1.5 pr-4 py-1.5">
                <div className="w-8 h-8 rounded-full sp-skeleton-purple shrink-0" />
                <div className="h-3.5 w-16 rounded-full sp-skeleton" />
                <div className="hidden sm:block h-5 w-10 rounded-full sp-skeleton-purple" />
              </div>
            </div>

            {/* Center: Floating Pill Nav */}
            <div className="hidden lg:flex items-center gap-1 p-1.5 sp-pill-surface">
              <div className="h-9 w-24 rounded-full sp-skeleton-purple" />
              <div className="h-9 w-24 rounded-full sp-skeleton" />
              <div className="h-9 w-24 rounded-full sp-skeleton" />
              <div className="h-9 w-28 rounded-full sp-skeleton" />
              <div className="h-9 w-20 rounded-full sp-skeleton" />
            </div>

            {/* Right: Search/Bell Capsule + Profile Pill */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="hidden sm:flex items-center gap-1 p-1.5 sp-pill-surface">
                <div className="w-9 h-9 rounded-full sp-skeleton" />
                <span className="h-4 w-px bg-[var(--sp-hairline)]" aria-hidden="true" />
                <div className="w-9 h-9 rounded-full sp-skeleton" />
              </div>
              <div className="flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 sp-pill-surface">
                <div className="w-9 h-9 rounded-full sp-skeleton shrink-0" />
                <div className="hidden sm:flex flex-col gap-1.5">
                  <div className="h-3 w-20 rounded-full sp-skeleton" />
                  <div className="h-2.5 w-14 rounded-full sp-skeleton" />
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Desktop Left Vertical Rail — exact 3 stacked capsules matching PortalShell */}
        <aside className="hidden lg:flex fixed left-5 top-[76px] bottom-4 z-30 flex-col items-center justify-between gap-2 w-[56px]">
          <div className="flex flex-col items-center gap-2.5">
            {/* Theme Toggle Capsule (Sun / Moon) */}
            <div className="flex flex-col items-center gap-1 p-1.5 sp-pill-surface">
              <div className="w-9 h-9 rounded-full sp-skeleton" />
              <div className="w-9 h-9 rounded-full sp-skeleton" />
            </div>

            {/* Primary Nav Icon Capsule */}
            <div className="flex flex-col items-center gap-1 p-1.5 bg-[var(--sp-white)] border border-[var(--sp-hairline)] rounded-full">
              <div className="w-10 h-10 rounded-full sp-skeleton-purple" />
              <div className="w-10 h-10 rounded-full sp-skeleton" />
              <div className="w-10 h-10 rounded-full sp-skeleton" />
              <div className="w-10 h-10 rounded-full sp-skeleton" />
              <div className="w-10 h-10 rounded-full sp-skeleton" />
              <div className="w-10 h-10 rounded-full sp-skeleton" />
            </div>
          </div>

          {/* Bottom Sign-out Pill */}
          <div className="flex flex-col items-center p-1.5 sp-pill-surface">
            <div className="w-9 h-9 rounded-full sp-skeleton" />
          </div>
        </aside>

        {/* Main Workspace Area — exact offset & bento grid matching all 4 portals */}
        <main className="w-full pt-[72px] lg:pt-[76px] lg:pl-[72px] pb-6 min-w-0 space-y-4">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-2">
              <div className="h-8 w-52 sm:w-64 rounded-xl sp-skeleton" />
              <div className="h-4 w-64 sm:w-96 rounded-full sp-skeleton" />
            </div>
            <div className="sm:hidden h-10 w-full rounded-full sp-skeleton-purple" />
          </div>

          {/* 12-Col Bento Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
            {/* LEFT COLUMN (4 cols) */}
            <div className="xl:col-span-4 flex flex-col gap-4 min-w-0">
              {/* 1. Primary Hero Summary Card */}
              <section className="sp-card p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-4 w-28 rounded-full sp-skeleton" />
                  <div className="h-6 w-20 rounded-full sp-skeleton-purple" />
                </div>

                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-2.5">
                    <div className="h-12 w-20 rounded-xl sp-skeleton" />
                    <div className="h-4 w-20 rounded-full sp-skeleton" />
                  </div>
                  <div className="h-6 w-24 rounded-full sp-skeleton" />
                </div>

                <div className="flex items-center gap-2">
                  <div className="h-5 w-12 rounded-full sp-skeleton-purple" />
                  <div className="h-3.5 w-44 rounded-full sp-skeleton" />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="h-11 rounded-full sp-skeleton-purple" />
                  <div className="h-11 rounded-full sp-skeleton" />
                </div>

                {/* Inner Recessed Summary Tray (3 mini cards) */}
                <div className="sp-tile p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="h-3.5 w-20 rounded-full sp-skeleton" />
                    <div className="h-3 w-16 rounded-full sp-skeleton" />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] p-3 space-y-2.5"
                      >
                        <div className="w-6 h-6 rounded-full sp-skeleton-purple" />
                        <div className="h-5 w-8 rounded-md sp-skeleton" />
                        <div className="h-2.5 w-12 rounded-full sp-skeleton" />
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* 2. Progress Bar Card */}
              <section className="sp-card p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="space-y-1.5">
                    <div className="h-4 w-32 rounded-full sp-skeleton" />
                    <div className="h-3 w-44 rounded-full sp-skeleton" />
                  </div>
                  <div className="h-7 w-14 rounded-full sp-skeleton-purple" />
                </div>
                <div className="h-4.5 w-full rounded-full sp-skeleton" />
                <div className="flex items-center gap-4">
                  <div className="h-3 w-16 rounded-full sp-skeleton" />
                  <div className="h-3 w-16 rounded-full sp-skeleton" />
                  <div className="h-3 w-16 rounded-full sp-skeleton" />
                </div>
              </section>

              {/* 3. Bottom Badge / Pass Card */}
              <section className="sp-card p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <div className="h-4 w-28 rounded-full sp-skeleton" />
                  <div className="h-8 w-20 rounded-full sp-skeleton" />
                </div>
                <div className="rounded-[20px] sp-skeleton-purple h-[140px] w-full" />
              </section>
            </div>

            {/* RIGHT COLUMN (8 cols) */}
            <div className="xl:col-span-8 flex flex-col gap-4 min-w-0">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* 2x2 KPI Bento Grid */}
                <section className="lg:col-span-6 sp-card p-3 grid grid-cols-2 gap-3">
                  <div className="rounded-[20px] sp-skeleton-purple p-4 flex flex-col justify-between min-h-[126px]">
                    <div className="flex items-center justify-between">
                      <div className="h-4 w-20 rounded-full bg-white/25" />
                      <div className="w-8 h-8 rounded-full bg-white/20" />
                    </div>
                    <div className="space-y-2">
                      <div className="h-8 w-12 rounded-lg bg-white/30" />
                      <div className="h-5 w-24 rounded-full bg-white/20" />
                    </div>
                  </div>
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="sp-tile p-4 flex flex-col justify-between min-h-[126px]"
                    >
                      <div className="flex items-center justify-between">
                        <div className="h-4 w-20 rounded-full sp-skeleton" />
                        <div className="w-8 h-8 rounded-full sp-skeleton" />
                      </div>
                      <div className="space-y-2">
                        <div className="h-8 w-12 rounded-lg sp-skeleton" />
                        <div className="h-5 w-24 rounded-full sp-skeleton" />
                      </div>
                    </div>
                  ))}
                </section>

                {/* Activity Chart Card */}
                <section className="lg:col-span-6 sp-card p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1.5">
                      <div className="h-4 w-36 rounded-full sp-skeleton" />
                      <div className="h-3 w-48 rounded-full sp-skeleton" />
                    </div>
                    <div className="h-4 w-24 rounded-full sp-skeleton" />
                  </div>
                  <div className="sp-tile p-4 flex-1 min-h-[196px] flex items-end justify-between gap-3">
                    {[38, 68, 52, 86, 48, 72, 58].map((h, i) => (
                      <div
                        key={i}
                        className="flex-1 flex flex-col items-center justify-end gap-2 h-full"
                      >
                        <div
                          className="w-full max-w-[30px] rounded-[6px] sp-skeleton-purple"
                          style={{ height: `${h}%` }}
                        />
                        <div className="h-2.5 w-6 rounded-full sp-skeleton" />
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Recent Activity Table Card */}
              <section className="sp-card overflow-hidden flex-1 flex flex-col">
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="h-4 w-44 rounded-full sp-skeleton" />
                    <div className="h-3 w-56 rounded-full sp-skeleton" />
                  </div>
                  <div className="h-10 w-full sm:w-60 rounded-full sp-skeleton" />
                </div>

                {/* Table Header */}
                <div className="px-5 py-3 bg-[var(--sp-gray)]/70 dark:bg-white/[0.04] flex items-center justify-between gap-4 border-y border-[var(--sp-hairline)]">
                  <div className="h-3 w-16 rounded-full sp-skeleton" />
                  <div className="h-3 w-24 rounded-full sp-skeleton hidden sm:block" />
                  <div className="h-3 w-20 rounded-full sp-skeleton hidden md:block" />
                  <div className="h-3 w-16 rounded-full sp-skeleton" />
                  <div className="h-3 w-16 rounded-full sp-skeleton hidden sm:block" />
                </div>

                {/* Table Rows */}
                <div className="divide-y divide-[var(--sp-hairline)]">
                  {[0, 1, 2, 3, 4].map((row) => (
                    <div
                      key={row}
                      className="px-5 py-3.5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-[74px] h-6 rounded-lg sp-skeleton shrink-0" />
                        <div className="space-y-1.5 min-w-0 flex-1 max-w-[200px]">
                          <div className="h-3.5 w-full rounded-full sp-skeleton" />
                          <div className="h-2.5 w-2/3 rounded-full sp-skeleton" />
                        </div>
                      </div>
                      <div className="h-6 w-20 rounded-full sp-skeleton-purple shrink-0" />
                      <div className="h-3.5 w-20 rounded-full sp-skeleton hidden sm:block shrink-0" />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
