import fs from "node:fs";
import path from "node:path";
import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { GuidesHubClient } from "../src/components/guides/guides-hub-client";
import type { PublicGuideTopicItem } from "../src/types/api";

vi.mock("next-intl", () => ({
  useLocale: () => "vi",
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/i18n/routing", () => ({
  Link: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/hooks/use-uid-session", () => ({
  useUidSession: () => ({
    activeAccount: null,
  }),
}));

vi.mock("@/components/guides/guide-comments-section", () => ({
  GuideCommentsSection: ({ pageKey }: { pageKey: string }) => (
    <div data-testid="guides-hub-comments">{pageKey}</div>
  ),
}));

const TOPICS: PublicGuideTopicItem[] = [
  {
    id: "t1",
    slug: "getting-started",
    icon_name: "Sprout",
    sort_order: 1,
    name_vi: "1. Cẩm Nang Đầu Tay",
    name_en: "1. Beginner Handbook",
    desc_vi: "Quy tắc sinh tồn cốt lõi",
    desc_en: "Core survival rules",
    total_posts: 2,
    posts: [
      {
        id: "p1",
        slug: "overview",
        topic_slug: "getting-started",
        title_vi: "Bản Đồ Tổng Quan",
        title_en: "Complete Overview",
        summary_vi: "Tóm tắt",
        summary_en: "Summary",
        badge: "FREE",
        is_pinned: true,
        reading_minutes: 5,
        author_name: "TopHub Admin",
        author_type: "ADMIN",
        view_count: 100,
        like_count: 12,
        comment_count: 3,
        interaction_score: 18,
        available_locales: ["vi", "en"],
        published_at: "2026-12-21T00:00:00.000Z",
      },
    ],
  },
];

describe("GuidesHubClient (Dynamic Forum-Hub & MD3 Standards)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("renders dynamic Hub header, sidebar, topic section, mobile drawer, and hub comments", () => {
    render(<GuidesHubClient locale="vi" initialTopics={TOPICS} />);

    expect(
      screen.getByText("Cẩm Nang Chiến Thuật & Thảo Luận Top Heroes")
    ).toBeDefined();
    expect(screen.getByTestId("guides-hub-sidebar")).toBeDefined();
    expect(screen.getByTestId("hub-topic-getting-started")).toBeDefined();
    expect(screen.getByTestId("guides-mobile-drawer-trigger")).toBeDefined();
    expect(screen.getByTestId("guides-hub-comments").textContent).toBe(
      "guides:hub"
    );
  });

  it("opens mobile drawer and renders English copy cleanly", () => {
    const { rerender } = render(
      <GuidesHubClient locale="vi" initialTopics={TOPICS} />
    );

    const drawerTrigger = screen.getByTestId("guides-mobile-drawer-trigger");
    fireEvent.click(drawerTrigger);
    expect(screen.getByTestId("guides-mobile-drawer-sheet")).toBeDefined();
    expect(screen.getByText("1 Chủ Đề")).toBeDefined();

    rerender(<GuidesHubClient locale="en" initialTopics={TOPICS} />);
    expect(
      screen.getByText("Top Heroes Tactical Guides & Discussions")
    ).toBeDefined();
  });

  it("enforces Google MD3 standards: touch targets >= 44px and zero sub-12px classes", () => {
    render(<GuidesHubClient locale="vi" initialTopics={TOPICS} />);

    const drawerTrigger = screen.getByTestId("guides-mobile-drawer-trigger");
    expect(drawerTrigger.className).toContain("min-h-[44px]");

    const source = fs.readFileSync(
      path.resolve(
        __dirname,
        "../src/components/guides/guides-hub-client.tsx"
      ),
      "utf8"
    );
    expect(source).not.toMatch(/text-\[(8|9|10|11)px\]/);
  });
});
