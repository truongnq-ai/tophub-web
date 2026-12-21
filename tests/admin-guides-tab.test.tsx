import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";

const mockUseIsMobile = vi.hoisted(() => vi.fn(() => false));

const mockAdminGuidesOps = vi.hoisted(() => ({
  getAdminGuideTopicsAction: vi.fn(),
  createAdminGuideTopicAction: vi.fn(),
  updateAdminGuideTopicAction: vi.fn(),
  reorderAdminGuideTopicsAction: vi.fn(),
  deleteAdminGuideTopicAction: vi.fn(),
  getAdminGuidePostsAction: vi.fn(),
  getAdminGuidePostByIdAction: vi.fn(),
  createAdminGuidePostAction: vi.fn(),
  updateAdminGuidePostAction: vi.fn(),
  deleteAdminGuidePostAction: vi.fn(),
}));

vi.mock("@/hooks/use-is-mobile", () => ({
  useIsMobile: mockUseIsMobile,
}));

vi.mock("@/actions/admin-guides", () => mockAdminGuidesOps);

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

import { TabGuides } from "@/components/dashboard/admin/tab-guides";

const SAMPLE_TOPICS = [
  {
    id: "topic-1",
    slug: "getting-started",
    icon_name: "Sprout",
    sort_order: 1,
    name_vi: "Nhập Môn & Nâng Cấp",
    name_en: "Getting Started",
    desc_vi: "Hướng dẫn tân thủ",
    desc_en: "Beginner guide",
    is_active: true,
    post_count: 2,
    created_at: "2026-12-20T00:00:00.000Z",
    updated_at: "2026-12-21T00:00:00.000Z",
  },
  {
    id: "topic-2",
    slug: "events",
    icon_name: "CalendarClock",
    sort_order: 2,
    name_vi: "Sự Kiện",
    name_en: "Events",
    desc_vi: "Sự kiện tuần",
    desc_en: "Weekly events",
    is_active: true,
    post_count: 0,
    created_at: "2026-12-20T00:00:00.000Z",
    updated_at: "2026-12-21T00:00:00.000Z",
  },
];

const SAMPLE_POSTS = [
  {
    id: "post-1",
    topic_id: "topic-1",
    topic_slug: "getting-started",
    topic_name_vi: "Nhập Môn & Nâng Cấp",
    topic_name_en: "Getting Started",
    slug: "huong-dan-tan-thu-top-heroes",
    author_type: "ADMIN",
    author_name: "TopHub Team",
    title_vi: "Hướng Dẫn Tân Thủ Top Heroes",
    title_en: "Top Heroes Beginner Guide",
    summary_vi: "Tóm tắt tân thủ",
    summary_en: "Beginner summary",
    content_md_vi: "## Chương 1\n\nNội dung **quan trọng**",
    content_md_en: null,
    badge: "FREE",
    status: "PUBLISHED",
    is_pinned: true,
    reading_minutes: 4,
    view_count: 150,
    like_count: 24,
    comment_count: 5,
    interaction_score: 34,
    published_at: "2026-12-21T00:00:00.000Z",
    created_at: "2026-12-20T00:00:00.000Z",
    updated_at: "2026-12-21T00:00:00.000Z",
  },
];

describe("TabGuides (Admin Guides CMS)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseIsMobile.mockReturnValue(false);
    mockAdminGuidesOps.getAdminGuideTopicsAction.mockResolvedValue({
      success: true,
      data: { items: SAMPLE_TOPICS },
    });
    mockAdminGuidesOps.getAdminGuidePostsAction.mockResolvedValue({
      success: true,
      data: {
        items: SAMPLE_POSTS,
        total: 1,
        page: 1,
        limit: 20,
        total_pages: 1,
      },
    });
    mockAdminGuidesOps.getAdminGuidePostByIdAction.mockResolvedValue({
      success: true,
      data: SAMPLE_POSTS[0],
    });
    mockAdminGuidesOps.createAdminGuideTopicAction.mockResolvedValue({
      success: true,
      data: { ...SAMPLE_TOPICS[1], id: "topic-3", slug: "arena-pvp" },
    });
    mockAdminGuidesOps.reorderAdminGuideTopicsAction.mockResolvedValue({
      success: true,
      data: { items: [...SAMPLE_TOPICS].reverse() },
    });
    mockAdminGuidesOps.deleteAdminGuideTopicAction.mockResolvedValue({
      success: false,
      error: "TOPIC_HAS_POSTS: Chủ đề vẫn còn bài viết",
    });
    mockAdminGuidesOps.createAdminGuidePostAction.mockResolvedValue({
      success: true,
      data: { ...SAMPLE_POSTS[0], id: "post-new" },
    });
  });

  it("renders Posts and Topics subtabs, loads topics & posts, and enforces PA2 dialog & 409 error feedback", async () => {
    render(<TabGuides />);

    await waitFor(() => {
      expect(
        screen.getByText("Hướng Dẫn Tân Thủ Top Heroes")
      ).toBeDefined();
    });

    // Switch to Topics sub-tab
    fireEvent.click(screen.getByRole("button", { name: /Chủ Đề \(Topic\)/i }));

    await waitFor(() => {
      expect(screen.getByText("Nhập Môn & Nâng Cấp")).toBeDefined();
      expect(screen.getByText("Sự Kiện")).toBeDefined();
    });

    // Attempt to delete topic with posts -> shows clear 409 error banner
    const deleteBtns = screen.getAllByRole("button", { name: /Xóa chủ đề/i });
    fireEvent.click(deleteBtns[0]);

    const confirmDeleteBtn = await screen.findByRole("button", {
      name: /Xác nhận xóa/i,
    });
    fireEvent.click(confirmDeleteBtn);

    await waitFor(() => {
      expect(
        mockAdminGuidesOps.deleteAdminGuideTopicAction
      ).toHaveBeenCalledWith("topic-1");
      expect(screen.getByText(/TOPIC_HAS_POSTS/i)).toBeDefined();
    });

    // Open New Topic modal & verify PA2 DialogTitle pr-8 and overscroll-y-contain
    fireEvent.click(screen.getByRole("button", { name: /\+ Tạo chủ đề/i }));
    const dialogHeading = await screen.findByRole("heading", {
      name: /Tạo Chủ Đề Mới/i,
    });
    expect(dialogHeading.className).toContain("pr-8");
    const scrollWrap = document.querySelector(".overscroll-y-contain");
    expect(scrollWrap).not.toBeNull();

    // Fill & create topic
    fireEvent.change(screen.getByLabelText(/Slug/i), {
      target: { value: "arena-pvp" },
    });
    fireEvent.change(screen.getByLabelText(/Tên Tiếng Việt/i), {
      target: { value: "Đấu Trường PvP" },
    });
    fireEvent.change(screen.getByLabelText(/Tên Tiếng Anh/i), {
      target: { value: "Arena PvP" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Lưu chủ đề/i }));

    await waitFor(() => {
      expect(
        mockAdminGuidesOps.createAdminGuideTopicAction
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          slug: "arena-pvp",
          name_vi: "Đấu Trường PvP",
          name_en: "Arena PvP",
        })
      );
    });
  });

  it("supports importing .md file <= 500KB, rejects oversized files, renders live GFM preview, guards unsaved edits, and publishes Markdown post", async () => {
    render(<TabGuides />);

    await waitFor(() => {
      expect(
        screen.getByText("Hướng Dẫn Tân Thủ Top Heroes")
      ).toBeDefined();
    });

    fireEvent.click(screen.getByRole("button", { name: /\+ Viết bài Markdown/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Tiêu đề \(VI\)/i)).toBeDefined();
    });

    // Reject oversized .md (> 500 KB)
    const fileInput = screen.getByLabelText(/Nhập file \.md/i) as HTMLInputElement;
    const bigFile = new File(["x"], "huge.md", { type: "text/markdown" });
    Object.defineProperty(bigFile, "size", { value: 600_000 });
    Object.defineProperty(bigFile, "text", {
      value: vi.fn().mockResolvedValue("# Huge"),
    });
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [bigFile] } });
    });

    await waitFor(() => {
      expect(screen.getByText(/vượt quá giới hạn 500 KB/i)).toBeDefined();
    });

    // Import valid .md with frontmatter + GFM content
    const validMd = [
      "---",
      "title_vi: Cẩm Nang Lính Tier 10",
      "summary_vi: Tối ưu chi phí tài nguyên nâng T10",
      "---",
      "## Mẹo Quan Trọng",
      "",
      "| Cấp | Gỗ |",
      "| --- | --- |",
      "| T10 | 50M |",
    ].join("\n");
    const goodFile = new File([validMd], "t10-guide.md", {
      type: "text/markdown",
    });
    Object.defineProperty(goodFile, "text", {
      value: vi.fn().mockResolvedValue(validMd),
    });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [goodFile] } });
    });

    await waitFor(() => {
      expect(
        (screen.getByLabelText(/Tiêu đề \(VI\)/i) as HTMLInputElement).value
      ).toBe("Cẩm Nang Lính Tier 10");
      expect(screen.getByText("Mẹo Quan Trọng")).toBeDefined();
      expect(screen.getByText("50M")).toBeDefined();
    });

    // Test unsaved-changes confirmation when clicking back
    fireEvent.click(screen.getByRole("button", { name: /Quay lại/i }));
    expect(
      await screen.findByText(/Thay đổi chưa được lưu/i)
    ).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /Ở lại soạn tiếp/i }));

    // Publish post
    fireEvent.click(screen.getByRole("button", { name: /Xuất bản/i }));

    await waitFor(() => {
      expect(mockAdminGuidesOps.createAdminGuidePostAction).toHaveBeenCalledWith(
        expect.objectContaining({
          topic_id: "topic-1",
          title_vi: "Cẩm Nang Lính Tier 10",
          summary_vi: "Tối ưu chi phí tài nguyên nâng T10",
          content_md_vi: expect.stringContaining("## Mẹo Quan Trọng"),
          status: "PUBLISHED",
        })
      );
    });
  });

  it("renders single-DOM [Soạn Thảo | Xem Trước] toggle on mobile viewports", async () => {
    mockUseIsMobile.mockReturnValue(true);
    render(<TabGuides />);

    await waitFor(() => {
      expect(
        screen.getByText("Hướng Dẫn Tân Thủ Top Heroes")
      ).toBeDefined();
    });

    fireEvent.click(screen.getByRole("button", { name: /\+ Viết bài Markdown/i }));

    const editorArea = await screen.findByLabelText(/Nội dung Markdown \(VI\)/i);
    fireEvent.change(editorArea, {
      target: { value: "## Tiêu đề Mobile\n\nĐoạn **xem trước**." },
    });

    // On mobile, only active pane is mounted
    expect(screen.queryByText("Tiêu đề Mobile")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Xem Trước/i }));
    expect(await screen.findByText("Tiêu đề Mobile")).toBeDefined();
    expect(
      screen.queryByLabelText(/Nội dung Markdown \(VI\)/i)
    ).toBeNull();
  });
});
