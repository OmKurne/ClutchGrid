import type { ReactNode } from "react";

import { themeClasses } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: "ready" | "foundation" | "planned";
  children?: ReactNode;
}

const statusStyles = {
  ready: "border-accent/45 bg-accent/16 text-accent ring-accent/20",
  foundation:
    "border-success/40 bg-success/14 text-success-foreground ring-success/20",
  planned: "border-border/55 bg-panel-muted/84 text-muted ring-border/20",
} as const;

export function StatusBadge({ status, children }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        `inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] ring-1 ${themeClasses.cardHover}`,
        statusStyles[status],
      )}
    >
      {children ?? status}
    </span>
  );
}
