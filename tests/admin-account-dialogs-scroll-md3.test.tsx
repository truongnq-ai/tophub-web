import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

const mockAdminActions = vi.hoisted(() => ({
  getAdminAccountPaymentsAction: vi.fn(),
  getAdminAccountCheckinsAction: vi.fn(),
  retryAdminAccountTodayCheckinAction: vi.fn(),
  getAdminAccountRedemptionsAction: vi.fn(),
}));

vi.mock("@/actions/admin", () => mockAdminActions);
vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn(), toasts: [] }),
}));

import {
  AccountPaymentsDialog,
  formatPaymentTimestamp,
} from "@/components/dashboard/admin/account-payments-dialog";
import { AccountCheckinsDialog } from "@/components/dashboard/admin/account-checkins-dialog";
import { AccountRedemptionsDialog } from "@/components/dashboard/admin/account-redemptions-dialog";
import type { AdminAccountItem } from "@/types/api";

const sampleAccount: AdminAccountItem = {
  id: "acc-1",
  uid: "2444899855052",
  nickname: "Bông Noel",
  server_id: "10956",
  country: "VN",
  active_plan: "FREE",
  ends_at: null,
  auto_redeem: true,
  auto_checkin: true,
  token_status: "VALID",
  created_at: "2026-10-01T00:00:00.000Z",
};

describe("Admin Account Detail Dialogs — PA2 Mobile Scroll & Google MD3 Compliance", () => {
  beforeEach(() => {
    Object.values(mockAdminActions).forEach((fn) => fn.mockReset());
  });

  it("formatPaymentTimestamp converts ISO-8601 UTC strings cleanly and preserves space-separated Funtap timestamps safely", () => {
    const isoFormatted = formatPaymentTimestamp("2026-12-20T03:50:58.000Z", "vi");
    expect(isoFormatted).not.toBe("2026-12-20T03:50:58.000Z");
    expect(isoFormatted).toContain("UTC");

    expect(formatPaymentTimestamp("2026-10-25 10:05:34", "vi")).toBe(
      "2026-10-25 10:05:34"
    );
    expect(formatPaymentTimestamp(null, "vi")).toBe("Chưa phát sinh");
  });

  it("AccountPaymentsDialog uses PA2 unified mobile scroll body, compact 2x2 KPI grid, pr-8 title clearance, and single-layer mobile containment", async () => {
    mockAdminActions.getAdminAccountPaymentsAction.mockResolvedValueOnce({
      success: true,
      data: {
        account: {
          id: "acc-1",
          uid: "2444899855052",
          nickname: "Bông Noel",
          server_id: "10956",
          country: "VN",
        },
        items: [
          {
            id: "txn-1",
            txn_no: "TXN217",
            order_no: "ORD217",
            description: "Gói 5000000 Khối Vàng",
            amount: 5000000,
            currency: "VND",
            method: "QR_DEEPLINK",
            acquirer: "bank",
            status: 3,
            is_success: true,
            created_at: "2026-12-20T03:50:58.000Z",
            completed_at: "2026-12-20T03:50:58.000Z",
            duration_seconds: 12,
          },
        ],
        total: 217,
        page: 1,
        limit: 20,
        total_pages: 11,
        summary: {
          total_orders: 217,
          fetched_orders: 217,
          success_orders: 217,
          total_amount_vnd: 148272000,
          funtap_amount_vnd: 148272000,
          average_amount_vnd: 683281,
          max_order_amount_vnd: 5000000,
          max_order_description: "Gói 5000000 Khối Vàng",
          first_payment_at: "2026-10-01T00:00:00.000Z",
          last_payment_at: "2026-12-20T03:50:58.000Z",
          spender_tier: "MEGA_WHALE",
          is_partial_history: false,
          methods_breakdown: [
            { method: "QR_9PAY", count: 62, amount_vnd: 30000000 },
            { method: "QR_DEEPLINK", count: 151, amount_vnd: 115000000 },
            { method: "QR_9PAY_MOMO", count: 2, amount_vnd: 1272000 },
            { method: "ZALO_PAY", count: 2, amount_vnd: 2000000 },
          ],
        },
        fetched_at: "2026-12-20T04:00:00.000Z",
      },
    });

    render(
      <AccountPaymentsDialog
        open={true}
        onOpenChange={vi.fn()}
        account={sampleAccount}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("TXN217")).toBeDefined();
    });

    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("max-h-[92dvh]");
    expect(dialog.className).toContain("gap-0");
    expect(dialog.className).toContain("overflow-hidden");

    const title = screen.getByRole("heading", {
      name: /Lịch Sử Nạp Game/i,
    });
    expect(title.className).toContain("pr-8");

    const scrollBody = screen.getByTestId("payments-scroll-body");
    expect(scrollBody.className).toContain("overflow-y-auto");
    expect(scrollBody.className).toContain("overscroll-y-contain");
    expect(scrollBody.className).toContain("min-h-0");
    expect(scrollBody.className).toContain("sm:overflow-hidden");

    const kpiGrid = screen.getByTestId("payments-kpi-grid");
    expect(kpiGrid.className).toContain("grid-cols-2");
    expect(kpiGrid.className).not.toContain("grid-cols-1");

    const ordersScroll = screen.getByTestId("payments-orders-scroll");
    expect(ordersScroll.className).toContain("sm:flex-1");
    expect(ordersScroll.className).toContain("sm:min-h-0");
    expect(ordersScroll.className).toContain("sm:overflow-y-auto");

    const allChannelBtn = screen.getByRole("button", { name: "Tất cả kênh" });
    expect(allChannelBtn.className).toContain("min-h-[44px]");

    // Raw ISO timestamp must not be leaked into KPI text
    expect(screen.queryByText("2026-12-20T03:50:58.000Z")).toBeNull();
  });

  it("AccountCheckinsDialog constrains inner list scroll height and clears close X button", async () => {
    mockAdminActions.getAdminAccountCheckinsAction.mockResolvedValueOnce({
      success: true,
      data: {
        account: {
          id: "acc-1",
          uid: "2444899855052",
          nickname: "Bông Noel",
          server_id: "10956",
        },
        stats: { total_days: 14, checked_days: 7, streak: 2 },
        weeks: { current_week: [], previous_week: [] },
      },
    });

    render(
      <AccountCheckinsDialog
        open={true}
        onOpenChange={vi.fn()}
        account={sampleAccount}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/7\/14 Ngày/i)).toBeDefined();
    });

    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("max-h-[92dvh]");
    expect(dialog.className).toContain("gap-0");
    expect(dialog.className).toContain("overflow-hidden");

    const title = screen.getByRole("heading", {
      name: /Lịch Sử Điểm Danh/i,
    });
    expect(title.className).toContain("pr-8");

    const scrollBody = screen.getByTestId("checkins-scroll-body");
    expect(scrollBody.className).toContain("overflow-y-auto");
    expect(scrollBody.className).toContain("min-h-0");

    const listScroll = screen.getByTestId("checkins-list-scroll");
    expect(listScroll.className).toContain("sm:flex-1");
    expect(listScroll.className).toContain("sm:min-h-0");
    expect(listScroll.className).toContain("sm:overflow-y-auto");
  });

  it("AccountRedemptionsDialog places filters inside unified mobile scroll body and constrains desktop list scroll", async () => {
    mockAdminActions.getAdminAccountRedemptionsAction.mockResolvedValueOnce({
      success: true,
      data: {
        items: [
          {
            id: "red-1",
            account_id: "acc-1",
            uid: "2444899855052",
            nickname: "Bông Noel",
            server_id: "10956",
            gift_code: "NOEL2026",
            status: "SUCCESS",
            api_message: "OK",
            created_at: "2026-12-20T03:00:00.000Z",
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
        total_pages: 1,
        summary: {
          total_redemptions: 1,
          success_count: 1,
          already_redeemed_count: 0,
          failed_count: 0,
          expired_count: 0,
        },
      },
    });

    render(
      <AccountRedemptionsDialog
        open={true}
        onOpenChange={vi.fn()}
        account={sampleAccount}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("NOEL2026")).toBeDefined();
    });

    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("max-h-[92dvh]");
    expect(dialog.className).toContain("gap-0");
    expect(dialog.className).toContain("overflow-hidden");

    const title = screen.getByRole("heading", {
      name: /Lịch Sử Nhận Giftcode/i,
    });
    expect(title.className).toContain("pr-8");

    const scrollBody = screen.getByTestId("redemptions-scroll-body");
    expect(scrollBody.className).toContain("overflow-y-auto");
    expect(scrollBody.className).toContain("min-h-0");

    const listScroll = screen.getByTestId("redemptions-list-scroll");
    expect(listScroll.className).toContain("sm:flex-1");
    expect(listScroll.className).toContain("sm:min-h-0");
    expect(listScroll.className).toContain("sm:overflow-y-auto");
  });
});
