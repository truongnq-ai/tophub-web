import React from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { buildPageAlternates } from "@/config/constants";
import type { GuideLocale } from "@/content/guides/types";
import { getPublicGuidePostDetailAction } from "@/actions/guides";
import { GuidePostDetailClient } from "@/components/guides/guide-post-detail-client";
import { resolveLocalizedPostSummary } from "@/components/guides/guide-locale-utils";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/routing";

export const dynamic = "force-dynamic";

interface GuideArticlePageProps {
  params: {
    locale: string;
    category: string;
    slug: string;
  };
}

export async function generateMetadata({
  params: { locale, category, slug },
}: GuideArticlePageProps): Promise<Metadata> {
  const safeLocale: GuideLocale = locale === "en" ? "en" : "vi";
  const res = await getPublicGuidePostDetailAction(category, slug);
  if (!res.success || !res.data?.post) {
    return {
      title: "Not Found | Top Heroes Guides",
    };
  }

  const { topic, post } = res.data;
  const resolved = resolveLocalizedPostSummary(post, safeLocale);
  const title =
    safeLocale === "en"
      ? `${resolved.title} — Top Heroes Guide | TopHub`
      : `${resolved.title} — Cẩm Nang Top Heroes | TopHub`;

  return {
    title,
    description: resolved.summary || undefined,
    alternates: buildPageAlternates(
      safeLocale,
      `/guides/${topic.slug}/${post.slug}`
    ),
    openGraph: {
      title,
      description: resolved.summary || undefined,
      type: "article",
      locale: safeLocale === "vi" ? "vi_VN" : "en_US",
    },
  };
}

export default async function GuideArticlePage({
  params: { locale, category, slug },
}: GuideArticlePageProps) {
  setRequestLocale(locale);
  const safeLocale: GuideLocale = locale === "en" ? "en" : "vi";

  const res = await getPublicGuidePostDetailAction(category, slug);
  if (!res.success) {
    if (res.error?.code === "POST_NOT_FOUND") {
      redirect(
        safeLocale === "en"
          ? `/en/guides/${category}`
          : `/guides/${category}`
      );
    }
    if (
      res.error?.code === "TOPIC_NOT_FOUND" ||
      res.error?.code === "HTTP_404"
    ) {
      notFound();
    }

    return (
      <div
        role="alert"
        className="rounded-3xl border border-rose-500/40 bg-rose-500/10 p-6 space-y-3 text-sm font-sans text-rose-700 dark:text-rose-300"
      >
        <p>
          {res.error?.message ||
            (safeLocale === "vi"
              ? "Không thể tải bài viết. Vui lòng thử lại."
              : "Failed to load guide article. Please try again.")}
        </p>
        <Button asChild variant="outline" className="min-h-[44px] rounded-xl">
          <Link href={`/guides/${category}`}>
            {safeLocale === "vi" ? "Quay lại chủ đề" : "Back to Topic"}
          </Link>
        </Button>
      </div>
    );
  }

  if (!res.data?.post) {
    notFound();
  }

  return <GuidePostDetailClient locale={safeLocale} detail={res.data} />;
}
