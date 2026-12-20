import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { TabAccounts } from "../src/components/dashboard/admin/tab-accounts";
import { WeeklyCheckinTimeline } from "../src/components/dashboard/admin/weekly-checkin-timeline";
import { AccountRedemptionsDialog } from "../src/components/dashboard/admin/account-redemptions-dialog";
import { AccountCheckinsDialog } from "../src/components/dashboard/admin/account-checkins-dialog";
import type { AdminAccountItem, AdminWeeklyTimelineItem, AdminAccountCheckinHistory } from "../src/types/api";

const mockGetAdminAccountRedemptionsAction = vi.fn();
const mockGetAdminAccountCheckinsAction = vi.fn();
const mockGetAdminWeeklyTimelineAction = vi.fn();
const mockRetryAdminCheckinAction = vi.fn();
const mockRetryAdminAccountTodayCheckinAction = vi.fn();
const mockGetAdminAccountPaymentsAction = vi.fn();

vi.mock("@/actions/admin", () => ({
  getAdminAccountRedemptionsAction: (...args: any[]) => mockGetAdminAccountRedemptionsAction(...args),
  getAdminAccountCheckinsAction: (...args: any[]) => mockGetAdminAccountCheckinsAction(...args),
  getAdminWeeklyTimelineAction: (...args: any[]) => mockGetAdminWeeklyTimelineAction(...args),
  retryAdminCheckinAction: (...args: any[]) => mockRetryAdminCheckinAction(...args),
  retryAdminAccountTodayCheckinAction: (...args: any[]) => mockRetryAdminAccountTodayCheckinAction(...args),
  getAdminAccountPaymentsAction: (...args: any[]) => mockGetAdminAccountPaymentsAction(...args),
}));

const mockToast = vi.fn();
vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    toast: (...args: any[]) => mockToast(...args),
    toasts: [],
  }),
}));

describe("Admin Account Actions and Weekly Timeline", () => {
  const mockAccount: AdminAccountItem = {
    id: "acc-test-1",
    uid: "1000000000001",
    nickname: "DragonLord",
    server_id: "1024",
    active_plan: "PRO",
    ends_at: "2026-12-31T23:59:59Z",
    auto_redeem: true,
    auto_checkin: true,
    token_status: "VALID",
    created_at: "2026-10-01T00:00:00Z",
  };

  const createMockHistory = (): AdminAccountCheckinHistory => ({
    account: {
      id: "acc-test-1",
      uid: "1000000000001",
      nickname: "DragonLord",
      server_id: "1024",
    },
    stats: {
      total_days: 14,
      checked_days: 10,
      streak: 3,
    },
    weeks: {
      current_week: [
        {
          game_day: "2026-10-12",
          day_of_week: 1,
          label: "Thứ 2",
          status: "SUCCESS",
          is_today: false,
          is_future: false,
          checked_at: "2026-10-12T01:00:00Z",
        },
        {
          game_day: "2026-10-13",
          day_of_week: 2,
          label: "Thứ 3",
          status: "FAILED",
          is_today: true,
          is_future: false,
          checked_at: "2026-10-13T01:00:00Z",
        },
        {
          game_day: "2026-10-14",
          day_of_week: 3,
          label: "Thứ 4",
          status: "UPCOMING",
          is_today: false,
          is_future: true,
          checked_at: null,
        },
        {
          game_day: "2026-10-15",
          day_of_week: 4,
          label: "Thứ 5",
          status: "UPCOMING",
          is_today: false,
          is_future: true,
          checked_at: null,
        },
        {
          game_day: "2026-10-16",
          day_of_week: 5,
          label: "Thứ 6",
          status: "UPCOMING",
          is_today: false,
          is_future: true,
          checked_at: null,
        },
        {
          game_day: "2026-10-17",
          day_of_week: 6,
          label: "Thứ 7",
          status: "UPCOMING",
          is_today: false,
          is_future: true,
          checked_at: null,
        },
        {
          game_day: "2026-10-18",
          day_of_week: 7,
          label: "Chủ Nhật",
          status: "UPCOMING",
          is_today: false,
          is_future: true,
          checked_at: null,
        },
      ],
      previous_week: [
        {
          game_day: "2026-10-05",
          day_of_week: 1,
          label: "Thứ 2",
          status: "SUCCESS",
          is_today: false,
          is_future: false,
          checked_at: "2026-10-05T01:00:00Z",
        },
        {
          game_day: "2026-10-06",
          day_of_week: 2,
          label: "Thứ 3",
          status: "SUCCESS",
          is_today: false,
          is_future: false,
          checked_at: "2026-10-06T01:00:00Z",
        },
        {
          game_day: "2026-10-07",
          day_of_week: 3,
          label: "Thứ 4",
          status: "SUCCESS",
          is_today: false,
          is_future: false,
          checked_at: "2026-10-07T01:00:00Z",
        },
        {
          game_day: "2026-10-08",
          day_of_week: 4,
          label: "Thứ 5",
          status: "SUCCESS",
          is_today: false,
          is_future: false,
          checked_at: "2026-10-08T01:00:00Z",
        },
        {
          game_day: "2026-10-09",
          day_of_week: 5,
          label: "Thứ 6",
          status: "SUCCESS",
          is_today: false,
          is_future: false,
          checked_at: "2026-10-09T01:00:00Z",
        },
        {
          game_day: "2026-10-10",
          day_of_week: 6,
          label: "Thứ 7",
          status: "SUCCESS",
          is_today: false,
          is_future: false,
          checked_at: "2026-10-10T01:00:00Z",
        },
        {
          game_day: "2026-10-11",
          day_of_week: 7,
          label: "Chủ Nhật",
          status: "SUCCESS",
          is_today: false,
          is_future: false,
          checked_at: "2026-10-11T01:00:00Z",
        },
      ],
    },
  });

  const mockTimelineData: AdminWeeklyTimelineItem[] = [
    { day_of_week: 1, label: "Thứ 2", game_day: "2026-10-12", success_count: 45, total_eligible: 48, is_today: false, is_future: false },
    { day_of_week: 2, label: "Thứ 3", game_day: "2026-10-13", success_count: 40, total_eligible: 48, is_today: true, is_future: false },
    { day_of_week: 3, label: "Thứ 4", game_day: "2026-10-14", success_count: 0, total_eligible: 48, is_today: false, is_future: true },
    { day_of_week: 4, label: "Thứ 5", game_day: "2026-10-15", success_count: 0, total_eligible: 48, is_today: false, is_future: true },
    { day_of_week: 5, label: "Thứ 6", game_day: "2026-10-16", success_count: 0, total_eligible: 48, is_today: false, is_future: true },
    { day_of_week: 6, label: "Thứ 7", game_day: "2026-10-17", success_count: 0, total_eligible: 48, is_today: false, is_future: true },
    { day_of_week: 7, label: "Chủ Nhật", game_day: "2026-10-18", success_count: 0, total_eligible: 48, is_today: false, is_future: true },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("TabAccounts Action Buttons", () => {
    it("should render Gift and CalendarCheck action buttons on each account row", () => {
      render(
        <TabAccounts
          accounts={[mockAccount]}
          onToggle={vi.fn()}
          updatingId={null}
        />
      );

      const giftBtn = screen.getByRole("button", { name: /Lịch sử nhận giftcode/i });
      const checkinBtn = screen.getByRole("button", { name: /Lịch sử điểm danh/i });

      expect(giftBtn).toBeDefined();
      expect(checkinBtn).toBeDefined();
    });

    it("should trigger getAdminAccountRedemptionsAction when clicking Gift action button", async () => {
      mockGetAdminAccountRedemptionsAction.mockResolvedValueOnce({
        success: true,
        data: [],
      });

      render(
        <TabAccounts
          accounts={[mockAccount]}
          onToggle={vi.fn()}
          updatingId={null}
        />
      );

      const giftBtn = screen.getByRole("button", { name: /Lịch sử nhận giftcode/i });
      fireEvent.click(giftBtn);

      await waitFor(() => {
        expect(mockGetAdminAccountRedemptionsAction).toHaveBeenCalledWith("acc-test-1");
      });
    });

    it("should render Funtap Payment History button and open AccountPaymentsDialog with KPIs, partial history notice, and orders", async () => {
      mockGetAdminAccountPaymentsAction.mockResolvedValueOnce({
        success: true,
        data: {
          account: {
            id: "acc-test-1",
            uid: "1000000000001",
            nickname: "DragonLord",
            server_id: "1024",
          },
          items: [
            {
              id: "H17928975151436-H17928975150814",
              txn_no: "H17928975151436",
              order_no: "H17928975150814",
              description: "Gói 1199000 Khối Vàng",
              amount: 1199000,
              currency: "VND",
              method: "QR_9PAY",
              acquirer: "qr_9pay",
              status: 3,
              is_success: true,
              created_at: "2026-10-25 10:05:15",
              completed_at: "2026-10-25 10:05:34",
              duration_seconds: 19,
            },
          ],
          total: 1,
          page: 1,
          limit: 20,
          total_pages: 1,
          summary: {
            total_orders: 300,
            fetched_orders: 250,
            success_orders: 250,
            total_amount_vnd: 1199000,
            average_amount_vnd: 1199000,
            max_order_amount_vnd: 1199000,
            max_order_description: "Gói 1199000 Khối Vàng",
            first_payment_at: "2026-10-25 10:05:34",
            last_payment_at: "2026-10-25 10:05:34",
            spender_tier: "DOLPHIN",
            is_partial_history: true,
            methods_breakdown: [{ method: "QR_9PAY", count: 1, amount_vnd: 1199000 }],
          },
          fetched_at: "2026-10-25T10:06:00.000Z",
        },
      });

      render(
        <TabAccounts
          accounts={[mockAccount]}
          onToggle={vi.fn()}
          updatingId={null}
        />
      );

      const paymentBtn = screen.getByRole("button", { name: /Lịch sử nạp Funtap/i });
      expect(paymentBtn).toBeDefined();
      fireEvent.click(paymentBtn);

      await waitFor(() => {
        expect(mockGetAdminAccountPaymentsAction).toHaveBeenCalledWith(
          "acc-test-1",
          expect.objectContaining({ page: 1, limit: 20 })
        );
      });

      expect(await screen.findByText(/Lịch Sử Nạp Game \(Funtap\)/i)).toBeDefined();
      expect((await screen.findAllByText(/Gói 1199000 Khối Vàng/i)).length).toBeGreaterThan(0);
      expect(screen.getByText("H17928975151436")).toBeDefined();
      expect(screen.getByText(/Đang tổng hợp 250\/300 giao dịch gần nhất/i)).toBeDefined();
    });

    it("should render Dual-Channel FUNTAP + OFFICIAL_STORE orders and breakdown in AccountPaymentsDialog", async () => {
      mockGetAdminAccountPaymentsAction.mockResolvedValueOnce({
        success: true,
        data: {
          account: {
            id: "acc-test-1",
            uid: "1000000000001",
            nickname: "DragonLord",
            server_id: "1024",
            country: "SG",
          },
          items: [
            {
              id: "STORE-9001",
              channel: "OFFICIAL_STORE",
              txn_no: "STORE-9001",
              order_no: "9001",
              description: "TopHeroes Web Store (+5,000 Pts ≈ $50.00)",
              amount: 1250000,
              raw_amount: 5000,
              currency: "PTS",
              amount_vnd_est: 1250000,
              method: "OFFICIAL_STORE",
              acquirer: "rivergame_store",
              status: 1,
              is_success: true,
              created_at: "2026-10-26 10:00:00",
              completed_at: "2026-10-26 10:00:00",
              duration_seconds: null,
            },
            {
              id: "STORE-9002",
              channel: "OFFICIAL_STORE",
              txn_no: "STORE-9002",
              order_no: "9002",
              description: "Hoàn tiền Official Store (-1,000 Pts)",
              amount: 250000,
              raw_amount: 1000,
              currency: "STORE_POINT",
              amount_vnd_est: 250000,
              method: "OFFICIAL_STORE",
              acquirer: "Official Store",
              status: "REFUNDED" as any,
              is_success: false,
              created_at: "2026-10-27 10:00:00",
              completed_at: "2026-10-27 10:00:00",
              duration_seconds: null,
            },
          ],
          total: 1,
          page: 1,
          limit: 20,
          total_pages: 1,
          summary: {
            total_orders: 1,
            fetched_orders: 1,
            success_orders: 1,
            total_amount_vnd: 1250000,
            funtap_amount_vnd: 0,
            store_amount_pts: 5000,
            store_amount_vnd_est: 1250000,
            average_amount_vnd: 1250000,
            max_order_amount_vnd: 1250000,
            max_order_description: "TopHeroes Web Store (+5,000 Pts ≈ $50.00)",
            first_payment_at: "2026-10-26 10:00:00",
            last_payment_at: "2026-10-26 10:00:00",
            spender_tier: "MEGA_WHALE",
            is_partial_history: false,
            methods_breakdown: [{ method: "OFFICIAL_STORE", count: 1, amount_vnd: 1250000 }],
          },
          fetched_at: "2026-10-26T10:06:00.000Z",
        },
      });

      render(
        <TabAccounts
          accounts={[mockAccount]}
          onToggle={vi.fn()}
          updatingId={null}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: /Lịch sử nạp Funtap/i }));

      expect(await screen.findByText(/MEGA WHALE/i)).toBeDefined();
      expect(screen.getByText(/\+5\.000 Pts/i)).toBeDefined();
      expect(screen.getByText(/-1\.000 Pts/i)).toBeDefined();
      expect(screen.getByText("HOÀN TIỀN")).toBeDefined();
      expect(screen.getByText(/Official Store: 5\.000 Pts/i)).toBeDefined();
    });

    it("should display upstream error state and retry when clicking Thử lại in AccountPaymentsDialog", async () => {
      mockGetAdminAccountPaymentsAction
        .mockResolvedValueOnce({
          success: false,
          error: {
            code: "UPSTREAM_PAYMENT_ERROR",
            message: "Không thể kết nối tới cổng lịch sử nạp Funtap. Vui lòng thử lại sau.",
          },
        })
        .mockResolvedValueOnce({
          success: true,
          data: {
            account: {
              id: "acc-test-1",
              uid: "1000000000001",
              nickname: "DragonLord",
              server_id: "1024",
            },
            items: [],
            total: 0,
            page: 1,
            limit: 20,
            total_pages: 1,
            summary: {
              total_orders: 0,
              fetched_orders: 0,
              success_orders: 0,
              total_amount_vnd: 0,
              average_amount_vnd: 0,
              max_order_amount_vnd: 0,
              max_order_description: null,
              first_payment_at: null,
              last_payment_at: null,
              spender_tier: "F2P",
              is_partial_history: false,
              methods_breakdown: [],
            },
            fetched_at: "2026-10-25T10:06:00.000Z",
          },
        });

      render(
        <TabAccounts
          accounts={[mockAccount]}
          onToggle={vi.fn()}
          updatingId={null}
        />
      );

      fireEvent.click(screen.getByRole("button", { name: /Lịch sử nạp Funtap/i }));

      expect(
        await screen.findByText(/Không thể kết nối tới cổng lịch sử nạp Funtap/i)
      ).toBeDefined();

      fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));

      expect(
        await screen.findByText(/Tài khoản này chưa có lịch sử nạp qua cổng Funtap/i)
      ).toBeDefined();
    });

    it("should trigger getAdminAccountCheckinsAction when clicking CalendarCheck action button", async () => {
      mockGetAdminAccountCheckinsAction.mockResolvedValueOnce({
        success: true,
        data: createMockHistory(),
      });

      render(
        <TabAccounts
          accounts={[mockAccount]}
          onToggle={vi.fn()}
          updatingId={null}
        />
      );

      const checkinBtn = screen.getByRole("button", { name: /Lịch sử điểm danh/i });
      fireEvent.click(checkinBtn);

      await waitFor(() => {
        expect(mockGetAdminAccountCheckinsAction).toHaveBeenCalledWith("acc-test-1", 2);
      });
    });
  });

  describe("AccountRedemptionsDialog Component", () => {
    it("should render redemptions, allow search and status filtering", async () => {
      mockGetAdminAccountRedemptionsAction.mockResolvedValueOnce({
        success: true,
        data: [
          {
            id: "red-1",
            game_account_id: "acc-test-1",
            uid: "1000000000001",
            nickname: "DragonLord",
            server_id: "1024",
            gift_code: "HERO_SUCCESS",
            status: "SUCCESS",
            api_message: "",
            created_at: "2026-10-12T10:00:00Z",
          },
          {
            id: "red-2",
            game_account_id: "acc-test-1",
            uid: "1000000000001",
            nickname: "DragonLord",
            server_id: "1024",
            gift_code: "HERO_FAILED",
            status: "FAILED",
            api_message: "Code expired",
            created_at: "2026-10-12T11:00:00Z",
          },
        ],
      });

      render(
        <AccountRedemptionsDialog
          account={mockAccount}
          open={true}
          onOpenChange={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(screen.getByText("HERO_SUCCESS")).toBeDefined();
        expect(screen.getByText("HERO_FAILED")).toBeDefined();
      });

      // Filter by "Lỗi" tab
      const failedTab = screen.getByRole("button", { name: /Lỗi/i });
      fireEvent.click(failedTab);

      expect(screen.queryByText("HERO_SUCCESS")).toBeNull();
      expect(screen.getByText("HERO_FAILED")).toBeDefined();
    });

    it("should support server-paginated response with summary badge counts and page navigation", async () => {
      mockGetAdminAccountRedemptionsAction
        .mockResolvedValueOnce({
          success: true,
          data: {
            items: [
              {
                id: "red-page1-1",
                account_id: "acc-test-1",
                uid: "1000000000001",
                nickname: "HeroCommander",
                server_id: "1024",
                gift_code: "PAGE1_CODE",
                status: "SUCCESS",
                api_message: "OK",
                created_at: new Date().toISOString(),
              },
            ],
            total: 45,
            page: 1,
            limit: 20,
            total_pages: 3,
            summary: {
              total_redemptions: 45,
              failed_count: 3,
              distinct_codes: ["PAGE1_CODE"],
              success_count: 40,
              already_redeemed_count: 2,
              expired_count: 0,
            },
          },
        })
        .mockResolvedValueOnce({
          success: true,
          data: {
            items: [
              {
                id: "red-page2-1",
                account_id: "acc-test-1",
                uid: "1000000000001",
                nickname: "HeroCommander",
                server_id: "1024",
                gift_code: "PAGE2_CODE",
                status: "SUCCESS",
                api_message: "OK",
                created_at: new Date().toISOString(),
              },
            ],
            total: 45,
            page: 2,
            limit: 20,
            total_pages: 3,
            summary: {
              total_redemptions: 45,
              failed_count: 3,
              distinct_codes: ["PAGE1_CODE", "PAGE2_CODE"],
              success_count: 40,
              already_redeemed_count: 2,
              expired_count: 0,
            },
          },
        });

      render(
        <AccountRedemptionsDialog
          open={true}
          onOpenChange={vi.fn()}
          account={mockAccount}
        />
      );

      // Verify summary count badge: 40 + 2 = 42 / 45
      await waitFor(() => {
        expect(screen.getByText("42/45 Mã Thành Công")).toBeDefined();
        expect(screen.getByText("PAGE1_CODE")).toBeDefined();
      });

      // Navigate to page 2 via AdminPagination
      const nextPageBtn = screen.getByTitle("Trang sau");
      fireEvent.click(nextPageBtn);

      await waitFor(() => {
        expect(mockGetAdminAccountRedemptionsAction).toHaveBeenCalledWith(
          "acc-test-1",
          expect.objectContaining({
            page: 2,
            limit: 20,
          })
        );
        expect(screen.getByText("PAGE2_CODE")).toBeDefined();
      });
    });
  });

  describe("AccountCheckinsDialog Component", () => {
    it("should display audit metrics, 00:00 UTC notice, reason notes, and call retryAdminAccountTodayCheckinAction on today retry", async () => {
      const history = createMockHistory();
      history.weeks.current_week[2] = {
        ...history.weeks.current_week[2]!,
        status: "UNCHECKED",
        is_future: false,
        reason_code: "MISSED_NO_LOG",
      };
      mockGetAdminAccountCheckinsAction.mockResolvedValue({
        success: true,
        data: history,
      });
      mockRetryAdminAccountTodayCheckinAction.mockResolvedValueOnce({
        success: true,
        data: {
          id: "chk-today",
          game_day: "2026-10-13",
          status: "SUCCESS",
          api_message: "",
          already_completed: false,
        },
      });

      render(
        <AccountCheckinsDialog
          account={mockAccount}
          open={true}
          onOpenChange={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/3d streak/i)).toBeDefined();
        expect(screen.getByText(/00:00 UTC/i)).toBeDefined();
        expect(screen.getByText(/10\/14 Ngày/i)).toBeDefined();
        expect(screen.getByText(/Ngủ đông hoặc tạm dừng/i)).toBeDefined();
      });

      const retryTodayBtn = screen.getByRole("button", { name: /Thử lại hôm nay/i });
      expect(retryTodayBtn).toBeDefined();

      fireEvent.click(retryTodayBtn);

      await waitFor(() => {
        expect(mockRetryAdminAccountTodayCheckinAction).toHaveBeenCalledWith("acc-test-1");
        expect(mockGetAdminAccountCheckinsAction).toHaveBeenCalledTimes(2);
        expect(mockToast).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Điểm danh hôm nay thành công",
          })
        );
      });
    });
  });

  describe("WeeklyCheckinTimeline Component", () => {
    it("should render 7 nodes from Monday to Sunday and highlight today", async () => {
      mockGetAdminWeeklyTimelineAction.mockResolvedValueOnce({
        success: true,
        data: mockTimelineData,
      });

      const onSelectDay = vi.fn();

      render(
        <WeeklyCheckinTimeline
          selectedDay={null}
          onSelectDay={onSelectDay}
        />
      );

      await waitFor(() => {
        expect(mockGetAdminWeeklyTimelineAction).toHaveBeenCalled();
      });

      expect(await screen.findByText("Thứ 2")).toBeDefined();
      expect(screen.getByText("Thứ 3")).toBeDefined();
      expect(screen.getByText("Chủ Nhật")).toBeDefined();
      expect(screen.getByText("45")).toBeDefined();
      expect(screen.getByText("Hôm nay")).toBeDefined();
    });

    it("should trigger onSelectDay when clicking a node to filter or unfilter", async () => {
      mockGetAdminWeeklyTimelineAction.mockResolvedValueOnce({
        success: true,
        data: mockTimelineData,
      });

      const onSelectDay = vi.fn();

      render(
        <WeeklyCheckinTimeline
          selectedDay={null}
          onSelectDay={onSelectDay}
        />
      );

      await waitFor(() => {
        expect(screen.getByText("Thứ 2")).toBeDefined();
      });

      const mondayBtn = screen.getByRole("button", { name: /Mốc điểm danh Thứ 2/i });
      fireEvent.click(mondayBtn);

      expect(onSelectDay).toHaveBeenCalledWith("2026-10-12");
    });
  });
});
