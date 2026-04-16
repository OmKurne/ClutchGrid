import type { ZodError } from "zod";

export type FormStatus = "idle" | "error" | "success";

export interface FormActionState<TField extends string = string> {
  status: FormStatus;
  message?: string;
  fieldErrors?: Partial<Record<TField, string[]>>;
}

export const initialFormState: FormActionState = {
  status: "idle",
};

export function createErrorState<TField extends string>(
  message: string,
  fieldErrors?: Partial<Record<TField, string[]>>,
): FormActionState<TField> {
  if (!fieldErrors) {
    return {
      status: "error",
      message,
    };
  }

  return {
    status: "error",
    message,
    fieldErrors: fieldErrors,
  };
}

export function createSuccessState<TField extends string>(
  message: string,
): FormActionState<TField> {
  return {
    status: "success",
    message,
  };
}

export function flattenFieldErrors<TField extends string>(
  error: ZodError,
): Partial<Record<TField, string[]>> {
  return error.flatten().fieldErrors as Partial<Record<TField, string[]>>;
}
