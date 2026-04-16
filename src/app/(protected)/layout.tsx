import type { ReactNode } from "react";

import { requireAuthenticatedUser } from "@/features/auth/server/session";

interface ProtectedLayoutProps {
  children: ReactNode;
}

export default async function ProtectedLayout({
  children,
}: ProtectedLayoutProps) {
  await requireAuthenticatedUser();

  return children;
}

