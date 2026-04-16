import type { ReactNode } from "react";

import { requireOnboardedUser } from "@/features/auth/server/session";

interface DashboardLayoutProps {
  children: ReactNode;
}

export default async function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  await requireOnboardedUser("/dashboard");

  return children;
}

