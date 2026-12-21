import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { buildPageAlternates } from "@/config/constants";
import type { GuideLocale } from "@/content/guides/types";
import type { GuideSortOption } from "@/types/api";
import { getPublicGuideTopicPostsAction } from "@/actions/guides";
import { GuidesTopicClient } from "@/components/guides/guides-topic-client";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/routing";

export const dynamic = "force-dynamic";

interface GuideCategoryPageProps {
  params: {
    locale: string;
    category: string;
  };
  searchParams?: Record<string, string | string[] | undefined>;
}

function parseSortParam(raw: string | string[] | undefined): GuideSortOption {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (
    val === "latest" ||
    val === "views" ||
    val === "likes" ||
    val === "interactions"
  ) {
    return val;
  }
  return "latest";
}

function parsePageParam(raw: string | string[] | undefined): number {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const n = Number(val);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

function parseQueryParam(raw: string | string[] | undefined): string {
  const val = Array.isArray(raw) ? raw[0] : raw;
  return typeof val === "string" ? val.trim() : "";
}

export async function generateMetadata({
  params: { locale, category },
}: GuideCategoryPageProps): Promise<Metadata> {
  const safeLocale: GuideLocale = locale === "en" ? "en" : "vi";
  const res = await getPublicGuideTopicPostsAction(category, {
    sort: "latest",
    page: 1,
    limit: 6,
  });

  if (!res.success || !res.data?.topic) {
    return {
      title: "Not Found | Top Heroes Guides",
    };
  }

  const topic = res.data.topic;
  const rawTitle = safeLocale === "en" ? topic.name_en : topic.name_vi;
  const cleanTitle = rawTitle.replace(/^\d+\.\s*/, "").trim();
  const title =
    safeLocale === "en"
      ? `${cleanTitle} — Top Heroes Strategy Guide | TopHub`
      : `${cleanTitle} — Cẩm Nang Top Heroes | TopHub`;
  const description = safeLocale === "en" ? topic.desc_en : topic.desc_vi;

  return {
    title,
    description,
    alternates: buildPageAlternates(safeLocale, `/guides/${topic.slug}`),
    openGraph: {
      title,
      description,
      type: "website",
      locale: safeLocale === "vi" ? "vi_VN" : "en_US",
    },
  };
}

export default async function GuideCategoryPage({
  params: { locale, category },
  searchParams,
}: GuideCategoryPageProps) {
  setRequestLocale(locale);
  const safeLocale: GuideLocale = locale === "en" ? "en" : "vi";

  const sort = parseSortParam(searchParams?.sort);
  const page = parsePageParam(searchParams?.page);
  const q = parseQueryParam(searchParams?.q);

  const res = await getPublicGuideTopicPostsAction(category, {
    sort,
    page,
    limit: 15,
    q: q || undefined,
  });

  if (!res.success) {
    if (res.error?.code === "TOPIC_NOT_FOUND" || res.error?.code === "HTTP_404") {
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
              ? "Không thể tải dữ liệu chuyên mục. Vui lòng thử lại."
              : "Failed to load topic articles. Please try again.")}
        </p>
        <Button asChild variant="outline" className="min-h-[44px] rounded-xl">
          <Link href="/guides">
            {safeLocale === "vi" ? "Quay lại Cẩm Nang" : "Back to Guides"}
          </Link>
        </Button>
      </div>
    );
  }

  if (!res.data) {
    notFound();
  }

  return (
    <GuidesTopicClient
      locale={safeLocale}
      initialData={res.data}
      initialSort={sort}
      initialQuery={q}
    />
  );
}
