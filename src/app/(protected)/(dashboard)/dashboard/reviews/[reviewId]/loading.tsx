export default function ReviewDetailLoading() {
  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      <div className="animate-pulse space-y-8">
        <div className="space-y-3">
          <div className="h-4 w-36 rounded-full bg-slate-200" />
          <div className="h-10 w-72 rounded-full bg-slate-200" />
          <div className="h-6 max-w-3xl rounded-full bg-slate-200" />
        </div>

        <div className="h-52 rounded-[2rem] bg-slate-200" />

        <div className="grid gap-6 xl:grid-cols-[0.84fr_1.16fr]">
          <div className="space-y-6">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-80 rounded-[2rem] bg-slate-200" />
            ))}
          </div>
          <div className="h-[48rem] rounded-[2rem] bg-slate-200" />
        </div>
      </div>
    </main>
  );
}
