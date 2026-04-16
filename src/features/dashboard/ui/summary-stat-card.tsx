import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface SummaryStatCardProps {
  title: string;
  value?: string;
  description?: string;
  eyebrow?: string;
  tone?: "default" | "positive" | "negative";
  children?: ReactNode;
}

const toneStyles = {
  default: "border-border/55 bg-panel/80 text-ink",
  positive: "border-success/40 bg-success/12 text-success-foreground",
  negative: "border-danger/40 bg-danger/12 text-danger-foreground",
} as const;

export function SummaryStatCard({
  title,
  value,
  description,
  eyebrow,
  tone = "default",
  children,
}: SummaryStatCardProps) {
  return (
    <article
      className={cn(
        "rounded-[1.65rem] border px-5 py-5 shadow-panel",
        toneStyles[tone],
      )}
    >
      {eyebrow ? (
        <p className="theme-eyebrow">
          {eyebrow}
        </p>
      ) : null}
      <p className="mt-1 text-sm font-medium">{title}</p>
      {value ? (
        <p className="mt-3 font-display text-3xl font-semibold tracking-tight">
          {value}
        </p>
      ) : null}
      {description ? (
        <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
      ) : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </article>
  );
}
