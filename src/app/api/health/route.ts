import { NextResponse } from "next/server";

import { dashboardModules } from "@/features/dashboard/module-registry";
import { env } from "@/server/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    appName: env.APP_NAME,
    release: env.APP_RELEASE,
    environment: env.NODE_ENV,
    logLevel: env.LOG_LEVEL,
    moduleCount: dashboardModules.length,
    timestamp: new Date().toISOString(),
  });
}
