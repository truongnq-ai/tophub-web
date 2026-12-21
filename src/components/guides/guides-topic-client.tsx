"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flame,
  Heart,
  MessageSquare,
  Pin,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/routing";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { GuideLocale } from "@/content/guides/types";
import type {
  GuideSortOption,
  PublicGuideTopicPostsResponse,
} from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableContainer } from "@/components/ui/table-loader";
import { formatLocalizedDate } from "@/lib/timezone";
import { cn } from "@/lib/utils";
import { resolveGuideIcon } from "./guide-icon-map";
import {
  resolveLocalizedPostSummary,
  resolveLocalizedTopicName,
} from "./guide-locale-utils";
import { GuidePostCard } from "./guide-post-card";

interface GuidesTopicClientProps {
  locale: GuideLocale;
  initialData: PublicGuideTopicPostsResponse;
  initialSort: GuideSortOption;
  initialQuery: string;
}

const SORT_TABS: Array<{
  id: GuideSortOption;
  labelVi: string;
  labelEn: string;
}> = [
  { id: "latest", labelVi: "Mới nhất", labelEn: "Latest" },
  { id: "views", labelVi: "Đọc nhiều nhất", labelEn: "Most Viewed" },
  { id: "likes", labelVi: "Like nhiều nhất", labelEn: "Most Liked" },
  {
    id: "interactions",
    labelVi: "Tương tác nhiều nhất",
    labelEn: "Most Discussed",
  },
];

export function GuidesTopicClient({
  locale,
  initialData,
  initialSort,
  initialQuery,
}: GuidesTopicClientProps) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const [searchInput, setSearchInput] = useState(initialQuery);

  const { topic, featured_posts, items, total, page, total_pages } =
    initialData;
  const IconComponent = resolveGuideIcon(topic.icon_name);
  const { name, desc } = resolveLocalizedTopicName(topic, locale);

  const navigateWithParams = (next: {
    sort?: GuideSortOption;
    q?: string;
    page?: number;
  }) => {
    const qs = new URLSearchParams();
    const resolvedSort = next.sort ?? initialSort;
    const resolvedQ = next.q !== undefined ? next.q : initialQuery;
    const resolvedPage = next.page ?? 1;
    if (resolvedSort && resolvedSort !== "latest") qs.set("sort", resolvedSort);
    if (resolvedQ.trim()) qs.set("q", resolvedQ.trim());
    if (resolvedPage > 1) qs.set("page", String(resolvedPage));
    const queryStr = qs.toString() ? `?${qs.toString()}` : "";
    router.push(`/guides/${topic.slug}${queryStr}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWithParams({ q: searchInput, page: 1 });
  };

  return (
    <div className="space-y-8 pb-16">
      <header className="rounded-3xl border border-border/70 bg-card/75 p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-sans text-muted-foreground">
          <Link
            href="/guides"
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 hover:text-amber-500 transition-colors font-medium"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>
              {locale === "vi" ? "Tổng quan Cẩm Nang" : "Guides Overview"}
            </span>
          </Link>

          <Badge
            variant="outline"
            className="text-xs font-sans font-semibold gap-1"
          >
            <span className="font-mono font-bold">{topic.total_posts}</span>
            <span>{locale === "vi" ? "bài viết" : "articles"}</span>
          </Badge>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center shrink-0">
            <IconComponent className="h-6 w-6 text-amber-500" />
          </div>
          <div className="space-y-1 min-w-0">
            <h1 className="font-heading font-black text-xl sm:text-2xl lg:text-3xl text-foreground leading-tight">
              {name}
            </h1>
            <p className="font-sans text-sm sm:text-base text-muted-foreground leading-relaxed">
              {desc}
            </p>
          </div>
        </div>
      </header>

      {/* Section 1: Top 6 Highlights */}
      {featured_posts.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading font-black text-lg sm:text-xl text-foreground flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-500" />
              <span>
                {locale === "vi"
                  ? "Nổi Bật Trong Chủ Đề (Top 6)"
                  : "Featured In Topic (Top 6)"}
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {featured_posts.map((post) => (
              <GuidePostCard
                key={post.id}
                post={post}
                topicSlug={topic.slug}
                locale={locale}
              />
            ))}
          </div>
        </section>
      )}

      {/* Section 2: Paginated Forum Thread List */}
      <section className="rounded-3xl border border-border/70 bg-card/75 p-4 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-border/60">
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2 w-full lg:max-w-sm"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  locale === "vi"
                    ? "Tìm trong chủ đề..."
                    : "Search in topic..."
                }
                aria-label={
                  locale === "vi"
                    ? "Tìm bài viết trong chủ đề"
                    : "Search posts in topic"
                }
                className="h-11 pl-9 pr-9 rounded-xl bg-background border-border/70 text-base sm:text-sm"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    navigateWithParams({ q: "", page: 1 });
                  }}
                  aria-label={locale === "vi" ? "Xóa" : "Clear"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Button
              type="submit"
              variant="outline"
              className="min-h-[44px] px-4 rounded-xl font-sans font-semibold text-sm cursor-pointer"
            >
              {locale === "vi" ? "Lọc" : "Filter"}
            </Button>
          </form>

          <div
            role="group"
            aria-label={
              locale === "vi" ? "Sắp xếp danh sách bài" : "Sort topic list"
            }
            className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            {SORT_TABS.map((tab) => {
              const active = initialSort === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateWithParams({ sort: tab.id, page: 1 })}
                  aria-pressed={active}
                  className={cn(
                    "shrink-0 min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-sans font-semibold transition-colors cursor-pointer",
                    active
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40"
                      : "bg-muted/40 text-muted-foreground hover:text-foreground border border-transparent"
                  )}
                >
                  {locale === "vi" ? tab.labelVi : tab.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="font-heading font-bold text-base text-foreground">
              {initialQuery
                ? locale === "vi"
                  ? "Không tìm thấy bài viết phù hợp."
                  : "No matching articles found."
                : locale === "vi"
                  ? "Chủ đề này chưa có bài viết nào."
                  : "No articles published in this topic yet."}
            </p>
            {initialQuery && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearchInput("");
                  navigateWithParams({ q: "", page: 1 });
                }}
                className="min-h-[44px] rounded-xl font-sans text-sm cursor-pointer"
              >
                {locale === "vi" ? "Xóa bộ lọc" : "Reset filter"}
              </Button>
            )}
          </div>
        ) : isMobile ? (
          <div className="divide-y divide-border/60 rounded-2xl bg-muted/30 px-3">
            {items.map((post) => {
              const { title, summary, fallbackFromLocale } =
                resolveLocalizedPostSummary(post, locale);
              return (
                <Link
                  key={post.id}
                  href={`/guides/${topic.slug}/${post.slug}`}
                  className="block py-3.5 space-y-1.5 min-h-[44px]"
                >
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
                        className="border-0 bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-sans font-bold"
                      >
                        HOT
                      </Badge>
                    )}
                    {fallbackFromLocale && (
                      <Badge
                        variant="outline"
                        className="border-0 bg-muted text-muted-foreground text-xs font-sans uppercase"
                      >
                        {fallbackFromLocale.toUpperCase()}
                      </Badge>
                    )}
                  </div>
                  <h3 className="font-heading font-bold text-base text-foreground leading-snug">
                    {title}
                  </h3>
                  {summary && (
                    <p className="text-sm font-sans text-muted-foreground line-clamp-2">
                      {summary}
                    </p>
                  )}
                  <div className="flex items-center justify-between text-xs font-sans text-muted-foreground pt-1">
                    <span>
                      {post.author_name} •{" "}
                      {formatLocalizedDate(post.published_at, locale)}
                    </span>
                    <span className="inline-flex items-center gap-2.5 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" />
                        {post.view_count}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5 text-rose-500/80" />
                        {post.like_count}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5 text-amber-500/80" />
                        {post.comment_count}
                      </span>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <TableContainer className="rounded-2xl border border-border/60 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="font-sans font-bold text-sm text-foreground">
                    {locale === "vi" ? "Bài viết" : "Thread"}
                  </TableHead>
                  <TableHead className="font-sans font-bold text-sm text-foreground text-right w-24">
                    {locale === "vi" ? "Lượt đọc" : "Views"}
                  </TableHead>
                  <TableHead className="font-sans font-bold text-sm text-foreground text-right w-24">
                    {locale === "vi" ? "Thích" : "Likes"}
                  </TableHead>
                  <TableHead className="font-sans font-bold text-sm text-foreground text-right w-28">
                    {locale === "vi" ? "Bình luận" : "Replies"}
                  </TableHead>
                  <TableHead className="font-sans font-bold text-sm text-foreground text-right w-32">
                    {locale === "vi" ? "Ngày đăng" : "Published"}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((post) => {
                  const { title, summary, fallbackFromLocale } =
                    resolveLocalizedPostSummary(post, locale);
                  return (
                    <TableRow
                      key={post.id}
                      className="hover:bg-amber-500/5 transition-colors"
                    >
                      <TableCell className="py-3.5">
                        <Link
                          href={`/guides/${topic.slug}/${post.slug}`}
                          className="group block space-y-1"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            {post.is_pinned && (
                              <Badge
                                variant="outline"
                                className="border-0 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-sans text-xs font-bold gap-1"
                              >
                                <Pin className="h-3 w-3" />
                                <span>
                                  {locale === "vi" ? "Ghim" : "Pinned"}
                                </span>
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
                                className="border-0 bg-muted text-muted-foreground font-sans text-xs uppercase"
                              >
                                {fallbackFromLocale.toUpperCase()}
                              </Badge>
                            )}
                            <span className="font-heading font-bold text-base text-foreground group-hover:text-amber-500 transition-colors">
                              {title}
                            </span>
                          </div>
                          {summary && (
                            <p className="font-sans text-sm text-muted-foreground line-clamp-1">
                              {summary}
                            </p>
                          )}
                          <div className="text-xs font-sans text-muted-foreground">
                            {post.author_name} •{" "}
                            <span className="font-mono">
                              {post.reading_minutes}
                            </span>{" "}
                            {locale === "vi" ? "phút đọc" : "min read"}
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm tabular-nums">
                        {post.view_count}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm tabular-nums">
                        {post.like_count}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm tabular-nums">
                        {post.comment_count}
                      </TableCell>
                      <TableCell className="text-right font-sans text-xs text-muted-foreground whitespace-nowrap">
                        {formatLocalizedDate(post.published_at, locale)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Forum Pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-border/50">
          <p className="text-sm font-sans text-muted-foreground">
            {locale === "vi" ? "Tổng cộng" : "Total"}{" "}
            <strong className="font-mono text-foreground">{total}</strong>{" "}
            {locale === "vi" ? "bài viết" : "articles"}
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={page <= 1}
              onClick={() => navigateWithParams({ page: page - 1 })}
              aria-label={locale === "vi" ? "Trang trước" : "Previous page"}
              className="min-h-[44px] px-3.5 rounded-xl font-sans text-sm gap-1 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{locale === "vi" ? "Trang trước" : "Prev"}</span>
            </Button>

            <span className="px-3.5 py-2 rounded-xl bg-muted/50 font-mono text-sm font-bold text-foreground">
              {page} / {total_pages}
            </span>

            <Button
              type="button"
              variant="outline"
              disabled={page >= total_pages}
              onClick={() => navigateWithParams({ page: page + 1 })}
              aria-label={locale === "vi" ? "Trang sau" : "Next page"}
              className="min-h-[44px] px-3.5 rounded-xl font-sans text-sm gap-1 cursor-pointer"
            >
              <span>{locale === "vi" ? "Trang sau" : "Next"}</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
