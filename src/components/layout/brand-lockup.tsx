import type { Route } from "next";
import Link from "next/link";

import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

interface BrandLockupProps {
  href?: Route;
  className?: string;
  caption?: string | null;
}

export function BrandLockup({
  href = "/",
  className,
  caption = siteConfig.productDescriptor,
}: BrandLockupProps) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-3", className)}
      aria-label={siteConfig.name}
    >
      <span
        aria-hidden="true"
        title={siteConfig.brandMark.slotLabel}
        className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/45 bg-panel-muted/88 font-display text-lg font-semibold uppercase tracking-[0.18em] text-accent shadow-glow"
      >
        {siteConfig.brandMark.monogram}
      </span>
      <span className="min-w-0 space-y-1">
        <span className="block font-display text-xl font-semibold uppercase tracking-[0.18em] text-glow text-ink">
          {siteConfig.name}
        </span>
        {caption ? (
          <span className="block text-[11px] uppercase tracking-[0.24em] text-muted">
            {caption}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
