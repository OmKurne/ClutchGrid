"use client";

import { useActionState } from "react";

import type { Route } from "next";
import Link from "next/link";

import { FieldError } from "@/components/forms/field-error";
import { FormFeedback } from "@/components/forms/form-feedback";
import type { FormActionState } from "@/lib/form-state";
import { initialFormState } from "@/lib/form-state";
import { themeClasses } from "@/lib/theme";

import { SubmitButton } from "./submit-button";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
  action: (
    previousState: FormActionState<"email" | "password" | "confirmPassword">,
    formData: FormData,
  ) => Promise<FormActionState<"email" | "password" | "confirmPassword">>;
  redirectTo?: string;
}

function buildAlternateAuthHref(
  mode: "sign-in" | "sign-up",
  redirectTo?: string,
) {
  const basePath = mode === "sign-up" ? "/sign-in" : "/sign-up";

  if (!redirectTo) {
    return basePath as Route;
  }

  return `${basePath}?next=${encodeURIComponent(redirectTo)}` as Route;
}

export function AuthForm({
  mode,
  action,
  redirectTo,
}: AuthFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  const isSignUp = mode === "sign-up";
  const alternateHref = buildAlternateAuthHref(mode, redirectTo);
  const emailErrorId = `${mode}-email-error`;
  const passwordErrorId = `${mode}-password-error`;
  const confirmPasswordErrorId = `${mode}-confirm-password-error`;
  const feedbackId = `${mode}-form-feedback`;

  return (
    <form action={formAction} className="space-y-5">
      {redirectTo ? <input type="hidden" name="redirectTo" value={redirectTo} /> : null}

      <div className="space-y-2">
        <label htmlFor={`${mode}-email`} className="text-sm font-medium text-ink">
          Email
        </label>
        <input
          id={`${mode}-email`}
          name="email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={
            state.fieldErrors?.email ? emailErrorId : undefined
          }
          className={themeClasses.field}
          placeholder="you@example.com"
        />
        <FieldError
          id={emailErrorId}
          message={state.fieldErrors?.email?.[0]}
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor={`${mode}-password`}
          className="text-sm font-medium text-ink"
        >
          Password
        </label>
        <input
          id={`${mode}-password`}
          name="password"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          aria-invalid={Boolean(state.fieldErrors?.password)}
          aria-describedby={
            state.fieldErrors?.password ? passwordErrorId : undefined
          }
          className={themeClasses.field}
          placeholder={isSignUp ? "Create a strong password" : "Enter your password"}
        />
        <FieldError
          id={passwordErrorId}
          message={state.fieldErrors?.password?.[0]}
        />
      </div>

      {isSignUp ? (
        <div className="space-y-2">
          <label
            htmlFor="sign-up-confirm-password"
            className="text-sm font-medium text-ink"
          >
            Confirm password
          </label>
          <input
            id="sign-up-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
            aria-describedby={
              state.fieldErrors?.confirmPassword
                ? confirmPasswordErrorId
                : undefined
            }
            className={themeClasses.field}
            placeholder="Re-enter your password"
          />
          <FieldError
            id={confirmPasswordErrorId}
            message={state.fieldErrors?.confirmPassword?.[0]}
          />
        </div>
      ) : null}

      <FormFeedback id={feedbackId} state={state} />

      <div className="space-y-3">
        <SubmitButton
          idleLabel={isSignUp ? "Create account" : "Sign in"}
          pendingLabel={isSignUp ? "Creating account..." : "Signing in..."}
          className="w-full"
        />
        <p className="text-sm text-muted">
          {isSignUp ? "Already in Clutchgrid?" : "Need a Clutchgrid account?"}{" "}
          <Link
            href={alternateHref}
            className="font-semibold text-ink underline decoration-slate-300 underline-offset-4"
          >
            {isSignUp ? "Sign in" : "Create one"}
          </Link>
        </p>
      </div>
    </form>
  );
}
