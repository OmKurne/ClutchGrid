import type { Metadata } from "next";
import { IBM_Plex_Sans, Oxanium } from "next/font/google";
import type { ReactNode } from "react";

import { ThemeBackdrop } from "@/components/layout/theme-backdrop";
import { siteConfig } from "@/lib/site";
import { env } from "@/server/env";

import "./globals.css";

const bodyFont = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
});

const displayFont = Oxanium({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [...siteConfig.seo.keywords],
  applicationName: siteConfig.name,
  category: siteConfig.category,
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    type: "website",
    siteName: siteConfig.name,
    url: env.NEXT_PUBLIC_APP_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
  },
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body
        className={`theme-compat ${bodyFont.variable} ${displayFont.variable} relative bg-canvas antialiased`}
      >
        <ThemeBackdrop />
        {children}
      </body>
    </html>
  );
}
