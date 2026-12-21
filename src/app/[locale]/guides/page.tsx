import React from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { buildPageAlternates } from "@/config/constants";
import type { GuideLocale } from "@/content/guides/types";
import { getPublicGuideTopicsAction } from "@/actions/guides";
import { GuidesHubClient } from "@/components/guides/guides-hub-client";

export const dynamic = "force-dynamic";

interface GuidesHubPageProps {
  params: {
    locale: string;
  };
}

export async function generateMetadata({
  params: { locale },
}: GuidesHubPageProps): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Guides" });
  const isVi = locale === "vi";
  const title = isVi
    ? "Cẩm Nang Top Heroes Toàn Tập — Chiến Thuật, Đội Hình & Lộ Trình Chuẩn Meta | TopHub"
    : "Top Heroes Complete Strategy Guides — Meta Lineups, Tier List & Server Roadmap | TopHub";
  const description = t("hubDescription");

  return {
    title,
    description,
    alternates: buildPageAlternates(locale, "/guides"),
    openGraph: {
      title,
      description,
      type: "website",
      locale: isVi ? "vi_VN" : "en_US",
    },
  };
}

export default async function GuidesHubPage({
  params: { locale },
}: GuidesHubPageProps) {
  setRequestLocale(locale);
  const safeLocale: GuideLocale = locale === "en" ? "en" : "vi";

  const res = await getPublicGuideTopicsAction({ sort: "latest", limit: 6 });
  const initialTopics = res.success && res.data?.topics ? res.data.topics : [];
  const initialLoadError = res.success
    ? null
    : res.error?.message ||
      (safeLocale === "vi"
        ? "Không thể tải danh sách cẩm nang."
        : "Failed to load guides directory.");

  return (
    <GuidesHubClient
      locale={safeLocale}
      initialTopics={initialTopics}
      initialLoadError={initialLoadError}
    />
  );
}
