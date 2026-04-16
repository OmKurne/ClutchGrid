import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .email("Enter a valid email address.")
  .max(254)
  .transform((value) => value.toLowerCase());

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.")
  .regex(/[A-Z]/, "Include at least one uppercase letter.")
  .regex(/[a-z]/, "Include at least one lowercase letter.")
  .regex(/[0-9]/, "Include at least one number.");

const redirectPathSchema = z
  .string()
  .trim()
  .min(1)
  .refine(
    (value) => value.startsWith("/") && !value.startsWith("//"),
    "Redirect path must stay within the application.",
  );

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required."),
  redirectTo: redirectPathSchema.optional(),
});

export const signUpSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password."),
    redirectTo: redirectPathSchema.optional(),
  })
  .superRefine((input, context) => {
    if (input.password !== input.confirmPassword) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Passwords must match.",
        path: ["confirmPassword"],
      });
    }
  });

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

export function normalizeRedirectPath(
  input: string | null | undefined,
  fallback: string,
) {
  const parsed = redirectPathSchema.safeParse(input);
  return parsed.success ? parsed.data : fallback;
}

