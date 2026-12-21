import React from "react";
import { setRequestLocale } from "next-intl/server";
import type { GuideLocale } from "@/content/guides/types";
import { getPublicGuideTopicsAction } from "@/actions/guides";
import { GuidesShell } from "@/components/guides/guides-shell";

interface GuidesLayoutProps {
  children: React.ReactNode;
  params: {
    locale: string;
  };
}

export default async function GuidesLayout({
  children,
  params: { locale },
}: GuidesLayoutProps) {
  setRequestLocale(locale);
  const safeLocale: GuideLocale = locale === "en" ? "en" : "vi";

  const res = await getPublicGuideTopicsAction({ sort: "latest", limit: 6 });
  const topics = res.success && res.data?.topics ? res.data.topics : [];

  return (
    <GuidesShell locale={safeLocale} topics={topics}>
      {children}
    </GuidesShell>
  );
}
