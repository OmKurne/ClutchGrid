export default function ReviewsLoading() {
  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      <div className="animate-pulse space-y-8">
        <div className="space-y-3">
          <div className="h-4 w-36 rounded-full bg-slate-200" />
          <div className="h-10 w-72 rounded-full bg-slate-200" />
          <div className="h-6 max-w-3xl rounded-full bg-slate-200" />
        </div>

        <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
          <div className="space-y-6">
            <div className="h-[32rem] rounded-[2rem] bg-slate-200" />
            <div className="h-64 rounded-[2rem] bg-slate-200" />
          </div>
          <div className="space-y-6">
            <div className="h-[30rem] rounded-[2rem] bg-slate-200" />
            <div className="h-56 rounded-[2rem] bg-slate-200" />
          </div>
        </div>
      </div>
    </main>
  );
}
