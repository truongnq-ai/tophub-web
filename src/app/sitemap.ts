import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/config/constants";
import { getAllCalculatorTools } from "@/content/calculators/registry";
import { apiClient } from "@/lib/api-client";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();
  const isCodexEnabled = process.env.NEXT_PUBLIC_ENABLE_CODEX === "true";

  const staticPaths: Array<{
    path: string;
    priority: number;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  }> = [
    { path: "", priority: 1.0, changeFrequency: "daily" },
    { path: "/calculators", priority: 0.9, changeFrequency: "weekly" },
    { path: "/guides", priority: 0.9, changeFrequency: "daily" },
    ...(isCodexEnabled
      ? [
          {
            path: "/guides/codex",
            priority: 0.85,
            changeFrequency: "weekly" as const,
          },
        ]
      : []),
    { path: "/check", priority: 0.8, changeFrequency: "daily" },
    { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
    { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  ];

  const entries: MetadataRoute.Sitemap = [];

  const pushLocalizedPair = (
    subPath: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
    lastModified: Date = now
  ) => {
    const viUrl = `${siteUrl}${subPath}`;
    const enUrl = `${siteUrl}/en${subPath}`;

    entries.push({
      url: viUrl,
      lastModified,
      changeFrequency,
      priority,
      alternates: {
        languages: {
          vi: viUrl,
          en: enUrl,
        },
      },
    });

    entries.push({
      url: enUrl,
      lastModified,
      changeFrequency,
      priority,
      alternates: {
        languages: {
          vi: viUrl,
          en: enUrl,
        },
      },
    });
  };

  for (const item of staticPaths) {
    pushLocalizedPair(item.path, item.priority, item.changeFrequency);
  }

  for (const tool of getAllCalculatorTools()) {
    pushLocalizedPair(
      `/calculators/${tool.categorySlug}/${tool.slug}`,
      0.85,
      "weekly"
    );
  }

  try {
    const res = await apiClient.getGuidesSitemap();
    if (res.success && res.data) {
      for (const topic of res.data.topics) {
        const mod = new Date(topic.updated_at);
        pushLocalizedPair(
          `/guides/${topic.slug}`,
          0.8,
          "daily",
          Number.isNaN(mod.getTime()) ? now : mod
        );
      }
      for (const post of res.data.posts) {
        const mod = new Date(post.updated_at);
        pushLocalizedPair(
          `/guides/${post.topic_slug}/${post.slug}`,
          0.8,
          "weekly",
          Number.isNaN(mod.getTime()) ? now : mod
        );
      }
    }
  } catch {
    // Graceful fallback: keep static & calculator URLs if guides API is temporarily unreachable
  }

  return entries;
}
