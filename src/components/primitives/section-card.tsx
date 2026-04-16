import type { ReactNode } from "react";

import { themeClasses } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface SectionCardProps {
  title: string;
  eyebrow?: string;
  description?: string;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function SectionCard({
  title,
  eyebrow,
  description,
  action,
  children,
  className,
}: SectionCardProps) {
  return (
    <section
      className={cn(
        `${themeClasses.panel} p-6`,
        className,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          {eyebrow ? (
            <p className={themeClasses.eyebrow}>
              {eyebrow}
            </p>
          ) : null}
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold tracking-[0.03em] text-ink">
              {title}
            </h2>
            {description ? (
              <p className="max-w-2xl text-sm leading-6 text-muted">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      {children ? <div className="mt-6">{children}</div> : null}
    </section>
  );
}
