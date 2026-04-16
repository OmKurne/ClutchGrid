"use client";

import type { ReactNode } from "react";

import { useFormStatus } from "react-dom";

import { themeClasses } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface SubmitButtonProps {
  idleLabel: string;
  pendingLabel: string;
  className?: string;
  variant?: "primary" | "secondary";
  icon?: ReactNode;
}

export function SubmitButton({
  idleLabel,
  pendingLabel,
  className,
  variant = "primary",
  icon,
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "disabled:cursor-not-allowed disabled:opacity-70",
        variant === "primary"
          ? themeClasses.buttonPrimary
          : themeClasses.buttonSecondary,
        className,
      )}
    >
      {icon}
      {pending ? pendingLabel : idleLabel}
    </button>
  );
}
