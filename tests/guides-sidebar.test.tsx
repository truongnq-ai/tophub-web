import fs from "node:fs";
import path from "node:path";
import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { GuidesShell } from "../src/components/guides/guides-shell";
import { GuidesSidebar } from "../src/components/guides/guides-sidebar";
import type { PublicGuideTopicItem } from "../src/types/api";

const mockPathname = vi.fn(() => "/guides/getting-started/overview");
const mockUidSession = vi.fn(() => ({
  activeAccount: {
    uid: "1000000000001",
    nickname: "CommanderVN",
    server_id: "105",
    added_at: 1700000000000,
    active_plan: "FREE" as const,
  },
  isLoaded: true,
}));

vi.mock("next-intl", () => ({
  useLocale: () => "vi",
  useTranslations: () => (key: string, params?: Record<string, unknown>) => {
    if (key === "searchResultsCount" && params) return `${params.count} kết quả`;
    if (key === "articlesCount" && params) return `${params.count} bài viết`;
    const map: Record<string, string> = {
      clearSearch: "Xóa bộ lọc tìm kiếm",
      backToHub: "Tổng quan Cẩm Nang",
      collapseSidebar: "Thu gọn danh mục",
      expandSidebar: "Mở rộng danh mục",
      uidPillLinkAccount: "Liên kết Game UID • Bật Bot",
      uidPillManageBot: "Quản lý Bot",
      searchNoResults: "Không tìm thấy bài viết nào.",
    };
    return map[key] ?? key;
  },
}));

vi.mock("@/i18n/routing", () => ({
  Link: ({
    href,
    children,
    onClick,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  }) => (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </a>
  ),
  usePathname: () => mockPathname(),
}));

vi.mock("@/hooks/use-uid-session", () => ({
  useUidSession: () => mockUidSession(),
}));

const MOCK_TOPICS: PublicGuideTopicItem[] = [
  {
    id: "t1",
    slug: "getting-started",
    icon_name: "Sprout",
    sort_order: 1,
    name_vi: "1. Cẩm Nang Đầu Tay",
    name_en: "1. Beginner Handbook",
    desc_vi: "Nhập môn",
    desc_en: "Onboarding",
    total_posts: 2,
    posts: [
      {
        id: "p1",
        slug: "overview",
        topic_slug: "getting-started",
        title_vi: "Bản Đồ Tổng Quan & Lộ Trình Khởi Đầu",
        title_en: "Complete Overview",
        summary_vi: "Desert Prince và quy tắc 1 đội hình",
        summary_en: "Desert Prince & 1-queue rule",
        badge: "FREE",
        is_pinned: true,
        reading_minutes: 5,
        author_name: "TopHub Admin",
        author_type: "ADMIN",
        view_count: 100,
        like_count: 10,
        comment_count: 2,
        interaction_score: 14,
        available_locales: ["vi", "en"],
        published_at: "2026-12-21T00:00:00.000Z",
      },
    ],
  },
  {
    id: "t2",
    slug: "factions",
    icon_name: "ShieldAlert",
    sort_order: 2,
    name_vi: "2. Thông Tin Các Phe (S0 - S4)",
    name_en: "2. Factions (S0 - S4)",
    desc_vi: "Các phe",
    desc_en: "Factions",
    total_posts: 0,
    posts: [],
  },
];

describe("Dynamic GuidesSidebar & GuidesShell (MD3 Compliance)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockPathname.mockReturnValue("/guides/getting-started/overview");
  });

  it("renders CompactUidStatusPill with active account details", () => {
    render(<GuidesSidebar topics={MOCK_TOPICS} />);
    expect(screen.getAllByText(/CommanderVN/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/S105/i).length).toBeGreaterThan(0);
  });

  it("renders dynamic topics and filters posts inside sidebar quick filter", () => {
    render(<GuidesSidebar topics={MOCK_TOPICS} />);
    expect(screen.getByRole("link", { name: /1\. Cẩm Nang Đầu Tay/i })).toBeDefined();
    expect(screen.getByRole("link", { name: /2\. Thông Tin Các Phe/i })).toBeDefined();

    const searchInput = screen.getByPlaceholderText(/Lọc nhanh bài viết/i);
    fireEvent.change(searchInput, { target: { value: "Desert Prince" } });
    expect(screen.getByText(/1 kết quả/i)).toBeDefined();
    expect(
      screen.getByRole("link", { name: /Bản Đồ Tổng Quan/i })
    ).toBeDefined();
  });

  it("toggles desktop sidebar collapsed rail and persists state to localStorage", () => {
    render(<GuidesSidebar topics={MOCK_TOPICS} />);
    const collapseBtn = screen.getByRole("button", {
      name: /Thu gọn danh mục/i,
    });
    fireEvent.click(collapseBtn);

    expect(window.localStorage.getItem("tophub_guides_sidebar_collapsed")).toBe("1");
    expect(
      screen.getByRole("button", { name: /Mở rộng danh mục/i })
    ).toBeDefined();
  });

  it("enforces Google MD3 standards: px-3 sm:px-6 gutter, text-base search input, and zero sub-12px classes", () => {
    const { container } = render(
      <GuidesShell locale="vi" topics={MOCK_TOPICS}>
        <div data-testid="shell-child">Child Content</div>
      </GuidesShell>
    );

    const shellRoot = container.firstElementChild as HTMLElement;
    expect(shellRoot.className).toContain("px-3");
    expect(shellRoot.className).toContain("sm:px-6");

    const searchInput = screen.getByPlaceholderText(/Lọc nhanh bài viết/i);
    expect(searchInput.className).toContain("text-base");
    expect(searchInput.className).toContain("h-11");

    const filesToAudit = [
      "../src/components/guides/guides-shell.tsx",
      "../src/components/guides/compact-uid-status-pill.tsx",
      "../src/components/guides/guides-sidebar.tsx",
    ];
    for (const relPath of filesToAudit) {
      const source = fs.readFileSync(path.resolve(__dirname, relPath), "utf8");
      expect(source).not.toMatch(/text-\[(8|9|10|11)px\]/);
    }
  });
});
