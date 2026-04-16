import type { FormActionState } from "@/lib/form-state";
import { cn } from "@/lib/utils";

interface FormFeedbackProps {
  id?: string | undefined;
  state: FormActionState;
}

export function FormFeedback({ id, state }: FormFeedbackProps) {
  if (!state.message) {
    return null;
  }

  const isSuccess = state.status === "success";
  const tone = isSuccess
    ? "border-success/40 bg-success/12 text-success-foreground"
    : "border-danger/45 bg-danger/12 text-danger-foreground";

  return (
    <div
      id={id}
      role={isSuccess ? "status" : "alert"}
      aria-live={isSuccess ? "polite" : "assertive"}
      className={cn("rounded-2xl border px-4 py-3 text-sm shadow-soft", tone)}
    >
      {state.message}
    </div>
  );
}
