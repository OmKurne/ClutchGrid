import type { Metadata } from "next";

import { siteConfig } from "@/lib/site";

interface CreatePageMetadataInput {
  title?: string;
  description?: string;
  path?: string;
  keywords?: string[];
}

function buildMetadataTitle(title: string | undefined) {
  if (!title) {
    return siteConfig.name;
  }

  return `${title} | ${siteConfig.name}`;
}

export function createPageMetadata(
  input: CreatePageMetadataInput = {},
): Metadata {
  const description = input.description ?? siteConfig.description;
  const title = input.title ?? siteConfig.name;
  const keywords = Array.from(
    new Set([...siteConfig.seo.keywords, ...(input.keywords ?? [])]),
  );

  return {
    title,
    description,
    keywords,
    applicationName: siteConfig.name,
    category: siteConfig.category,
    alternates: input.path ? { canonical: input.path } : undefined,
    openGraph: {
      title: buildMetadataTitle(input.title),
      description,
      type: "website",
      siteName: siteConfig.name,
      ...(input.path ? { url: input.path } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: buildMetadataTitle(input.title),
      description,
    },
  };
}
