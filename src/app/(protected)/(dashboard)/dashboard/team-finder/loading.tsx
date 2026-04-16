export default function TeamFinderLoading() {
  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      <div className="animate-pulse space-y-8">
        <div className="space-y-3">
          <div className="h-4 w-36 rounded-full bg-slate-200" />
          <div className="h-10 w-64 rounded-full bg-slate-200" />
          <div className="h-6 max-w-3xl rounded-full bg-slate-200" />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <div className="space-y-6">
            <div className="h-[38rem] rounded-[2rem] bg-slate-200" />
            <div className="h-72 rounded-[2rem] bg-slate-200" />
            <div className="h-80 rounded-[2rem] bg-slate-200" />
          </div>
          <div className="space-y-6">
            <div className="h-64 rounded-[2rem] bg-slate-200" />
            <div className="h-64 rounded-[2rem] bg-slate-200" />
            <div className="h-64 rounded-[2rem] bg-slate-200" />
          </div>
        </div>
      </div>
    </main>
  );
}
