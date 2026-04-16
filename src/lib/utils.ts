import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatConfidenceLabel(
  confidence: "low" | "medium" | "high",
) {
  const labels = {
    low: "Low confidence",
    medium: "Medium confidence",
    high: "High confidence",
  } as const;

  return labels[confidence];
}
