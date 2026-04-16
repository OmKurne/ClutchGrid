export default function OnboardingLoading() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-48 rounded-full bg-slate-200" />
        <div className="h-16 max-w-3xl rounded-2xl bg-slate-200" />
        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="h-[720px] rounded-[2rem] bg-slate-200" />
          <div className="h-[420px] rounded-[2rem] bg-slate-200" />
        </div>
      </div>
    </main>
  );
}

