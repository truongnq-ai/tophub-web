"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import type { GuideLocale } from "@/content/guides/types";
import type { PublicGuideTopicItem } from "@/types/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { CompactUidStatusPill } from "./compact-uid-status-pill";
import { resolveGuideIcon } from "./guide-icon-map";
import {
  resolveLocalizedPostSummary,
  resolveLocalizedTopicName,
} from "./guide-locale-utils";

const SIDEBAR_COLLAPSED_STORAGE_KEY = "tophub_guides_sidebar_collapsed";

interface GuidesSidebarProps {
  topics?: PublicGuideTopicItem[];
}

function SidebarBody({
  topics,
  onNavigate,
  onCollapseDesktop,
}: {
  topics: PublicGuideTopicItem[];
  onNavigate?: () => void;
  onCollapseDesktop?: () => void;
}) {
  const t = useTranslations("Guides");
  const rawLocale = useLocale();
  const locale: GuideLocale = rawLocale === "en" ? "en" : "vi";
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState("");

  const activeTopicSlug = useMemo(() => {
    const segments = pathname.split("/").filter(Boolean);
    if (segments[0] === "guides" && segments[1] && segments[1] !== "codex") {
      return segments[1];
    }
    return null;
  }, [pathname]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPosts = useMemo(() => {
    if (normalizedQuery.length < 2) return [];
    const results: Array<{
      topicSlug: string;
      topicName: string;
      slug: string;
      title: string;
    }> = [];
    for (const topic of topics) {
      const { name: topicName } = resolveLocalizedTopicName(topic, locale);
      for (const post of topic.posts) {
        const { title, summary } = resolveLocalizedPostSummary(post, locale);
        if (
          title.toLowerCase().includes(normalizedQuery) ||
          summary.toLowerCase().includes(normalizedQuery)
        ) {
          results.push({
            topicSlug: topic.slug,
            topicName,
            slug: post.slug,
            title,
          });
        }
      }
    }
    return results;
  }, [topics, normalizedQuery, locale]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 px-1">
        <Link
          href="/guides"
          onClick={onNavigate}
          className="inline-flex items-center gap-2 font-heading font-black text-sm text-amber-600 dark:text-amber-400 hover:text-amber-500 transition-colors min-h-[44px]"
        >
          <BookOpen className="h-4 w-4 shrink-0" />
          <span>{t("backToHub")}</span>
        </Link>

        {onCollapseDesktop && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onCollapseDesktop}
            className="h-10 w-10 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label={t("collapseSidebar")}
            title={t("collapseSidebar")}
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
        )}
      </div>

      <CompactUidStatusPill locale={locale} />

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            locale === "vi" ? "Lọc nhanh bài viết..." : "Quick filter guides..."
          }
          aria-label={
            locale === "vi" ? "Lọc nhanh bài viết" : "Quick filter guides"
          }
          className="h-11 pl-9 pr-9 rounded-xl bg-muted/40 border-border/70 text-base sm:text-sm"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            aria-label={t("clearSearch")}
            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {normalizedQuery.length >= 2 ? (
        <div className="space-y-1.5">
          <div className="px-2 text-xs font-sans font-semibold text-muted-foreground">
            {t("searchResultsCount", { count: filteredPosts.length })}
          </div>
          {filteredPosts.length === 0 ? (
            <p className="px-2 py-3 text-sm font-sans text-muted-foreground">
              {t("searchNoResults")}
            </p>
          ) : (
            <ul className="space-y-1">
              {filteredPosts.map((item) => (
                <li key={`${item.topicSlug}/${item.slug}`}>
                  <Link
                    href={`/guides/${item.topicSlug}/${item.slug}`}
                    onClick={onNavigate}
                    className="flex flex-col gap-0.5 rounded-xl px-3 py-2.5 min-h-[44px] hover:bg-amber-500/10 transition-colors"
                  >
                    <span className="text-sm font-heading font-bold text-foreground line-clamp-1">
                      {item.title}
                    </span>
                    <span className="text-xs font-sans text-muted-foreground line-clamp-1">
                      {item.topicName}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <nav
          aria-label={
            locale === "vi" ? "Danh mục chủ đề cẩm nang" : "Guide topic directory"
          }
          className="space-y-1"
        >
          {topics.map((topic) => {
            const Icon = resolveGuideIcon(topic.icon_name);
            const { name } = resolveLocalizedTopicName(topic, locale);
            const isActive = activeTopicSlug === topic.slug;
            return (
              <Link
                key={topic.id}
                href={`/guides/${topic.slug}`}
                onClick={onNavigate}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 min-h-[44px] text-sm font-sans transition-colors",
                  isActive
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold"
                    : "text-foreground/90 hover:bg-muted/50 font-medium"
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-amber-500" : "text-muted-foreground"
                    )}
                  />
                  <span className="truncate">{name}</span>
                </span>
                <span className="inline-flex items-center gap-1 shrink-0">
                  <span className="font-mono text-xs px-1.5 py-0.5 rounded-md bg-muted/60 text-muted-foreground">
                    {topic.total_posts}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

export function GuidesSidebar({ topics = [] }: GuidesSidebarProps) {
  const t = useTranslations("Guides");
  const rawLocale = useLocale();
  const locale: GuideLocale = rawLocale === "en" ? "en" : "vi";
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === "1") {
        setIsCollapsed(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          SIDEBAR_COLLAPSED_STORAGE_KEY,
          next ? "1" : "0"
        );
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  };

  // On /guides hub, Hub uses its own sticky directory sidebar so avoid double sidebar
  const isHubRoute = pathname === "/guides" || pathname === "/en/guides";
  if (isHubRoute) {
    return null;
  }

  return (
    <>
      <div className="lg:hidden mb-2">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-between min-h-[44px] rounded-xl border-border/70 bg-card/80 text-sm font-sans font-semibold cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Menu className="h-4 w-4 text-amber-500" />
                <span>
                  {locale === "vi"
                    ? `Danh Mục Chủ Đề (${topics.length})`
                    : `Topic Directory (${topics.length})`}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-[300px] sm:w-[340px] overflow-y-auto overscroll-y-contain p-5"
          >
            <SheetHeader className="pb-3 border-b border-border/60 text-left">
              <SheetTitle className="pr-8 font-heading font-black text-base text-foreground">
                {locale === "vi" ? "Mục Lục Chủ Đề" : "Topic Directory"}
              </SheetTitle>
            </SheetHeader>
            <div className="mt-4">
              <SidebarBody
                topics={topics}
                onNavigate={() => setMobileOpen(false)}
              />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {isCollapsed ? (
        <div className="hidden lg:block sticky top-24 self-start">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={toggleCollapsed}
            aria-label={t("expandSidebar")}
            title={t("expandSidebar")}
            className="h-11 w-11 rounded-2xl border-border/70 bg-card/80 cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4 text-amber-500" />
          </Button>
        </div>
      ) : (
        <aside className="hidden lg:block w-72 shrink-0 sticky top-24 self-start rounded-2xl border border-border/70 bg-card/80 backdrop-blur p-4">
          <SidebarBody
            topics={topics}
            onCollapseDesktop={toggleCollapsed}
          />
        </aside>
      )}
    </>
  );
}
