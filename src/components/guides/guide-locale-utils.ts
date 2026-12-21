import type { GuideLocale } from "@/content/guides/types";
import type { PublicGuidePostDetail, PublicGuidePostSummary } from "@/types/api";

export interface ResolvedPostDisplay {
  title: string;
  summary: string;
  fallbackFromLocale: GuideLocale | null;
}

export function resolveLocalizedPostSummary(
  post: Pick<
    PublicGuidePostSummary,
    "title_vi" | "title_en" | "summary_vi" | "summary_en" | "slug"
  >,
  locale: GuideLocale
): ResolvedPostDisplay {
  if (locale === "vi") {
    if (post.title_vi) {
      return {
        title: post.title_vi,
        summary: post.summary_vi ?? "",
        fallbackFromLocale: null,
      };
    }
    return {
      title: post.title_en ?? post.slug,
      summary: post.summary_en ?? "",
      fallbackFromLocale: post.title_en ? "en" : null,
    };
  }

  if (post.title_en) {
    return {
      title: post.title_en,
      summary: post.summary_en ?? "",
      fallbackFromLocale: null,
    };
  }
  return {
    title: post.title_vi ?? post.slug,
    summary: post.summary_vi ?? "",
    fallbackFromLocale: post.title_vi ? "vi" : null,
  };
}

export function resolveLocalizedPostDetail(
  post: PublicGuidePostDetail,
  locale: GuideLocale
): ResolvedPostDisplay & { contentMd: string } {
  const base = resolveLocalizedPostSummary(post, locale);
  if (locale === "vi") {
    const contentMd = post.content_md_vi ?? post.content_md_en ?? "";
    return { ...base, contentMd };
  }
  const contentMd = post.content_md_en ?? post.content_md_vi ?? "";
  return { ...base, contentMd };
}

export function resolveLocalizedTopicName(
  topic: { name_vi: string; name_en: string; desc_vi: string; desc_en: string },
  locale: GuideLocale
): { name: string; desc: string } {
  return locale === "en"
    ? { name: topic.name_en, desc: topic.desc_en }
    : { name: topic.name_vi, desc: topic.desc_vi };
}
