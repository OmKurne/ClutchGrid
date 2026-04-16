import type { ReactNode } from "react";

import Link from "next/link";

import { BrandLockup } from "@/components/layout/brand-lockup";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import { themeClasses } from "@/lib/theme";

interface AppShellProps {
  title: string;
  description: string;
  eyebrow?: string;
  actions?: ReactNode;
  children: ReactNode;
  hero?: ReactNode;
}

export function AppShell({
  title,
  description,
  eyebrow = "Clutchgrid workspace",
  actions,
  children,
  hero,
}: AppShellProps) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border/50 bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
          <BrandLockup caption={null} className="shrink-0" />
          <nav className="flex max-w-full items-center gap-2 overflow-x-auto whitespace-nowrap text-sm font-medium">
            {siteConfig.navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={themeClasses.navLink}
              >
                {item.label}
              </Link>
            ))}
            {actions ? <div className="ml-1 shrink-0">{actions}</div> : null}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-12">
        {hero ?? (
          <div
            className={cn(
              "mb-10 max-w-3xl space-y-3 rounded-[2rem] border border-border/45 bg-panel/52 px-6 py-6 shadow-soft backdrop-blur-md",
            )}
          >
            <p className={themeClasses.eyebrow}>{eyebrow}</p>
            <h1 className="font-display text-4xl font-semibold tracking-[0.03em] text-ink md:text-5xl">
              {title}
            </h1>
            <p className="text-base leading-7 text-muted">{description}</p>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
