import Link from "next/link";

import { siteConfig } from "@/lib/site";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <div className="theme-panel p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">
          Missing route
        </p>
        <h1 className="mt-4 font-display text-4xl font-semibold text-ink">
          This {siteConfig.name} workspace page does not exist.
        </h1>
        <p className="mt-4 text-base leading-7 text-muted">
          Head back home to open the dashboard, imports workspace, weekly plans,
          team finder, VOD review, tournaments, or the comp planner.
        </p>
        <Link
          href="/"
          className="theme-button-primary mt-8 inline-flex w-fit"
        >
          Return to Clutchgrid
        </Link>
      </div>
    </main>
  );
}
