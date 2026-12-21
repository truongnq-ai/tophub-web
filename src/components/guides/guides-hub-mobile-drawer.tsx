"use client";

import React, { useState } from "react";
import { BookOpen, ListFilter, X } from "lucide-react";
import type { GuideLocale } from "@/content/guides/types";
import type { PublicGuideTopicItem } from "@/types/api";
import { cn } from "@/lib/utils";
import { resolveGuideIcon } from "./guide-icon-map";
import { resolveLocalizedTopicName } from "./guide-locale-utils";

interface GuidesHubMobileDrawerProps {
  topics: PublicGuideTopicItem[];
  activeSectionId: string;
  onSelectSection?: (sectionId: string) => void;
  locale: GuideLocale;
}

export function GuidesHubMobileDrawer({
  topics = [],
  activeSectionId,
  onSelectSection,
  locale,
}: GuidesHubMobileDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (topics.length === 0) return null;

  const handleSelect = (sectionId: string) => {
    setIsOpen(false);
    onSelectSection?.(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <>
      <div className="fixed bottom-6 right-6 z-40 lg:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          data-testid="guides-mobile-drawer-trigger"
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-amber-500 text-foreground font-heading font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/30 hover:bg-amber-400 active:scale-95 transition-all min-h-[44px] cursor-pointer"
          aria-label={
            locale === "vi" ? "Mở danh mục cẩm nang" : "Open topic directory"
          }
        >
          <ListFilter className="h-4 w-4" />
          <span>
            {locale === "vi"
              ? `${topics.length} Chủ Đề`
              : `${topics.length} Topics`}
          </span>
        </button>
      </div>

      {isOpen && (
        <div
          data-testid="guides-mobile-drawer-sheet"
          className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full max-h-[80dvh] overflow-y-auto overscroll-y-contain rounded-t-3xl border-t border-border/80 bg-background/95 p-4 sm:p-6 space-y-4 shadow-2xl backdrop-blur-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <div className="flex items-center gap-2 text-sm font-heading font-black uppercase text-amber-600 dark:text-amber-400">
                <BookOpen className="h-4 w-4" />
                <span>
                  {locale === "vi" ? "Mục Lục Chuyên Đề" : "Topic Directory"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/40 min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors cursor-pointer"
                aria-label={locale === "vi" ? "Đóng" : "Close"}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="divide-y divide-border/50">
              {topics.map((topic) => {
                const sectionId = `sec-${topic.slug}`;
                const isActive = activeSectionId === sectionId;
                const IconComponent = resolveGuideIcon(topic.icon_name);
                const { name } = resolveLocalizedTopicName(topic, locale);

                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleSelect(sectionId)}
                    className={cn(
                      "w-full flex items-center justify-between gap-3 px-2 py-3 text-left text-sm font-sans transition-colors min-h-[44px] cursor-pointer",
                      isActive
                        ? "text-amber-600 dark:text-amber-400 font-bold"
                        : "text-foreground/90 hover:text-amber-500 font-medium"
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <IconComponent className="h-4 w-4 shrink-0 text-amber-500" />
                      <span className="truncate">{name}</span>
                    </span>
                    <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-muted/60 text-muted-foreground shrink-0">
                      {topic.total_posts}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
