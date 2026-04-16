import { signOutAction } from "@/features/auth/actions";
import { themeClasses } from "@/lib/theme";

export function SignOutForm() {
  return (
    <form action={signOutAction}>
      <button type="submit" className={themeClasses.buttonSecondary}>
        Sign out
      </button>
    </form>
  );
}
