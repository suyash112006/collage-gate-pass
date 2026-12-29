export default function PortalLoading() {
  return (
    <div className="min-h-screen portal-student bg-[var(--sp-gray)] px-3 sm:px-4 lg:px-5 pt-[76px] lg:pl-[88px] pb-6">
      <div className="space-y-4 animate-pulse">
        <div className="space-y-2">
          <div className="h-8 w-56 rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)]" />
          <div className="h-4 w-72 rounded-full bg-[var(--sp-white)]/80" />
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-4 h-72 rounded-[24px] bg-[var(--sp-white)] border border-[var(--sp-hairline)]" />
          <div className="xl:col-span-8 grid grid-cols-2 gap-4">
            <div className="h-32 rounded-[24px] bg-[var(--sp-purple)]/20" />
            <div className="h-32 rounded-[24px] bg-[var(--sp-white)] border border-[var(--sp-hairline)]" />
            <div className="col-span-2 h-36 rounded-[24px] bg-[var(--sp-white)] border border-[var(--sp-hairline)]" />
          </div>
        </div>
      </div>
    </div>
  )
}
