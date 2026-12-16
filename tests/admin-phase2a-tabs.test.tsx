import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const actions = vi.hoisted(() => ({
  getAdminSystemParamsAction: vi.fn(),
  createAdminSystemParamAction: vi.fn(),
  updateAdminSystemParamAction: vi.fn(),
  deleteAdminSystemParamAction: vi.fn(),
  getAdminWhaleAnalyticsAction: vi.fn(),
  triggerAdminPaymentsSyncAllAction: vi.fn(),
  getAdminPaymentsSyncStatusAction: vi.fn(),
  getAdminProxiesAction: vi.fn(),
  createAdminProxiesAction: vi.fn(),
  updateAdminProxyAction: vi.fn(),
  deleteAdminProxyAction: vi.fn(),
  testAdminProxyAction: vi.fn(),
  updateAdminProxySettingsAction: vi.fn(),
  replayAdminFailedRecordsAction: vi.fn(),
  getAdminAnnouncementsAction: vi.fn(),
  createAdminAnnouncementAction: vi.fn(),
  updateAdminAnnouncementAction: vi.fn(),
  deleteAdminAnnouncementAction: vi.fn(),
  reorderAdminAnnouncementsAction: vi.fn(),
  resetAdminAnnouncementsAction: vi.fn(),
}));

vi.mock("@/actions/admin", () => actions);
vi.mock("@/i18n/routing", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  usePathname: () => "/",
}));
vi.mock("next-intl", () => ({ useLocale: () => "vi" }));

import { TabSystemParams } from "@/components/dashboard/admin/tab-system-params";
import { TabProxies } from "@/components/dashboard/admin/tab-proxies";
import { TabWhaleAnalytics } from "@/components/dashboard/admin/tab-whale-analytics";
import { TabAnnouncements } from "@/components/dashboard/admin/tab-announcements";

describe("Phase 2A — TabSystemParams", () => {
  beforeEach(() => {
    Object.values(actions).forEach((fn) => fn.mockReset());
    actions.getAdminSystemParamsAction.mockResolvedValue({
      success: true,
      data: {
        items: [
          {
            id: "sp_ka",
            group: "BOT_KEEPALIVE",
            code: "BOT_KEEPALIVE_ENFORCED",
            value: "false",
            description: "Siết điều kiện ghé web 7 ngày",
            status: "ACTIVE",
            created_at: "2026-12-16T00:00:00Z",
            updated_at: "2026-12-16T00:00:00Z",
          },
          {
            id: "sp_ac",
            group: "ANTI_CLONE",
            code: "ANTI_CLONE_ENFORCED",
            value: "false",
            description: "Giới hạn 2 UID miễn phí",
            status: "ACTIVE",
            created_at: "2026-12-16T00:00:00Z",
            updated_at: "2026-12-16T00:00:00Z",
          },
          {
            id: "sp_tier",
            group: "PAYMENT_SYNC",
            code: "TIER_WHALE_VND",
            value: "20000000",
            description: "Mốc Whale",
            status: "ACTIVE",
            created_at: "2026-12-16T00:00:00Z",
            updated_at: "2026-12-16T00:00:00Z",
          },
          {
            id: "sp_custom",
            group: "PAYMENT_SYNC",
            code: "CUSTOM_TUNABLE_KEY",
            value: "100",
            description: "Custom",
            status: "ACTIVE",
            created_at: "2026-12-16T00:00:00Z",
            updated_at: "2026-12-16T00:00:00Z",
          },
        ],
        groups: ["ANTI_CLONE", "BOT_KEEPALIVE", "PAYMENT_SYNC"],
      },
    });
    actions.updateAdminSystemParamAction.mockResolvedValue({ success: true, data: {} });
  });

  it("renders Quick Control switches with confirmation dialog and locks delete/quick-toggle/edit-code on core keys", async () => {
    render(<TabSystemParams />);

    const keepAliveSwitch = await screen.findByRole("switch", {
      name: /Bật\/tắt BOT_KEEPALIVE_ENFORCED/i,
    });
    expect(keepAliveSwitch.getAttribute("data-state")).toBe("unchecked");

    fireEvent.click(keepAliveSwitch);
    expect(actions.updateAdminSystemParamAction).not.toHaveBeenCalled();
    expect(await screen.findByText(/Xác nhận đổi chế độ vận hành/i)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Xác nhận áp dụng/i }));
    await waitFor(() =>
      expect(actions.updateAdminSystemParamAction).toHaveBeenCalledWith("sp_ka", {
        value: "true",
        status: "ACTIVE",
      })
    );

    const deleteBtns = screen.getAllByTitle(/Tham số lõi hệ thống — không thể xóa/i);
    expect(deleteBtns.length).toBe(3);
    for (const btn of deleteBtns) {
      expect((btn as HTMLButtonElement).disabled).toBe(true);
    }

    const customDeleteBtn = screen.getByTitle("Xóa tham số");
    expect((customDeleteBtn as HTMLButtonElement).disabled).toBe(false);

    // Edit modal locks code, group, status for core keys
    const editBtns = screen.getAllByTitle("Chỉnh sửa tham số");
    fireEvent.click(editBtns[2]!); // sp_tier
    expect((screen.getByLabelText(/Mã tham số/i) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText(/^Trạng thái$/i) as HTMLSelectElement).disabled).toBe(true);
  });

  it("syncs reload via refreshSignal prop without duplicate Refresh button", async () => {
    const { rerender } = render(<TabSystemParams refreshSignal={0} />);
    await waitFor(() => expect(actions.getAdminSystemParamsAction).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("button", { name: /Làm mới/i })).toBeNull();

    rerender(<TabSystemParams refreshSignal={1} />);
    await waitFor(() => expect(actions.getAdminSystemParamsAction).toHaveBeenCalledTimes(2));
  });
});

describe("Phase 2A — TabProxies", () => {
  beforeEach(() => {
    Object.values(actions).forEach((fn) => fn.mockReset());
    actions.getAdminProxiesAction.mockResolvedValue({
      success: true,
      data: {
        items: [],
        settings: { allow_direct_fallback: false, min_interval_ms: 8000 },
        pool: { total: 10, healthy: 10, cooling: 0, disabled: 0, expired: 0 },
      },
    });
  });

  it("renders Active 7d proxy load estimation card against 75-80 req/proxy/day threshold and syncs refreshSignal", async () => {
    const { rerender } = render(<TabProxies activeKeepAliveCount={512} refreshSignal={0} />);

    expect(await screen.findByText(/Ước lượng tải Active 7d/i)).toBeDefined();
    expect(screen.getByText(/512/)).toBeDefined();
    expect(screen.getByText(/51 lượt\/proxy\/ngày/i)).toBeDefined();
    expect(screen.getByText("An toàn")).toBeDefined();
    expect(screen.queryByRole("button", { name: /Làm mới/i })).toBeNull();

    rerender(<TabProxies activeKeepAliveCount={512} refreshSignal={1} />);
    await waitFor(() => expect(actions.getAdminProxiesAction).toHaveBeenCalledTimes(2));
  });
});

describe("Phase 2A — TabWhaleAnalytics", () => {
  beforeEach(() => {
    Object.values(actions).forEach((fn) => fn.mockReset());
    actions.getAdminPaymentsSyncStatusAction.mockResolvedValue({
      success: true,
      data: {
        status: "IDLE",
        totalAccounts: 0,
        processedAccounts: 0,
        successCount: 0,
        failedCount: 0,
      },
    });
    actions.getAdminWhaleAnalyticsAction.mockResolvedValue({
      success: true,
      data: {
        items: [],
        total: 0,
        page: 1,
        limit: 20,
        total_pages: 1,
        countries: ["VN"],
        servers: ["10306"],
        summary: {
          total_accounts: 1076,
          paying_accounts_count: 460,
          paying_ratio_percent: 42.8,
          total_revenue_vnd_est: 500_000_000,
          funtap_revenue_vnd: 400_000_000,
          store_revenue_pts: 400_000,
          store_revenue_vnd_est: 100_000_000,
          store_point_to_vnd_rate: 250,
          tier_thresholds: {
            mega_whale_vnd: 50_000_000,
            whale_vnd: 20_000_000,
            dolphin_vnd: 5_000_000,
            payer_min_vnd: 10_000,
          },
          tier_counts: {
            MEGA_WHALE: 5,
            WHALE: 15,
            DOLPHIN: 40,
            PAYER: 400,
            F2P: 616,
          },
          active_spenders_count: 80,
          dormant_whales_count: 4,
          countries_breakdown: [],
          top_servers_breakdown: [],
          sync_job: {
            status: "IDLE",
            isRunning: false,
            totalAccounts: 0,
            processedAccounts: 0,
            succeededAccounts: 0,
            failedAccounts: 0,
            currentAccountNickname: null,
            startedAt: null,
            finishedAt: null,
            lastError: null,
          },
        },
      },
    });
  });

  it("displays dynamic tier_thresholds from API, Keep-Alive/PaymentSync scope notice, and syncs refreshSignal", async () => {
    const { rerender } = render(
      <TabWhaleAnalytics onOpenAccountPayments={vi.fn()} refreshSignal={0} />
    );

    expect(await screen.findByText(/Mega Whale \(≥50tr\)/i)).toBeDefined();
    expect(screen.getAllByText(/Whale \(≥20tr\)/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/Dolphin \(≥5tr\)/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Dolphin\+/i)).toBeDefined();
    expect(screen.getByText(/Active Payer 30d/i)).toBeDefined();
    expect(screen.getByText(/PaymentSync/i)).toBeDefined();
    expect(screen.queryByRole("button", { name: /Làm mới/i })).toBeNull();

    rerender(
      <TabWhaleAnalytics onOpenAccountPayments={vi.fn()} refreshSignal={1} />
    );
    await waitFor(() =>
      expect(actions.getAdminWhaleAnalyticsAction).toHaveBeenCalledTimes(2)
    );
  });
});

describe("Phase 2A — TabAnnouncements", () => {
  beforeEach(() => {
    Object.values(actions).forEach((fn) => fn.mockReset());
    actions.getAdminAnnouncementsAction.mockResolvedValue({
      success: true,
      data: { items: [], summary: { total: 0, active: 0 } },
    });
  });

  it("syncs reload via refreshSignal prop without duplicate Refresh button", async () => {
    const { rerender } = render(<TabAnnouncements refreshSignal={0} />);
    await waitFor(() =>
      expect(actions.getAdminAnnouncementsAction).toHaveBeenCalledTimes(1)
    );
    expect(screen.queryByRole("button", { name: /Làm mới/i })).toBeNull();

    rerender(<TabAnnouncements refreshSignal={1} />);
    await waitFor(() =>
      expect(actions.getAdminAnnouncementsAction).toHaveBeenCalledTimes(2)
    );
  });
});
