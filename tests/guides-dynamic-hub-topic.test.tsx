import fs from "node:fs";
import path from "node:path";
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import type {
  PublicGuidePostDetailResponse,
  PublicGuideTopicItem,
  PublicGuideTopicPostsResponse,
} from "@/types/api";

const mockGuideActions = vi.hoisted(() => ({
  getPublicGuideTopicsAction: vi.fn(),
  getPublicGuideTopicPostsAction: vi.fn(),
  getPublicGuidePostDetailAction: vi.fn(),
  recordGuidePostViewAction: vi.fn().mockResolvedValue({
    success: true,
    data: { view_count: 101, counted: true },
  }),
  toggleGuidePostLikeAction: vi.fn().mockResolvedValue({
    success: true,
    data: { liked: true, like_count: 15 },
  }),
}));

const mockUidState = vi.hoisted(() => ({
  activeAccount: {
    uid: "1000000000001",
    nickname: "Commander",
    server_id: "101",
    added_at: 1700000000000,
    active_plan: "FREE" as const,
  } as {
    uid: string;
    nickname: string;
    server_id: string;
    added_at: number;
    active_plan: "FREE" | "PRO";
  } | null,
}));

const mockPush = vi.fn();

vi.mock("@/actions/guides", () => mockGuideActions);
vi.mock("@/hooks/use-uid-session", () => ({
  useUidSession: () => ({
    activeAccount: mockUidState.activeAccount,
    isLoaded: true,
  }),
}));
vi.mock("@/hooks/use-is-mobile", () => ({
  useIsMobile: () => false,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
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
    [k: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  usePathname: () => "/guides",
  useRouter: () => ({ push: mockPush, refresh: vi.fn() }),
}));
vi.mock("@/components/guides/guide-comments-section", () => ({
  GuideCommentsSection: ({ pageKey }: { pageKey: string }) => (
    <div data-testid="mock-comments-section">{pageKey}</div>
  ),
}));

import { GuidesHubClient } from "@/components/guides/guides-hub-client";
import { GuidesTopicClient } from "@/components/guides/guides-topic-client";
import { GuidePostDetailClient } from "@/components/guides/guide-post-detail-client";

const VI_DIACRITIC_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỠỲÝỴỶỸĐ]/;

const SAMPLE_TOPICS: PublicGuideTopicItem[] = [
  {
    id: "t1",
    slug: "events",
    icon_name: "CalendarClock",
    sort_order: 5,
    name_vi: "5. Sự Kiện & Lịch Trình",
    name_en: "5. Events & Calendar",
    desc_vi: "Phân tích sự kiện",
    desc_en: "Event breakdowns",
    total_posts: 2,
    posts: [
      {
        id: "p1",
        slug: "su-kien-tuan",
        topic_slug: "events",
        title_vi: "Phân tích Sự Kiện Tuần",
        title_en: null,
        summary_vi: "Tóm tắt sự kiện",
        summary_en: null,
        badge: "HOT",
        is_pinned: true,
        reading_minutes: 5,
        author_name: "TopHub Admin",
        author_type: "ADMIN",
        view_count: 100,
        like_count: 14,
        comment_count: 3,
        interaction_score: 20,
        available_locales: ["vi"],
        published_at: "2026-12-21T08:00:00.000Z",
      },
    ],
  },
];

describe("Dynamic Guides Forum-Hub & Post Detail (AC-GUIDE-04,05,12,17,18,19)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUidState.activeAccount = {
      uid: "1000000000001",
      nickname: "Commander",
      server_id: "101",
      added_at: 1700000000000,
      active_plan: "FREE",
    };
    mockGuideActions.getPublicGuideTopicsAction.mockResolvedValue({
      success: true,
      data: { topics: SAMPLE_TOPICS },
    });
  });

  it("GuidesHubClient renders dynamic topics, switches sort tabs, and renders error/retry banner on API failure (AC-GUIDE-04,18)", async () => {
    const { rerender } = render(
      <GuidesHubClient locale="vi" initialTopics={[]} initialLoadError="API down" />
    );
    expect(screen.getByRole("alert")).toBeDefined();
    expect(screen.getByRole("button", { name: /Thử lại/i })).toBeDefined();

    rerender(<GuidesHubClient locale="vi" initialTopics={SAMPLE_TOPICS} />);
    expect(screen.getAllByText("5. Sự Kiện & Lịch Trình").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Phân tích Sự Kiện Tuần")).toBeDefined();

    const viewsTab = screen.getByRole("button", { name: /Đọc nhiều/i });
    fireEvent.click(viewsTab);
    await waitFor(() => {
      expect(mockGuideActions.getPublicGuideTopicsAction).toHaveBeenCalledWith(
        expect.objectContaining({ sort: "views", limit: 6 })
      );
    });
  });

  it("GuidesTopicClient renders Top 6 highlights, paginated list, and navigates on page click (AC-GUIDE-05)", () => {
    const topicData: PublicGuideTopicPostsResponse = {
      topic: {
        id: "t1",
        slug: "events",
        icon_name: "CalendarClock",
        sort_order: 5,
        name_vi: "5. Sự Kiện & Lịch Trình",
        name_en: "5. Events & Calendar",
        desc_vi: "Phân tích sự kiện",
        desc_en: "Event breakdowns",
        total_posts: 20,
      },
      featured_posts: SAMPLE_TOPICS[0].posts,
      items: SAMPLE_TOPICS[0].posts,
      total: 20,
      page: 1,
      limit: 15,
      total_pages: 2,
    };

    render(
      <GuidesTopicClient
        locale="vi"
        initialData={topicData}
        initialSort="latest"
        initialQuery=""
      />
    );
    expect(screen.getAllByText("Phân tích Sự Kiện Tuần").length).toBeGreaterThanOrEqual(1);
    const nextBtn = screen.getByRole("button", { name: /Trang sau/i });
    fireEvent.click(nextBtn);
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("page=2"));
  });

  it("GuidePostDetailClient handles EN fallback badge cleanly (zero VI diacritics in EN chrome), records view, and toggles like (AC-GUIDE-12,17)", async () => {
    const detail: PublicGuidePostDetailResponse = {
      topic: {
        id: "t1",
        slug: "events",
        icon_name: "CalendarClock",
        sort_order: 5,
        name_vi: "5. Sự Kiện",
        name_en: "5. Events",
        desc_vi: "Mô tả",
        desc_en: "Desc",
      },
      post: {
        ...SAMPLE_TOPICS[0].posts[0],
        content_md_vi: "## Nội dung chính\n\nChi tiết.",
        content_md_en: null,
        viewer_has_liked: false,
        updated_at: "2026-12-21T08:00:00.000Z",
      },
      adjacent: { prev: null, next: null },
    };

    const { container } = render(
      <GuidePostDetailClient locale="en" detail={detail} />
    );

    expect(screen.getByText(/Currently available in Vietnamese only/i)).toBeDefined();
    const uiChromeText = screen.getByTestId("post-detail-header").textContent ?? "";
    expect(uiChromeText).toContain("5. Events");
    expect(VI_DIACRITIC_REGEX.test(screen.getByTestId("post-fallback-banner").textContent ?? "")).toBe(false);

    await waitFor(() => {
      expect(mockGuideActions.recordGuidePostViewAction).toHaveBeenCalledWith("p1");
    });

    const likeBtn = screen.getByTestId("post-like-button");
    fireEvent.click(likeBtn);
    await waitFor(() => {
      expect(mockGuideActions.toggleGuidePostLikeAction).toHaveBeenCalledWith(
        "p1",
        "1000000000001"
      );
    });

    expect(container.querySelectorAll('[class*="text-[10px]"],[class*="text-[11px]"]')).toHaveLength(0);
  });

  it("enforces MD3 zero micro-text and zero dangerouslySetInnerHTML across all new public guide files (AC-GUIDE-19)", () => {
    const files = [
      "src/components/guides/guides-hub-client.tsx",
      "src/components/guides/guides-topic-client.tsx",
      "src/components/guides/guide-post-detail-client.tsx",
      "src/components/guides/markdown/guide-markdown-renderer.tsx",
    ];
    for (const rel of files) {
      const src = fs.readFileSync(path.resolve(__dirname, "..", rel), "utf8");
      expect(src).not.toMatch(/text-\[(?:8|9|10|11)px\]/);
      expect(src).not.toContain("dangerouslySetInnerHTML");
    }
  });
});
