import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { buildAdminNavGroups } from "@/components/dashboard/admin/admin-sidebar";
import { TabSubscriptions } from "@/components/dashboard/admin/tab-subscriptions";

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

const mockGetAdminSubscriptionsAction = vi.fn();
const mockGrantAdminProAction = vi.fn();
const mockGetAdminAccountSubscriptionsAction = vi.fn();
const mockGrantAdminAccountProAction = vi.fn();
const mockRevokeAdminAccountProAction = vi.fn();

vi.mock("@/actions/admin", () => ({
  getAdminSubscriptionsAction: (...args: any[]) => mockGetAdminSubscriptionsAction(...args),
  grantAdminProAction: (...args: any[]) => mockGrantAdminProAction(...args),
  getAdminAccountSubscriptionsAction: (...args: any[]) => mockGetAdminAccountSubscriptionsAction(...args),
  grantAdminAccountProAction: (...args: any[]) => mockGrantAdminAccountProAction(...args),
  revokeAdminAccountProAction: (...args: any[]) => mockRevokeAdminAccountProAction(...args),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn(), toasts: [] }),
}));

vi.mock("@/hooks/use-is-mobile", () => ({
  useIsMobile: () => false,
}));

describe("Admin Sidebar & TabSubscriptions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetAdminSubscriptionsAction.mockResolvedValue({
      success: true,
      data: {
        items: [
          {
            id: "sub-1",
            game_account_id: "acc-1",
            uid: "1000000000001",
            nickname: "DragonLord",
            server_id: "1024",
            country: "VN",
            token_status: "READY",
            activity_status: "ACTIVE",
            auto_redeem: true,
            auto_checkin: true,
            slot_active: true,
            plan_code: "PRO",
            status: "ACTIVE",
            source: "ADMIN_GRANT",
            starts_at: "2026-12-20T15:00:00.000Z",
            ends_at: "2027-01-19T15:00:00.000Z",
            note: "Ưu tiên team",
            granted_by: "admin",
            is_currently_active: true,
            created_at: "2026-12-20T15:00:00.000Z",
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
        total_pages: 1,
        summary: {
          active_total: 12,
          admin_granted_active: 5,
          paid_active: 7,
          expiring_soon_7d: 2,
        },
      },
    });
  });

  it("places 'Gói PRO & Hội Viên' (subscriptions) inside 'Tài khoản' directly below 'Tài Khoản & Bot'", () => {
    const groups = buildAdminNavGroups({
      accountsCount: 100,
      activeProCount: 12,
      payingWhalesCount: 8,
    });
    const accGroup = groups.find((g) => g.groupId === "accounts-group");
    expect(accGroup).toBeDefined();
    const ids = accGroup!.items.map((i) => i.id);
    expect(ids).toEqual(["accounts", "subscriptions", "whale-analytics"]);
    expect(accGroup!.items[1]?.label).toBe("Gói PRO & Hội Viên");
    expect(accGroup!.items[1]?.badgeValue).toBe(12);
  });

  it("renders KPI summary cards, filter chips, and subscription list", async () => {
    render(<TabSubscriptions />);

    expect(await screen.findByText("DragonLord")).toBeTruthy();
    expect(screen.getByText("Ưu tiên team")).toBeTruthy();
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByText("5")).toBeTruthy();
    expect(screen.getByText("7")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();

    const expiringChip = screen.getByRole("button", { name: "Sắp hết hạn ≤7d" });
    fireEvent.click(expiringChip);

    await waitFor(() =>
      expect(mockGetAdminSubscriptionsAction).toHaveBeenCalledWith(
        expect.objectContaining({ status: "EXPIRING_SOON" })
      )
    );
  });

  it("opens bulk/new PRO grant dialog when clicking '+ Cấp PRO'", async () => {
    render(<TabSubscriptions />);
    await screen.findByText("DragonLord");

    const addBtn = screen.getByRole("button", { name: /Cấp PRO/i });
    fireEvent.click(addBtn);

    expect(await screen.findByText(/Cấp \/ Gia Hạn Gói PRO/i)).toBeTruthy();
  });
});
