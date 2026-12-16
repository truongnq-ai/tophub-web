import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import fs from "node:fs";
import path from "node:path";

const touchPlayerKeepAliveActionMock = vi.fn();
const getActiveUidCookieActionMock = vi.fn();
const setActiveUidCookieActionMock = vi.fn();
const getPlayerStatusActionMock = vi.fn();
const getAdminAccountsActionMock = vi.fn();

vi.mock("@/actions/players", () => ({
  previewPlayerAction: vi.fn(),
  enrollPlayerAction: vi.fn(),
  getPlayerStatusAction: (...args: unknown[]) => getPlayerStatusActionMock(...args),
  triggerRunNowAction: vi.fn(),
  updatePlayerSettingsAction: vi.fn(),
  getActiveUidCookieAction: (...args: unknown[]) => getActiveUidCookieActionMock(...args),
  setActiveUidCookieAction: (...args: unknown[]) => setActiveUidCookieActionMock(...args),
  touchPlayerKeepAliveAction: (...args: unknown[]) => touchPlayerKeepAliveActionMock(...args),
}));

vi.mock("@/actions/admin", () => ({
  getAdminAccountsAction: (...args: unknown[]) => getAdminAccountsActionMock(...args),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

vi.mock("@/i18n/routing", () => ({
  Link: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("next-intl", () => ({
  useTranslations: (ns?: string) => (key: string, values?: Record<string, unknown>) => {
    const full = ns ? `${ns}.${key}` : key;
    if (values && typeof values.days === "number" && typeof values.hours === "number") {
      return `${full}(${values.days}d ${values.hours}h)`;
    }
    if (values && typeof values.count === "number") {
      return `${full}(${values.count})`;
    }
    return full;
  },
  useFormatter: () => ({
    dateTime: () => "16/12/2026",
  }),
}));

const FORBIDDEN_MICRO_TEXT_REGEX = /text-\[(?:8|9|10|11)px\]/;

describe("Phase 2 Web Keep-Alive & Admin CRM", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    vi.doUnmock("@/hooks/use-uid-session");
    localStorage.clear();
    sessionStorage.clear();
    getActiveUidCookieActionMock.mockResolvedValue(null);
    touchPlayerKeepAliveActionMock.mockResolvedValue({
      success: true,
      data: {
        uid: "2446869146316",
        activity_status: "ACTIVE",
        active_plan: "FREE",
        last_web_active_at: "2026-12-16T02:00:00.000Z",
        keepalive_expires_at: "2026-12-23T02:00:00.000Z",
        dormant_at: null,
        bot_keepalive_days: 7,
        bot_keepalive_enforced: false,
        recharged: true,
        throttled: false,
        woken_up: false,
        lazy_redeem_queued: 0,
        checkin_queued: false,
      },
    });
    getAdminAccountsActionMock.mockResolvedValue({
      success: true,
      data: [],
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders BotKeepAliveBanner guest mode with GameBroadcastBellIcon ABOVE the UID input box and passes micro-text ban", async () => {
    const bannerPath = path.resolve(__dirname, "../src/components/home/bot-keepalive-banner.tsx");
    expect(fs.existsSync(bannerPath)).toBe(true);
    const bannerSource = fs.readFileSync(bannerPath, "utf-8");
    expect(FORBIDDEN_MICRO_TEXT_REGEX.test(bannerSource)).toBe(false);

    vi.doMock("@/hooks/use-uid-session", () => ({
      useUidSession: () => ({
        activeAccount: null,
        savedAccounts: [],
        selectAccount: vi.fn(),
        saveAccount: vi.fn(),
        removeSavedAccount: vi.fn(),
        keepAliveStatus: null,
      }),
    }));
    const { UidEnrollForm } = await import("../src/components/home/uid-enroll-form");

    render(<UidEnrollForm initialActiveCodes={[]} />);
    const bell = screen.getByTestId("announcement-megaphone-icon");
    const uidInput = screen.getByPlaceholderText("Home.form.uidPlaceholder");
    expect(bell).toBeDefined();
    expect(
      Boolean(bell.compareDocumentPosition(uidInput) & Node.DOCUMENT_POSITION_FOLLOWING)
    ).toBe(true);
  });

  it("renders Pin Bot countdown, wokenUp alert with bell icon, and UidControlDashboard statusData fallback when keepAliveStatus is null", async () => {
    const { BotKeepAliveBanner } = await import("../src/components/home/bot-keepalive-banner");
    const fixedNow = new Date("2026-12-16T02:00:00.000Z").getTime();

    const { rerender, unmount } = render(
      <BotKeepAliveBanner
        variant="dashboard"
        nowMsOverride={fixedNow}
        activePlan="FREE"
        activityStatus="ACTIVE"
        keepAliveExpiresAt="2026-12-21T08:00:00.000Z"
        keepAliveDays={7}
      />
    );
    expect(screen.getByText(/daysHoursLeft\(5d 6h\)/)).toBeDefined();

    rerender(
      <BotKeepAliveBanner
        variant="dashboard"
        nowMsOverride={fixedNow}
        activePlan="FREE"
        activityStatus="ACTIVE"
        keepAliveExpiresAt="2026-12-23T02:00:00.000Z"
        keepAliveDays={7}
        wokenUp
        lazyRedeemQueued={2}
        checkinQueued
      />
    );
    expect(screen.getByTestId("announcement-megaphone-icon")).toBeDefined();
    expect(screen.getByText(/wokenUpTitle/)).toBeDefined();
    expect(screen.getByText(/wokenUpWithCheckin\(2\)/)).toBeDefined();
    unmount();

    // UidControlDashboard fallback to statusData.keepalive_expires_at when session keepAliveStatus is null
    vi.doMock("@/hooks/use-uid-session", () => ({
      useUidSession: () => ({
        logout: vi.fn(),
        saveAccount: vi.fn(),
        keepAliveStatus: null,
      }),
    }));
    getPlayerStatusActionMock.mockResolvedValue({
      success: true,
      data: {
        uid: "2446869146316",
        nickname: "Max",
        server_id: "S1",
        active_plan: "FREE",
        ends_at: null,
        auto_redeem: true,
        auto_checkin: true,
        token_status: "READY",
        activity_status: "ACTIVE",
        last_web_active_at: new Date().toISOString(),
        keepalive_expires_at: new Date(Date.now() + 3 * 86_400_000 + 4 * 3_600_000).toISOString(),
        bot_keepalive_days: 7,
        bot_keepalive_enforced: false,
        recent_redemptions: [],
      },
    });
    const { UidControlDashboard } = await import("../src/components/home/uid-control-dashboard");
    render(
      <UidControlDashboard
        account={{
          uid: "2446869146316",
          nickname: "Max",
          server_id: "S1",
          added_at: 1,
          active_plan: "FREE",
        }}
      />
    );
    await waitFor(() => {
      expect(screen.getByTestId("bot-keepalive-dashboard-banner")).toBeDefined();
      expect(screen.getByText(/daysHoursLeft\(3d 3h\)|daysHoursLeft\(3d 4h\)/)).toBeDefined();
    });
  });

  it("UidSessionProvider runs silent keep-alive once and debounces 1h via localStorage", async () => {
    const uid = "2446869146316";
    localStorage.setItem(
      "tophub_saved_accounts",
      JSON.stringify([{ uid, nickname: "Hero", server_id: "S1", added_at: 1 }])
    );
    getActiveUidCookieActionMock.mockResolvedValue(uid);

    const { UidSessionProvider, useUidSession } = await import("../src/hooks/use-uid-session");
    function Probe() {
      const ctx = useUidSession();
      return (
        <div>
          <span>{ctx.activeAccount?.uid ?? "none"}</span>
          <span>{ctx.keepAliveStatus?.recharged ? "recharged" : "idle"}</span>
        </div>
      );
    }

    const firstMount = render(
      <UidSessionProvider>
        <Probe />
      </UidSessionProvider>
    );
    await waitFor(() => {
      expect(touchPlayerKeepAliveActionMock).toHaveBeenCalledTimes(1);
      expect(touchPlayerKeepAliveActionMock).toHaveBeenCalledWith(uid);
      expect(screen.getByText("recharged")).toBeDefined();
    });
    firstMount.unmount();

    // Re-mounting within 1h must debounce without calling server action again
    render(
      <UidSessionProvider>
        <Probe />
      </UidSessionProvider>
    );
    await waitFor(() => {
      expect(getActiveUidCookieActionMock).toHaveBeenCalledTimes(2);
    });
    expect(touchPlayerKeepAliveActionMock).toHaveBeenCalledTimes(1);
  });

  it("TabAccounts renders Web Keep-Alive column, colSpan=10 empty state, and filters DORMANT accounts", async () => {
    const { TabAccounts } = await import("../src/components/dashboard/admin/tab-accounts");
    const accounts = [
      {
        id: "a1",
        uid: "111",
        nickname: "DormantFree",
        server_id: "1001",
        active_plan: "FREE",
        ends_at: null,
        auto_redeem: true,
        auto_checkin: true,
        token_status: "READY",
        activity_status: "DORMANT" as const,
        last_web_active_at: "2026-12-01T00:00:00.000Z",
        keepalive_expires_at: "2026-12-08T00:00:00.000Z",
        dormant_at: "2026-12-08T00:00:00.000Z",
        created_at: "2026-11-01T00:00:00.000Z",
      },
      {
        id: "a2",
        uid: "222",
        nickname: "LegacyMockNoKeepAlive",
        server_id: "1002",
        active_plan: "FREE",
        ends_at: null,
        auto_redeem: true,
        auto_checkin: true,
        token_status: "READY",
        created_at: "2026-11-02T00:00:00.000Z",
      },
    ];

    render(
      <TabAccounts
        accounts={accounts}
        onToggle={vi.fn()}
        updatingId={null}
      />
    );

    expect(screen.getByText("Hoạt Động Web")).toBeDefined();
    expect(screen.getByText("DormantFree")).toBeDefined();
    expect(screen.getByText("LegacyMockNoKeepAlive")).toBeDefined();

    const activitySelect = screen.getByLabelText("Lọc theo hoạt động web");
    fireEvent.change(activitySelect, { target: { value: "DORMANT" } });

    await waitFor(() => {
      expect(getAdminAccountsActionMock).toHaveBeenCalledWith(
        expect.objectContaining({ activity_status: "DORMANT" })
      );
    });
    expect(screen.getByText("DormantFree")).toBeDefined();
    expect(screen.queryByText("LegacyMockNoKeepAlive")).toBeNull();

    // Verify colSpan=10 when search matches nothing
    const searchInput = screen.getByPlaceholderText("Tìm UID, tên, máy chủ...");
    fireEvent.change(searchInput, { target: { value: "ZZZ_NOT_FOUND" } });
    const emptyCell = screen.getByText("Không tìm thấy tài khoản game nào").closest("td");
    expect(emptyCell?.getAttribute("colspan")).toBe("10");
  });

  it("renders Member Privilege 24/7 badge without exposing VND/tier on BotKeepAliveBanner and shows Hội viên 24/7 in TabAccounts", async () => {
    const { BotKeepAliveBanner } = await import("../src/components/home/bot-keepalive-banner");
    const { unmount } = render(
      <BotKeepAliveBanner
        variant="dashboard"
        activePlan="FREE"
        activityStatus="ACTIVE"
        keepAliveExempt
        keepAliveExemptReason="VIP_TIER"
        keepAliveExpiresAt="2026-12-23T02:00:00.000Z"
        keepAliveDays={7}
      />
    );
    const memberBanner = screen.getByTestId("bot-keepalive-member-exempt-banner");
    expect(memberBanner).toBeDefined();
    expect(screen.getByText(/memberExemptBadge/)).toBeDefined();
    expect(screen.getByText(/memberExemptDesc/)).toBeDefined();
    expect(screen.queryByText(/DOLPHIN|WHALE|VNĐ|5\.000\.000/i)).toBeNull();
    unmount();

    const { TabAccounts } = await import("../src/components/dashboard/admin/tab-accounts");
    render(
      <TabAccounts
        accounts={[
          {
            id: "a-vip",
            uid: "2500000000001",
            nickname: "SilentDolphin",
            server_id: "1001",
            active_plan: "FREE",
            ends_at: null,
            auto_redeem: true,
            auto_checkin: true,
            token_status: "READY",
            activity_status: "ACTIVE",
            keepalive_exempt: true,
            keepalive_exempt_reason: "VIP_TIER",
            last_web_active_at: "2026-11-20T00:00:00.000Z",
            created_at: "2026-10-01T00:00:00.000Z",
          },
        ]}
        onToggle={vi.fn()}
        updatingId={null}
      />
    );
    expect(screen.getByText("Hội viên 24/7")).toBeDefined();
  });
});
