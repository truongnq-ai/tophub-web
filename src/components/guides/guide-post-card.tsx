"use client";

import React from "react";
import {
  ArrowRight,
  Clock,
  Eye,
  Flame,
  Heart,
  MessageSquare,
  Pin,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import type { GuideLocale } from "@/content/guides/types";
import type { PublicGuidePostSummary } from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { formatLocalizedDate } from "@/lib/timezone";
import { cn } from "@/lib/utils";
import { resolveLocalizedPostSummary } from "./guide-locale-utils";

interface GuidePostCardProps {
  post: PublicGuidePostSummary;
  topicSlug: string;
  locale: GuideLocale;
}

export function GuidePostCard({ post, topicSlug, locale }: GuidePostCardProps) {
  const { title, summary, fallbackFromLocale } = resolveLocalizedPostSummary(
    post,
    locale
  );
  const dateLabel = formatLocalizedDate(post.published_at, locale);

  return (
    <Link
      href={`/guides/${topicSlug}/${post.slug}`}
      className={cn(
        "group flex flex-col justify-between p-4 rounded-2xl transition-all min-h-[112px]",
        "border-0 sm:border sm:border-border/70 bg-muted/40 sm:bg-card/60 hover:bg-amber-500/10 sm:hover:border-amber-500/50"
      )}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {post.is_pinned && (
              <Badge
                variant="outline"
                className="border-0 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-sans text-xs font-bold gap-1"
              >
                <Pin className="h-3 w-3" />
                <span>{locale === "vi" ? "Ghim" : "Pinned"}</span>
              </Badge>
            )}
            {post.badge === "HOT" && (
              <Badge
                variant="outline"
                className="border-0 bg-rose-500/15 text-rose-700 dark:text-rose-300 font-sans text-xs font-bold gap-1"
              >
                <Flame className="h-3 w-3" />
                <span>HOT</span>
              </Badge>
            )}
            {post.badge === "PRO" && (
              <Badge
                variant="outline"
                className="border-0 bg-purple-500/15 text-purple-700 dark:text-purple-300 font-sans text-xs font-bold"
              >
                PRO
              </Badge>
            )}
            {fallbackFromLocale && (
              <Badge
                variant="outline"
                className="border-0 bg-muted text-muted-foreground font-sans text-xs font-semibold uppercase"
              >
                {fallbackFromLocale.toUpperCase()}
              </Badge>
            )}
          </div>

          <span className="text-xs font-sans text-muted-foreground">
            {dateLabel}
          </span>
        </div>

        <h3 className="font-heading font-bold text-base text-foreground group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-2 leading-snug">
          {title}
        </h3>

        {summary && (
          <p className="font-sans text-sm text-muted-foreground line-clamp-2 leading-relaxed">
            {summary}
          </p>
        )}
      </div>

      <div className="pt-3 mt-2 border-t border-border/40 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-1"
            title={locale === "vi" ? "Lượt đọc" : "Views"}
          >
            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-mono tabular-nums">{post.view_count}</span>
          </span>
          <span
            className="inline-flex items-center gap-1"
            title={locale === "vi" ? "Lượt thích" : "Likes"}
          >
            <Heart className="h-3.5 w-3.5 text-rose-500/80" />
            <span className="font-mono tabular-nums">{post.like_count}</span>
          </span>
          <span
            className="inline-flex items-center gap-1"
            title={locale === "vi" ? "Bình luận" : "Comments"}
          >
            <MessageSquare className="h-3.5 w-3.5 text-amber-500/80" />
            <span className="font-mono tabular-nums">{post.comment_count}</span>
          </span>
        </div>

        <span className="inline-flex items-center gap-1 font-sans font-semibold text-amber-600 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform">
          <Clock className="h-3.5 w-3.5" />
          <span className="font-mono">{post.reading_minutes}</span>
          <span>{locale === "vi" ? "phút" : "min"}</span>
          <ArrowRight className="h-3.5 w-3.5 ml-0.5" />
        </span>
      </div>
    </Link>
  );
}
