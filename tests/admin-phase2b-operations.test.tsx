import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const adminActions = vi.hoisted(() => ({
  getAdminGiftcodesAction: vi.fn(),
  createAdminGiftcodeAction: vi.fn(),
  updateAdminGiftcodeAction: vi.fn(),
  verifyAdminGiftcodeAction: vi.fn(),
  getAdminGiftcodeReceiversAction: vi.fn(),
  getAdminCheckinsAction: vi.fn(),
  retryAdminCheckinAction: vi.fn(),
  retryAllAdminCheckinsAction: vi.fn(),
  getAdminWeeklyTimelineAction: vi.fn(),
  getAdminRedemptionsAction: vi.fn(),
  retryAdminRedemptionAction: vi.fn(),
  retryAllAdminRedemptionsAction: vi.fn(),
  getAdminAccountRedemptionsAction: vi.fn(),
  getAdminAccountCheckinsAction: vi.fn(),
  getAdminAccountPaymentsAction: vi.fn(),
}));

const commentActions = vi.hoisted(() => ({
  getAdminCommentsAction: vi.fn(),
  updateAdminCommentAction: vi.fn(),
  replyAdminCommentAction: vi.fn(),
  getAdminBannedWordsAction: vi.fn(),
  updateAdminBannedWordsAction: vi.fn(),
}));

vi.mock("@/actions/admin", () => adminActions);
vi.mock("@/actions/comments", () => commentActions);
vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn(), toasts: [] }),
}));

import { TabGiftcodes } from "@/components/dashboard/admin/tab-giftcodes";
import { WeeklyCheckinTimeline } from "@/components/dashboard/admin/weekly-checkin-timeline";
import { TabCheckins } from "@/components/dashboard/admin/tab-checkins";
import { TabRedemptions } from "@/components/dashboard/admin/tab-redemptions";
import { TabComments } from "@/components/dashboard/admin/tab-comments";
import { EditGiftcodeDialog } from "@/components/dashboard/admin/edit-giftcode-dialog";

describe("Phase 2B — TabGiftcodes", () => {
  beforeEach(() => {
    Object.values(adminActions).forEach((fn) => fn.mockReset());
    Object.values(commentActions).forEach((fn) => fn.mockReset());
  });

  it("uses active_eligible_count for progress and safely clamps legacy codes where redeemed_count > active_eligible_count", async () => {
    adminActions.getAdminGiftcodesAction.mockResolvedValue({
      success: true,
      data: {
        items: [
          {
            id: "gc-active",
            code: "ACTIVE2026",
            status: "VALID",
            source: "Discord Bot",
            valid_from: null,
            valid_to: null,
            discovered_at: "2026-12-16T00:00:00Z",
            redeemed_count: 256,
            total_accounts: 1076,
            active_eligible_count: 512,
            rewards: "500 Kim Cương",
            is_public: true,
          },
          {
            id: "gc-legacy",
            code: "LEGACY2025",
            status: "EXPIRED",
            source: "Hệ Thống",
            valid_from: null,
            valid_to: null,
            discovered_at: "2025-12-01T00:00:00Z",
            redeemed_count: 780,
            total_accounts: 1076,
            active_eligible_count: 512,
            rewards: "300 Kim Cương",
            is_public: true,
          },
        ],
        total: 2,
        page: 1,
        limit: 20,
        total_pages: 1,
        summary: { total_codes: 2, active_codes_count: 1 },
      },
    });

    render(<TabGiftcodes />);

    expect(await screen.findByText("256/512")).toBeDefined();
    expect(screen.getByText("50%")).toBeDefined();

    // Legacy code: displays clear Active label & clamps percentage to 100% (never 152%)
    expect(screen.getByText("Đã đổi 780 (512 Active)")).toBeDefined();
    expect(screen.getByText("100%")).toBeDefined();
    expect(screen.queryByText("152%")).toBeNull();
  });

  it("shows explicit error banner with Retry button instead of silent MOCK_GIFT_CODES fallback on API error, and syncs refreshSignal", async () => {
    adminActions.getAdminGiftcodesAction
      .mockResolvedValueOnce({
        success: false,
        error: { code: "NETWORK_ERROR", message: "Mất kết nối API Giftcode" },
      })
      .mockResolvedValueOnce({
        success: true,
        data: { items: [], total: 0, page: 1, limit: 20, total_pages: 1 },
      });

    const { rerender } = render(<TabGiftcodes refreshSignal={0} />);

    expect(await screen.findByText(/Mất kết nối API Giftcode/i)).toBeDefined();
    expect(screen.queryByText("HERO2026")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));
    await waitFor(() => expect(adminActions.getAdminGiftcodesAction).toHaveBeenCalledTimes(2));

    rerender(<TabGiftcodes refreshSignal={1} />);
    await waitFor(() => expect(adminActions.getAdminGiftcodesAction).toHaveBeenCalledTimes(3));
  });
});

describe("Phase 2B — WeeklyCheckinTimeline & TabCheckins", () => {
  beforeEach(() => {
    Object.values(adminActions).forEach((fn) => fn.mockReset());
  });

  it("WeeklyCheckinTimeline uses responsive grid without min-w-[620px], computes % against Active 7d total_eligible, and handles errors", async () => {
    adminActions.getAdminWeeklyTimelineAction
      .mockResolvedValueOnce({
        success: false,
        error: { code: "TIMEOUT", message: "Không tải được timeline 7 ngày" },
      })
      .mockResolvedValueOnce({
        success: true,
        data: [
          {
            day_of_week: 1,
            label: "Thứ 2",
            game_day: "2026-12-14",
            success_count: 256,
            total_eligible: 512,
            is_today: false,
            is_future: false,
          },
          {
            day_of_week: 2,
            label: "Thứ 3",
            game_day: "2026-12-15",
            success_count: 512,
            total_eligible: 512,
            is_today: true,
            is_future: false,
          },
        ],
      });

    const { container } = render(
      <WeeklyCheckinTimeline selectedDay={null} onSelectDay={vi.fn()} />
    );

    expect(await screen.findByText(/Không tải được timeline 7 ngày/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));

    expect(await screen.findByText("50%")).toBeDefined();
    expect(screen.getByText("Hôm nay")).toBeDefined();
    expect(container.innerHTML).not.toContain("min-w-[620px]");
  });

  it("TabCheckins renders explicit error banner instead of MOCK_CHECKINS fallback and syncs refreshSignal", async () => {
    adminActions.getAdminWeeklyTimelineAction.mockResolvedValue({ success: true, data: [] });
    adminActions.getAdminCheckinsAction
      .mockResolvedValueOnce({
        success: false,
        error: { code: "SERVER_ERROR", message: "Không thể tải lịch sử điểm danh" },
      })
      .mockResolvedValueOnce({
        success: true,
        data: { items: [], total: 0, page: 1, limit: 20, total_pages: 1 },
      });

    const { rerender } = render(<TabCheckins refreshSignal={0} />);

    expect(await screen.findByText(/Không thể tải lịch sử điểm danh/i)).toBeDefined();
    expect(screen.queryByText("DragonSlayer")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));
    await waitFor(() => expect(adminActions.getAdminCheckinsAction).toHaveBeenCalledTimes(2));

    rerender(<TabCheckins refreshSignal={1} />);
    await waitFor(() => expect(adminActions.getAdminCheckinsAction).toHaveBeenCalledTimes(3));
  });
});

describe("Phase 2B — TabRedemptions", () => {
  beforeEach(() => {
    Object.values(adminActions).forEach((fn) => fn.mockReset());
  });

  it("renders explicit error banner instead of MOCK_REDEMPTIONS fallback and syncs refreshSignal", async () => {
    adminActions.getAdminRedemptionsAction
      .mockResolvedValueOnce({
        success: false,
        error: { code: "DB_UNAVAILABLE", message: "Lỗi tải lịch sử đổi giftcode" },
      })
      .mockResolvedValueOnce({
        success: true,
        data: { items: [], total: 0, page: 1, limit: 20, total_pages: 1 },
      });

    const { rerender } = render(<TabRedemptions refreshSignal={0} />);

    expect(await screen.findByText(/Lỗi tải lịch sử đổi giftcode/i)).toBeDefined();
    expect(screen.queryByText("DragonSlayer")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^Thử lại$/i }));
    await waitFor(() => expect(adminActions.getAdminRedemptionsAction).toHaveBeenCalledTimes(2));

    rerender(<TabRedemptions refreshSignal={1} />);
    await waitFor(() => expect(adminActions.getAdminRedemptionsAction).toHaveBeenCalledTimes(3));
  });
});

describe("Phase 2B — TabComments & Shared Dialogs", () => {
  beforeEach(() => {
    Object.values(adminActions).forEach((fn) => fn.mockReset());
    Object.values(commentActions).forEach((fn) => fn.mockReset());
  });

  it("TabComments syncs reload via refreshSignal without duplicate Refresh button and shows error banner on failure", async () => {
    commentActions.getAdminBannedWordsAction.mockResolvedValue({
      success: true,
      data: { default_words: [], custom_words: [] },
    });
    commentActions.getAdminCommentsAction
      .mockResolvedValueOnce({
        success: false,
        error: { code: "NETWORK_ERROR", message: "Không thể tải danh sách bình luận" },
      })
      .mockResolvedValueOnce({
        success: true,
        data: {
          items: [],
          total: 0,
          page: 1,
          limit: 20,
          total_pages: 1,
          summary: { pending_count: 0, approved_count: 0, hidden_count: 0 },
        },
      });

    const { rerender } = render(<TabComments refreshSignal={0} />);

    expect(await screen.findByText(/Không thể tải danh sách bình luận/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));
    await waitFor(() => expect(commentActions.getAdminCommentsAction).toHaveBeenCalledTimes(2));

    rerender(<TabComments refreshSignal={1} />);
    await waitFor(() => expect(commentActions.getAdminCommentsAction).toHaveBeenCalledTimes(3));
  });

  it("EditGiftcodeDialog does not fake onSuccess when updateAdminGiftcodeAction fails with NETWORK_ERROR", async () => {
    const onSuccess = vi.fn();
    const onOpenChange = vi.fn();
    adminActions.updateAdminGiftcodeAction.mockResolvedValueOnce({
      success: false,
      error: { code: "NETWORK_ERROR", message: "Không thể kết nối máy chủ" },
    });

    render(
      <EditGiftcodeDialog
        isOpen={true}
        onOpenChange={onOpenChange}
        onSuccess={onSuccess}
        giftCode={{
          id: "gc-1",
          code: "TEST2026",
          status: "VALID",
          source: "Discord Bot",
          valid_to: null,
          discovered_at: "2026-12-16T00:00:00Z",
          redeemed_count: 0,
          total_accounts: 100,
          is_public: true,
        }}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Lưu Thay Đổi/i }));
    await waitFor(() => expect(adminActions.updateAdminGiftcodeAction).toHaveBeenCalledTimes(1));
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
