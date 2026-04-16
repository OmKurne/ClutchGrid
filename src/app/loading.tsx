export default function Loading() {
  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-10">
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-40 rounded-full bg-slate-200" />
        <div className="h-14 max-w-2xl rounded-2xl bg-slate-200" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-64 rounded-[2rem] bg-slate-200" />
          <div className="h-64 rounded-[2rem] bg-slate-200" />
        </div>
      </div>
    </main>
  );
}

