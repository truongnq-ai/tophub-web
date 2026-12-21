"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { getPublicGuideTopicsAction } from "@/actions/guides";
import type { GuideLocale } from "@/content/guides/types";
import type { GuideSortOption, PublicGuideTopicItem } from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { resolveGuideIcon } from "./guide-icon-map";
import { resolveLocalizedTopicName } from "./guide-locale-utils";
import { GuidePostCard } from "./guide-post-card";
import { GuidesHubSidebar } from "./guides-hub-sidebar";
import { GuidesHubMobileDrawer } from "./guides-hub-mobile-drawer";
import { GuideCommentsSection } from "./guide-comments-section";

interface GuidesHubClientProps {
  locale: GuideLocale;
  initialTopics?: PublicGuideTopicItem[];
  initialLoadError?: string | null;
}

const SORT_OPTIONS: Array<{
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

export function GuidesHubClient({
  locale,
  initialTopics = [],
  initialLoadError = null,
}: GuidesHubClientProps) {
  const [topics, setTopics] = useState<PublicGuideTopicItem[]>(initialTopics);
  const [sort, setSort] = useState<GuideSortOption>("latest");
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(initialLoadError);
  const [activeSectionId, setActiveSectionId] = useState(
    initialTopics[0] ? `sec-${initialTopics[0].slug}` : ""
  );

  useEffect(() => {
    setTopics(initialTopics);
    setLoadError(initialLoadError);
    if (initialTopics[0]) {
      setActiveSectionId(`sec-${initialTopics[0].slug}`);
    }
  }, [initialTopics, initialLoadError]);

  const fetchTopics = useCallback(
    async (nextSort: GuideSortOption, nextSearch: string) => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const res = await getPublicGuideTopicsAction({
          sort: nextSort,
          limit: 6,
          search: nextSearch || undefined,
        });
        if (!res.success || !res.data) {
          setLoadError(
            res.error?.message ||
              (locale === "vi"
                ? "Không thể tải danh sách cẩm nang. Vui lòng thử lại."
                : "Failed to load guides directory. Please retry.")
          );
          return;
        }
        setTopics(res.data.topics);
        if (res.data.topics[0]) {
          setActiveSectionId(`sec-${res.data.topics[0].slug}`);
        }
      } catch {
        setLoadError(
          locale === "vi"
            ? "Lỗi kết nối máy chủ. Vui lòng thử lại."
            : "Network error while loading guides. Please retry."
        );
      } finally {
        setIsLoading(false);
      }
    },
    [locale]
  );

  const handleSortChange = (nextSort: GuideSortOption) => {
    setSort(nextSort);
    void fetchTopics(nextSort, activeSearch);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    setActiveSearch(trimmed);
    void fetchTopics(sort, trimmed);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setActiveSearch("");
    void fetchTopics(sort, "");
  };

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("IntersectionObserver" in window) ||
      topics.length === 0
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSectionId(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px", threshold: 0 }
    );

    topics.forEach((topic) => {
      const el = document.getElementById(`sec-${topic.slug}`);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [topics]);

  return (
    <div className="space-y-6 pb-16">
      <header className="space-y-4 pb-4 border-b border-border/60">
        <div className="space-y-1">
          <h1 className="font-heading font-black text-xl sm:text-2xl lg:text-3xl text-foreground tracking-tight">
            {locale === "vi"
              ? "Cẩm Nang Chiến Thuật & Thảo Luận Top Heroes"
              : "Top Heroes Tactical Guides & Discussions"}
          </h1>
          <p className="font-sans text-sm sm:text-base text-muted-foreground leading-relaxed">
            {locale === "vi"
              ? "Hệ thống chuyên đề cập nhật liên tục từ dữ liệu game: chọn chủ đề để xem bài viết nổi bật hoặc thảo luận cùng cộng đồng."
              : "Continuously updated strategy topics from real game data: browse top guides by topic or join community discussions."}
          </p>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2 w-full md:max-w-md"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  locale === "vi"
                    ? "Tìm tiêu đề, sự kiện, tướng..."
                    : "Search guide title, event, hero..."
                }
                aria-label={
                  locale === "vi" ? "Tìm kiếm cẩm nang" : "Search guides"
                }
                className="h-11 pl-9 pr-9 rounded-xl bg-card border-border/70 text-base sm:text-sm"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label={
                    locale === "vi" ? "Xóa tìm kiếm" : "Clear search"
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Button
              type="submit"
              variant="outline"
              disabled={isLoading}
              className="min-h-[44px] px-4 rounded-xl font-sans font-semibold text-sm cursor-pointer"
            >
              {locale === "vi" ? "Tìm" : "Search"}
            </Button>
          </form>

          <div
            role="group"
            aria-label={
              locale === "vi" ? "Sắp xếp bài viết" : "Sort guide posts"
            }
            className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
          >
            {SORT_OPTIONS.map((opt) => {
              const active = sort === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSortChange(opt.id)}
                  aria-pressed={active}
                  className={cn(
                    "shrink-0 min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-sans font-semibold transition-colors cursor-pointer",
                    active
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40"
                      : "bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/70 border border-transparent"
                  )}
                >
                  {locale === "vi" ? opt.labelVi : opt.labelEn}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {loadError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm font-sans text-rose-700 dark:text-rose-300"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void fetchTopics(sort, activeSearch)}
            className="min-h-[44px] border-rose-500/40 hover:bg-rose-500/15 text-sm font-sans font-semibold gap-2 cursor-pointer"
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            <span>{locale === "vi" ? "Thử lại" : "Retry"}</span>
          </Button>
        </div>
      )}

      <div className="flex items-start gap-8">
        <GuidesHubSidebar
          topics={topics}
          activeSectionId={activeSectionId}
          onSelectSection={setActiveSectionId}
          locale={locale}
        />

        <div className="min-w-0 flex-1 space-y-8">
          {topics.length === 0 && !loadError ? (
            <div className="rounded-3xl border border-border/70 bg-card/60 p-8 text-center space-y-2">
              <BookOpen className="h-8 w-8 mx-auto text-amber-500/70" />
              <p className="font-heading font-bold text-base text-foreground">
                {locale === "vi"
                  ? "Chưa có chuyên mục nào được hiển thị."
                  : "No guide topics are currently available."}
              </p>
            </div>
          ) : (
            topics.map((topic) => {
              const sectionId = `sec-${topic.slug}`;
              const IconComponent = resolveGuideIcon(topic.icon_name);
              const { name, desc } = resolveLocalizedTopicName(topic, locale);

              return (
                <section
                  key={topic.id}
                  id={sectionId}
                  data-testid={`hub-topic-${topic.slug}`}
                  className="scroll-mt-24 rounded-3xl p-4 sm:p-6 space-y-5 border border-border/70 bg-card/75 backdrop-blur"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/60">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                        <IconComponent className="h-5 w-5 text-amber-500" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-heading font-black text-lg sm:text-xl text-foreground truncate">
                          <Link
                            href={`/guides/${topic.slug}`}
                            className="hover:text-amber-500 transition-colors"
                          >
                            {name}
                          </Link>
                        </h2>
                        <p className="font-sans text-sm text-muted-foreground line-clamp-1">
                          {desc}
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant="outline"
                      className="text-xs font-sans font-semibold border-border/80 gap-1"
                    >
                      <span className="font-mono font-bold">
                        {topic.total_posts}
                      </span>
                      <span>
                        {locale === "vi" ? "bài viết" : "articles"}
                      </span>
                    </Badge>
                  </div>

                  {topic.posts.length === 0 ? (
                    <p className="rounded-2xl bg-muted/35 px-4 py-4 text-sm font-sans text-muted-foreground">
                      {activeSearch
                        ? locale === "vi"
                          ? "Không có bài viết nào khớp từ khóa trong chuyên mục này."
                          : "No matching articles found in this topic."
                        : locale === "vi"
                          ? "Chủ đề này chưa có bài viết mới. Admin đang cập nhật nội dung."
                          : "No articles published in this topic yet."}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {topic.posts.map((post) => (
                        <GuidePostCard
                          key={post.id}
                          post={post}
                          topicSlug={topic.slug}
                          locale={locale}
                        />
                      ))}
                    </div>
                  )}

                  <div className="flex justify-end pt-1">
                    <Link
                      href={`/guides/${topic.slug}`}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 font-sans font-bold text-sm transition-colors"
                    >
                      <span>
                        {locale === "vi"
                          ? `Xem tất cả ${topic.total_posts} bài viết`
                          : `View all ${topic.total_posts} articles`}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </section>
              );
            })
          )}
        </div>
      </div>

      <GuidesHubMobileDrawer
        topics={topics}
        activeSectionId={activeSectionId}
        onSelectSection={setActiveSectionId}
        locale={locale}
      />

      <GuideCommentsSection
        pageKey="guides:hub"
        locale={locale}
        showFeedbackNotice={false}
      />
    </div>
  );
}
