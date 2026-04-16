interface FieldErrorProps {
  id?: string | undefined;
  message?: string | undefined;
}

export function FieldError({ id, message }: FieldErrorProps) {
  if (!message) {
    return null;
  }

  return (
    <p
      id={id}
      aria-live="polite"
      className="text-sm text-danger-foreground"
    >
      {message}
    </p>
  );
}
