export default function WeeklyPlansLoading() {
  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      <div className="animate-pulse space-y-8">
        <div className="space-y-3">
          <div className="h-4 w-36 rounded-full bg-slate-200" />
          <div className="h-10 w-72 rounded-full bg-slate-200" />
          <div className="h-6 max-w-3xl rounded-full bg-slate-200" />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <div className="h-56 rounded-[2rem] bg-slate-200" />
            <div className="space-y-4 rounded-[2rem] bg-slate-200 p-6">
              <div className="h-24 rounded-2xl bg-white/70" />
              <div className="grid gap-4 xl:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-56 rounded-2xl bg-white/70"
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="h-72 rounded-[2rem] bg-slate-200" />
            <div className="h-64 rounded-[2rem] bg-slate-200" />
          </div>
        </div>
      </div>
    </main>
  );
}
