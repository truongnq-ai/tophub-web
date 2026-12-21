import { describe, expect, it, vi, afterEach } from "vitest";

vi.mock("next/font/google", () => ({
  Nunito: () => ({ variable: "font-heading" }),
  Be_Vietnam_Pro: () => ({ variable: "font-sans" }),
  JetBrains_Mono: () => ({ variable: "font-mono" }),
}));

vi.mock("next-intl/server", () => ({
  getTranslations: vi.fn(async ({ locale }: { locale: string }) => {
    return (key: string) => (locale === "en" ? `EN_${key}` : `VI_${key}`);
  }),
  getMessages: vi.fn(async () => ({})),
  setRequestLocale: vi.fn(),
}));

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(async () => null),
}));

vi.mock("@/auth", () => ({
  authOptions: {},
}));

vi.mock("@/actions/guides", () => ({
  getPublicGuideTopicPostsAction: vi.fn(async (category: string) => ({
    success: true,
    data: {
      topic: {
        id: "t1",
        slug: category,
        icon_name: "Sprout",
        sort_order: 1,
        name_vi: "1. Cẩm Nang Đầu Tay",
        name_en: "1. Beginner Handbook",
        desc_vi: "Mô tả chủ đề",
        desc_en: "Topic description",
        total_posts: 1,
      },
      featured_posts: [],
      items: [],
      total: 1,
      page: 1,
      limit: 15,
      total_pages: 1,
    },
  })),
  getPublicGuidePostDetailAction: vi.fn(
    async (category: string, slug: string) => ({
      success: true,
      data: {
        topic: {
          id: "t1",
          slug: category,
          icon_name: "Sprout",
          sort_order: 1,
          name_vi: "1. Cẩm Nang Đầu Tay",
          name_en: "1. Beginner Handbook",
          desc_vi: "Mô tả chủ đề",
          desc_en: "Topic description",
        },
        post: {
          id: "p1",
          slug,
          topic_slug: category,
          title_vi: "Bản Đồ Tổng Quan",
          title_en: "Complete Overview",
          summary_vi: "Tóm tắt",
          summary_en: "Summary",
          badge: "FREE",
          is_pinned: true,
          reading_minutes: 5,
          author_name: "TopHub Admin",
          author_type: "ADMIN",
          view_count: 10,
          like_count: 2,
          comment_count: 1,
          interaction_score: 4,
          available_locales: ["vi", "en"],
          published_at: "2026-12-21T00:00:00.000Z",
          content_md_vi: "# Tổng quan",
          content_md_en: "# Overview",
          viewer_has_liked: false,
          updated_at: "2026-12-21T00:00:00.000Z",
        },
        adjacent: { prev: null, next: null },
      },
    })
  ),
}));

vi.mock("@/lib/api-client", () => ({
  apiClient: {
    getGuidesSitemap: vi.fn(async () => ({
      success: true,
      data: {
        topics: [
          { slug: "getting-started", updated_at: "2026-12-21T00:00:00.000Z" },
        ],
        posts: [
          {
            topic_slug: "getting-started",
            slug: "overview",
            updated_at: "2026-12-21T00:00:00.000Z",
          },
        ],
      },
    })),
  },
}));

import {
  DEFAULT_SITE_URL,
  getSiteUrl,
  buildPageAlternates,
} from "@/config/constants";
import { generateMetadata as generateLayoutMetadata } from "@/app/[locale]/layout";
import { generateMetadata as generateHomeMetadata } from "@/app/[locale]/page";
import { generateMetadata as generateCalcHubMetadata } from "@/app/[locale]/calculators/page";
import { generateMetadata as generateCalcToolMetadata } from "@/app/[locale]/calculators/[category]/[slug]/page";
import { generateMetadata as generateGuidesHubMetadata } from "@/app/[locale]/guides/page";
import { generateMetadata as generateGuidesCodexMetadata } from "@/app/[locale]/guides/codex/page";
import { generateMetadata as generateGuideCategoryMetadata } from "@/app/[locale]/guides/[category]/page";
import { generateMetadata as generateGuideArticleMetadata } from "@/app/[locale]/guides/[category]/[slug]/page";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

describe("TopHeroHub Domain & Per-Route Canonical Metadata SSoT", () => {
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (originalSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
    }
  });

  it("resolves default canonical site URL to https://topherohub.com when env is unset or invalid", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(DEFAULT_SITE_URL).toBe("https://topherohub.com");
    expect(getSiteUrl()).toBe("https://topherohub.com");

    process.env.NEXT_PUBLIC_SITE_URL = "https://topherohub.com///";
    expect(getSiteUrl()).toBe("https://topherohub.com");

    process.env.NEXT_PUBLIC_SITE_URL = "ftp://invalid-protocol.com";
    expect(getSiteUrl()).toBe("https://topherohub.com");

    process.env.NEXT_PUBLIC_SITE_URL = "not-a-valid-url";
    expect(getSiteUrl()).toBe("https://topherohub.com");
  });

  it("builds accurate bilingual canonical and hreflang alternates for root and sub-routes", () => {
    expect(buildPageAlternates("vi", "")).toEqual({
      canonical: "/",
      languages: { vi: "/", en: "/en", "x-default": "/" },
    });
    expect(buildPageAlternates("en", "/")).toEqual({
      canonical: "/en",
      languages: { vi: "/", en: "/en", "x-default": "/" },
    });
    expect(
      buildPageAlternates("vi", "/calculators/heroes/hero-stars")
    ).toEqual({
      canonical: "/calculators/heroes/hero-stars",
      languages: {
        vi: "/calculators/heroes/hero-stars",
        en: "/en/calculators/heroes/hero-stars",
        "x-default": "/calculators/heroes/hero-stars",
      },
    });
    expect(
      buildPageAlternates("en", "calculators/heroes/hero-stars/")
    ).toEqual({
      canonical: "/en/calculators/heroes/hero-stars",
      languages: {
        vi: "/calculators/heroes/hero-stars",
        en: "/en/calculators/heroes/hero-stars",
        "x-default": "/calculators/heroes/hero-stars",
      },
    });
  });

  it("sets metadataBase on LocaleLayout without hardcoding root canonical that would pollute child routes", async () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const layoutMeta = await generateLayoutMetadata({
      params: { locale: "vi" },
    });
    expect(layoutMeta.metadataBase?.toString()).toBe(
      "https://topherohub.com/"
    );
    expect(layoutMeta.alternates).toBeUndefined();

    const homeViMeta = await generateHomeMetadata({
      params: { locale: "vi" },
    });
    expect(homeViMeta.alternates?.canonical).toBe("/");

    const homeEnMeta = await generateHomeMetadata({
      params: { locale: "en" },
    });
    expect(homeEnMeta.alternates?.canonical).toBe("/en");
  });

  it("resolves canonical URLs for hubs, calculator tools, guide category aliases, and guide article aliases", async () => {
    const calcHubMeta = await generateCalcHubMetadata({
      params: { locale: "vi" },
    });
    expect(calcHubMeta.alternates?.canonical).toBe("/calculators");

    const calcMeta = await generateCalcToolMetadata({
      params: { locale: "en", category: "castle-tech", slug: "main-castle" },
    });
    expect(calcMeta.alternates?.canonical).toBe(
      "/en/calculators/castle-tech/construction"
    );

    const guidesHubMeta = await generateGuidesHubMetadata({
      params: { locale: "en" },
    });
    expect(guidesHubMeta.alternates?.canonical).toBe("/en/guides");
    expect(String(guidesHubMeta.title)).toContain("Top Heroes");

    const codexMeta = await generateGuidesCodexMetadata({
      params: { locale: "vi" },
    });
    expect(codexMeta.alternates?.canonical).toBe("/guides/codex");
    expect(String(codexMeta.title)).toContain("Top Heroes");

    const catMeta = await generateGuideCategoryMetadata({
      params: { locale: "vi", category: "getting-started" },
    });
    expect(catMeta.alternates?.canonical).toBe("/guides/getting-started");
    expect(String(catMeta.title)).toContain("Top Heroes");
    expect(String(catMeta.title)).not.toMatch(/^\d+\.\s/);

    const overviewArticleMeta = await generateGuideArticleMetadata({
      params: {
        locale: "vi",
        category: "getting-started",
        slug: "overview",
      },
    });
    expect(String(overviewArticleMeta.title)).toContain("Top Heroes");
    expect(overviewArticleMeta.alternates?.canonical).toBe(
      "/guides/getting-started/overview"
    );
  });
});

describe("TopHeroHub robots.txt and deduplicated sitemap.xml generation", () => {
  it("generates robots.txt pointing to https://topherohub.com/sitemap.xml and disallowing private routes", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const result = robots();
    expect(result.sitemap).toBe("https://topherohub.com/sitemap.xml");
    expect(result.host).toBe("https://topherohub.com");
    expect(result.rules).toEqual({
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin/",
        "/vi/admin/",
        "/en/admin/",
        "/dashboard",
        "/vi/dashboard",
        "/en/dashboard",
      ],
    });
  });

  it("generates deduplicated sitemap.xml with canonical https://topherohub.com URLs including dynamic topics and posts", async () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    const uniqueUrls = new Set(urls);

    expect(urls.length).toBe(uniqueUrls.size);
    expect(urls).toContain("https://topherohub.com");
    expect(urls).toContain("https://topherohub.com/en");
    expect(urls).toContain("https://topherohub.com/calculators");
    expect(urls).toContain("https://topherohub.com/guides");
    expect(urls).not.toContain("https://topherohub.com/guides/codex");
    expect(urls).not.toContain("https://topherohub.com/pricing");
    expect(urls).not.toContain("https://topherohub.com/giftcodes");
    expect(urls).not.toContain("https://topherohub.com/en/giftcodes");
    expect(urls).toContain(
      "https://topherohub.com/calculators/heroes/hero-stars"
    );
    expect(urls).toContain(
      "https://topherohub.com/guides/getting-started"
    );
    expect(urls).toContain(
      "https://topherohub.com/guides/getting-started/overview"
    );
    expect(
      urls.every((u) => u.startsWith("https://topherohub.com"))
    ).toBe(true);
    expect(
      urls.some((u) => u.includes("/admin") || u.includes("/dashboard"))
    ).toBe(false);
  });
});
