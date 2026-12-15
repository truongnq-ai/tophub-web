import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import fs from "node:fs";
import path from "node:path";

const previewPlayerActionMock = vi.fn();
const enrollPlayerActionMock = vi.fn();
const releaseSlotActionMock = vi.fn();
const getPlayerStatusActionMock = vi.fn();
const updatePlayerSettingsActionMock = vi.fn();
const saveAccountMock = vi.fn().mockResolvedValue(undefined);
const markSlotReleasedMock = vi.fn().mockResolvedValue(undefined);

let mockSavedAccounts: Array<{
  uid: string;
  nickname: string;
  server_id: string;
  added_at: number;
  active_plan?: "FREE" | "PRO";
  slot_active?: boolean;
}> = [];

vi.mock("@/hooks/use-uid-session", () => ({
  useUidSession: () => ({
    savedAccounts: mockSavedAccounts,
    selectAccount: vi.fn(),
    saveAccount: saveAccountMock,
    removeSavedAccount: vi.fn(),
    markSlotReleased: markSlotReleasedMock,
    logout: vi.fn(),
  }),
}));

vi.mock("@/actions/players", () => ({
  previewPlayerAction: (...args: unknown[]) => previewPlayerActionMock(...args),
  enrollPlayerAction: (...args: unknown[]) => enrollPlayerActionMock(...args),
  releaseSlotAction: (...args: unknown[]) => releaseSlotActionMock(...args),
  getPlayerStatusAction: (...args: unknown[]) => getPlayerStatusActionMock(...args),
  triggerRunNowAction: vi.fn(),
  updatePlayerSettingsAction: (...args: unknown[]) => updatePlayerSettingsActionMock(...args),
}));

vi.mock("@/i18n/routing", () => ({
  Link: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("next-intl", () => ({
  useTranslations: (ns?: string) => (key: string, values?: Record<string, unknown>) => {
    const full = ns ? `${ns}.${key}` : key;
    return values ? `${full}:${JSON.stringify(values)}` : full;
  },
  useFormatter: () => ({ dateTime: () => "16/12/2026" }),
}));

const FORBIDDEN_MICRO_TEXT_REGEX = /text-\[(?:8|9|10|11)px\]/;

describe("Phase 3 UI Transparency & Slot Release [AC-P3-05]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSavedAccounts = [];
  });

  it("contains zero sub-12px micro-text classes in UidEnrollForm & UidControlDashboard", () => {
    const enrollSrc = fs.readFileSync(
      path.resolve(__dirname, "../src/components/home/uid-enroll-form.tsx"),
      "utf-8",
    );
    const dashSrc = fs.readFileSync(
      path.resolve(__dirname, "../src/components/home/uid-control-dashboard.tsx"),
      "utf-8",
    );
    expect(FORBIDDEN_MICRO_TEXT_REGEX.test(enrollSrc)).toBe(false);
    expect(FORBIDDEN_MICRO_TEXT_REGEX.test(dashSrc)).toBe(false);
  });

  it("renders slot counter banner, shows amber limit notice on 3rd new UID, and confirms 7d cooldown before releasing slot", async () => {
    mockSavedAccounts = [
      { uid: "1000000000001", nickname: "MainAcc", server_id: "S1", added_at: 1, active_plan: "FREE" },
      { uid: "1000000000002", nickname: "AltAcc", server_id: "S2", added_at: 2, active_plan: "FREE" },
    ];
    previewPlayerActionMock.mockResolvedValue({
      success: true,
      data: {
        uid: "1000000000003",
        nickname: "Clone3",
        server_id: "S3",
        is_enrolled: false,
        slot_quota: {
          enforced: true,
          slots_used: 2,
          max_slots: 2,
          grandfathered_count: 2,
          is_limit_reached: true,
          ip_enrolls_7d: 2,
          max_ip_enrolls_7d: 4,
          cooldown_active: false,
          cooldown_ends_at: null,
          swap_cooldown_days: 7,
        },
      },
    });
    releaseSlotActionMock.mockResolvedValue({
      success: true,
      data: {
        uid: "1000000000002",
        slot_active: false,
        auto_redeem: false,
        auto_checkin: false,
        slot_released_at: "2026-12-16T01:00:00.000Z",
        cooldown_ends_at: "2026-12-23T01:00:00.000Z",
        swap_cooldown_days: 7,
      },
    });

    const { UidEnrollForm } = await import("../src/components/home/uid-enroll-form");
    render(<UidEnrollForm initialActiveCodes={[]} />);

    expect(screen.getByText(/Home\.antiClone\.slotCounterFull/i)).toBeDefined();

    fireEvent.change(screen.getByPlaceholderText("Home.form.uidPlaceholder"), {
      target: { value: "1000000000003" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Home\.form\.checkBtn/i }));

    await waitFor(() => {
      expect(screen.getByText(/Home\.antiClone\.limitReachedTitle/i)).toBeDefined();
    });

    const releaseBtns = screen.getAllByRole("button", { name: /Home\.antiClone\.releaseBtn/i });
    expect(releaseBtns[0]!.className).toContain("min-h-[44px]");
    fireEvent.click(releaseBtns[1]!);

    await waitFor(() => {
      expect(screen.getByText(/Home\.antiClone\.releaseConfirmTitle/i)).toBeDefined();
    });
    fireEvent.click(screen.getByRole("button", { name: /Home\.antiClone\.releaseConfirmBtn/i }));

    await waitFor(() => {
      expect(releaseSlotActionMock).toHaveBeenCalledWith("1000000000002", [
        "1000000000001",
        "1000000000002",
      ]);
      expect(markSlotReleasedMock).toHaveBeenCalledWith("1000000000002");
    });
  });

  it("renders Release Slot action with 7d cooldown AlertDialog in UidControlDashboard and rolls back switch on 403", async () => {
    mockSavedAccounts = [
      { uid: "1000000000002", nickname: "AltAcc", server_id: "S2", added_at: 1, active_plan: "FREE", slot_active: true },
    ];
    getPlayerStatusActionMock.mockResolvedValue({
      success: true,
      data: {
        uid: "1000000000002",
        nickname: "AltAcc",
        server_id: "S2",
        active_plan: "FREE",
        ends_at: null,
        auto_redeem: true,
        auto_checkin: true,
        token_status: "READY",
        slot_active: true,
        recent_redemptions: [],
      },
    });
    releaseSlotActionMock.mockResolvedValue({
      success: true,
      data: {
        uid: "1000000000002",
        slot_active: false,
        auto_redeem: false,
        auto_checkin: false,
        slot_released_at: "2026-12-16T01:00:00.000Z",
        cooldown_ends_at: "2026-12-23T01:00:00.000Z",
        swap_cooldown_days: 7,
      },
    });

    const { UidControlDashboard } = await import("../src/components/home/uid-control-dashboard");
    render(
      <UidControlDashboard
        account={{ uid: "1000000000002", nickname: "AltAcc", server_id: "S2", added_at: 1, active_plan: "FREE", slot_active: true }}
      />,
    );

    const trigger = await screen.findByRole("button", { name: /Home\.dashboard\.antiClone\.releaseBtn|Home\.antiClone\.releaseBtn/i });
    expect(trigger.className).toContain("min-h-[44px]");
    fireEvent.click(trigger);

    await waitFor(() => {
      expect(screen.getByText(/antiClone\.releaseConfirmTitle/i)).toBeDefined();
    });
    fireEvent.click(screen.getByRole("button", { name: /antiClone\.releaseConfirmBtn/i }));

    await waitFor(() => {
      expect(releaseSlotActionMock).toHaveBeenCalledWith("1000000000002", ["1000000000002"]);
      expect(screen.getByText(/antiClone\.releasedBannerTitle/i)).toBeDefined();
    });
  });

  it("rolls back Auto-Redeem switch and shows error feedback if PATCH /settings returns 403 FREE_UID_LIMIT_REACHED", async () => {
    mockSavedAccounts = [
      { uid: "1000000000002", nickname: "AltAcc", server_id: "S2", added_at: 1, active_plan: "FREE", slot_active: false },
    ];
    getPlayerStatusActionMock.mockResolvedValue({
      success: true,
      data: {
        uid: "1000000000002",
        nickname: "AltAcc",
        server_id: "S2",
        active_plan: "FREE",
        ends_at: null,
        auto_redeem: false,
        auto_checkin: false,
        token_status: "READY",
        slot_active: false,
        recent_redemptions: [],
      },
    });
    updatePlayerSettingsActionMock.mockResolvedValue({
      success: false,
      error: { code: "FREE_UID_LIMIT_REACHED", message: "Bạn đã đạt giới hạn 2 UID miễn phí." },
    });

    const { UidControlDashboard } = await import("../src/components/home/uid-control-dashboard");
    render(
      <UidControlDashboard
        account={{ uid: "1000000000002", nickname: "AltAcc", server_id: "S2", added_at: 1, active_plan: "FREE", slot_active: false }}
      />,
    );

    const switches = await screen.findAllByRole("switch");
    fireEvent.click(switches[0]!);

    await waitFor(() => {
      expect(updatePlayerSettingsActionMock).toHaveBeenCalledWith("1000000000002", { auto_redeem: true });
      expect(screen.getByText("Bạn đã đạt giới hạn 2 UID miễn phí.")).toBeDefined();
      expect((switches[0] as HTMLButtonElement).getAttribute("aria-checked")).toBe("false");
    });
  });
});
