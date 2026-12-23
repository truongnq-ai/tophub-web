"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Copy,
  Eye,
  Flame,
  Heart,
  Info,
  MessageSquare,
  Pin,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { useUidSession } from "@/hooks/use-uid-session";
import {
  recordGuidePostViewAction,
  toggleGuidePostLikeAction,
} from "@/actions/guides";
import type { GuideLocale } from "@/content/guides/types";
import type { PublicGuidePostDetailResponse } from "@/types/api";
import { extractMarkdownToc } from "@/lib/guide-markdown";
import { formatLocalizedDate } from "@/lib/timezone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  resolveLocalizedPostDetail,
  resolveLocalizedPostSummary,
  resolveLocalizedTopicName,
} from "./guide-locale-utils";
import { GuideMarkdownRenderer } from "./markdown/guide-markdown-renderer";
import { GuidesToc } from "./guides-toc";
import { ProContentGate } from "./pro-content-gate";
import { GuideCommentsSection } from "./guide-comments-section";

interface GuidePostDetailClientProps {
  locale: GuideLocale;
  detail: PublicGuidePostDetailResponse;
}

export function GuidePostDetailClient({
  locale,
  detail,
}: GuidePostDetailClientProps) {
  const { topic, post, adjacent } = detail;
  const { activeAccount } = useUidSession();

  const { name: topicName } = resolveLocalizedTopicName(topic, locale);
  const { title, summary, contentMd, fallbackFromLocale } =
    resolveLocalizedPostDetail(post, locale);

  const tocItems = useMemo(() => extractMarkdownToc(contentMd), [contentMd]);

  const [viewCount, setViewCount] = useState(post.view_count);
  const [liked, setLiked] = useState(post.viewer_has_liked);
  const [likeCount, setLikeCount] = useState(post.like_count);
  const [likeNotice, setLikeNotice] = useState<string | null>(null);
  const [isLiking, setIsLiking] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const recordedPostIdRef = useRef<string | null>(null);

  useEffect(() => {
    setViewCount(post.view_count);
    setLiked(post.viewer_has_liked);
    setLikeCount(post.like_count);
  }, [post.id, post.view_count, post.viewer_has_liked, post.like_count]);

  useEffect(() => {
    if (recordedPostIdRef.current === post.id) return;
    recordedPostIdRef.current = post.id;
    void recordGuidePostViewAction(post.id)
      .then((res) => {
        if (res.success && res.data && typeof res.data.view_count === "number") {
          setViewCount(res.data.view_count);
        }
      })
      .catch(() => {
        // Ignore non-fatal view counter error
      });
  }, [post.id]);

  const handleToggleLike = async () => {
    if (!activeAccount?.uid) {
      setLikeNotice(
        locale === "vi"
          ? "Vui lòng nhập Game UID ở Trang Chủ để thích bài viết."
          : "Please enter your Game UID on the Home page to like this guide."
      );
      return;
    }

    setLikeNotice(null);
    const prevLiked = liked;
    const prevCount = likeCount;
    setLiked(!prevLiked);
    setLikeCount(Math.max(0, prevCount + (prevLiked ? -1 : 1)));
    setIsLiking(true);

    try {
      const res = await toggleGuidePostLikeAction(post.id, activeAccount.uid);
      if (res.success && res.data) {
        setLiked(res.data.liked);
        setLikeCount(res.data.like_count);
      } else {
        setLiked(prevLiked);
        setLikeCount(prevCount);
        setLikeNotice(
          res.error?.message ||
            (locale === "vi"
              ? "Không thể cập nhật lượt thích."
              : "Could not update like status.")
        );
      }
    } catch {
      setLiked(prevLiked);
      setLikeCount(prevCount);
    } finally {
      setIsLiking(false);
    }
  };

  const handleCopyLink = async () => {
    if (typeof window === "undefined" || !navigator?.clipboard) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const renderedBody = (
    <GuideMarkdownRenderer markdown={contentMd} locale={locale} />
  );

  return (
    <div
      className={cn(
        "relative min-w-0 w-full space-y-6 pb-24 xl:pb-16",
        tocItems.length > 0 && "xl:pr-28"
      )}
    >
      <GuidesToc
        tocItems={tocItems}
        articleKey={`${topic.slug}/${post.slug}`}
      />

      <article className="space-y-6">
        <header
          data-testid="post-detail-header"
          className="rounded-3xl border border-border/70 bg-card/80 p-4 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-sans text-muted-foreground">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <Link
                href="/guides"
                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 hover:text-amber-500 transition-colors font-medium"
              >
                <BookOpen className="h-4 w-4 text-amber-500" />
                <span>{locale === "vi" ? "Cẩm Nang" : "Guides"}</span>
              </Link>
              <span>/</span>
              <Link
                href={`/guides/${topic.slug}`}
                className="hover:text-amber-500 transition-colors font-bold text-amber-600 dark:text-amber-400 truncate"
              >
                {topicName}
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {post.is_pinned && (
                <Badge
                  variant="outline"
                  className="border-0 bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-sans font-bold gap-1"
                >
                  <Pin className="h-3 w-3" />
                  <span>{locale === "vi" ? "Ghim" : "Pinned"}</span>
                </Badge>
              )}
              {post.badge === "HOT" && (
                <Badge
                  variant="outline"
                  className="border-0 bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-sans font-bold gap-1"
                >
                  <Flame className="h-3 w-3" />
                  <span>HOT</span>
                </Badge>
              )}
              {post.badge === "PRO" && (
                <Badge
                  variant="outline"
                  className="border-0 bg-purple-500/15 text-purple-700 dark:text-purple-300 text-xs font-sans font-bold"
                >
                  PRO
                </Badge>
              )}
            </div>
          </div>

          <h1 className="font-heading font-black text-xl sm:text-2xl lg:text-3xl text-foreground leading-tight">
            {title}
          </h1>

          {summary && (
            <p className="font-sans text-sm sm:text-base text-muted-foreground leading-relaxed">
              {summary}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 border-t border-border/50 text-xs sm:text-sm font-sans text-muted-foreground">
            <span className="font-semibold text-foreground">
              {post.author_name}
            </span>
            <span>{formatLocalizedDate(post.published_at, locale)}</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4 text-amber-500" />
              <span className="font-mono">{post.reading_minutes}</span>
              <span>{locale === "vi" ? "phút đọc" : "min read"}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-4 w-4" />
              <span className="font-mono tabular-nums">{viewCount}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Heart className="h-4 w-4 text-rose-500" />
              <span className="font-mono tabular-nums">{likeCount}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-4 w-4 text-amber-500" />
              <span className="font-mono tabular-nums">
                {post.comment_count}
              </span>
            </span>
          </div>
        </header>

        {fallbackFromLocale && (
          <div
            data-testid="post-fallback-banner"
            className="flex items-center gap-2.5 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm font-sans text-amber-700 dark:text-amber-300"
          >
            <Info className="h-4 w-4 shrink-0" />
            <span>
              {locale === "en"
                ? "Currently available in Vietnamese only."
                : "Bài viết này hiện chỉ có bản Tiếng Anh."}
            </span>
          </div>
        )}

        {/* Single-layer flat prose canvas on mobile, subtle card on desktop */}
        <section className="px-0 sm:rounded-3xl sm:border sm:border-border/60 sm:bg-card/60 sm:p-7">
          {post.badge === "PRO" ? (
            <ProContentGate>{renderedBody}</ProContentGate>
          ) : (
            renderedBody
          )}
        </section>

        {/* Action Strip */}
        <div className="rounded-2xl bg-muted/40 sm:border sm:border-border/60 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant={liked ? "default" : "outline"}
              data-testid="post-like-button"
              disabled={isLiking}
              onClick={handleToggleLike}
              className={cn(
                "min-h-[44px] px-4 rounded-xl font-sans font-bold text-sm gap-2 cursor-pointer",
                liked && "bg-rose-500 hover:bg-rose-600 text-white border-0"
              )}
            >
              <Heart className={cn("h-4 w-4", liked && "fill-current")} />
              <span>
                {locale === "vi" ? "Hữu ích" : "Helpful"} (
                <span className="font-mono tabular-nums">{likeCount}</span>)
              </span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleCopyLink}
              className="min-h-[44px] px-4 rounded-xl font-sans font-semibold text-sm gap-2 cursor-pointer"
            >
              {copiedLink ? (
                <Check className="h-4 w-4 text-emerald-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>
                {copiedLink
                  ? locale === "vi"
                    ? "Đã sao chép"
                    : "Copied"
                  : locale === "vi"
                    ? "Sao chép link"
                    : "Copy link"}
              </span>
            </Button>
          </div>

          {likeNotice && (
            <p className="text-sm font-sans text-amber-600 dark:text-amber-400">
              {likeNotice}
            </p>
          )}
        </div>

        {/* Adjacent Navigation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {adjacent.prev ? (
            <Link
              href={`/guides/${topic.slug}/${adjacent.prev.slug}`}
              className="group rounded-2xl border border-border/70 bg-card/60 hover:border-amber-500/40 p-4 flex items-center gap-3 min-h-[64px] transition-colors"
            >
              <ArrowLeft className="h-5 w-5 text-muted-foreground group-hover:text-amber-500 shrink-0" />
              <div className="min-w-0">
                <span className="block text-xs font-sans text-muted-foreground">
                  {locale === "vi" ? "Bài trước" : "Previous Guide"}
                </span>
                <span className="block font-heading font-bold text-sm text-foreground group-hover:text-amber-500 truncate">
                  {resolveLocalizedPostSummary(adjacent.prev, locale).title}
                </span>
              </div>
            </Link>
          ) : (
            <div />
          )}

          {adjacent.next ? (
            <Link
              href={`/guides/${topic.slug}/${adjacent.next.slug}`}
              className="group rounded-2xl border border-border/70 bg-card/60 hover:border-amber-500/40 p-4 flex items-center justify-between gap-3 text-right min-h-[64px] transition-colors"
            >
              <div className="min-w-0 flex-1">
                <span className="block text-xs font-sans text-muted-foreground">
                  {locale === "vi" ? "Bài tiếp theo" : "Next Guide"}
                </span>
                <span className="block font-heading font-bold text-sm text-foreground group-hover:text-amber-500 truncate">
                  {resolveLocalizedPostSummary(adjacent.next, locale).title}
                </span>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-amber-500 shrink-0" />
            </Link>
          ) : (
            <div />
          )}
        </div>

        <GuideCommentsSection
          pageKey={`guides:${topic.slug}/${post.slug}`}
          locale={locale}
          showFeedbackNotice={false}
        />
      </article>
    </div>
  );
}
