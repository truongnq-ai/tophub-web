import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { CheckinHistoryCard } from "../src/components/shared/checkin-history-card";
import { StatusCard } from "../src/components/check/status-card";
import type { PlayerCheckinHistory, AdminAccountCheckinDay } from "../src/types/api";

vi.mock("@/i18n/routing", () => ({
  Link: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("next-intl", () => ({
  useTranslations: (ns?: string) => (key: string, values?: Record<string, unknown>) =>
    values ? `${ns ? `${ns}.` : ""}${key}:${JSON.stringify(values)}` : `${ns ? `${ns}.` : ""}${key}`,
  useFormatter: () => ({
    dateTime: () => "21:57",
  }),
}));

const FORBIDDEN_MICRO_TEXT_REGEX = /text-\[(?:8|9|10|11)px\]/;

function makeWeek(startDay: number, opts?: { todayIdx?: number }): AdminAccountCheckinDay[] {
  const labels = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ Nhật"];
  return labels.map((label, idx) => {
    const dayNum = startDay + idx;
    const gameDay = `2026-12-${String(dayNum).padStart(2, "0")}`;
    const isToday = opts?.todayIdx === idx;
    const isFuture = opts?.todayIdx !== undefined && idx > opts.todayIdx;
    return {
      game_day: gameDay,
      day_of_week: idx + 1,
      label,
      status: isFuture ? "UPCOMING" : idx < 3 ? "SUCCESS" : "UNCHECKED",
      reason_code: isFuture ? "UPCOMING" : idx < 3 ? "BOT_SUCCESS" : "MISSED_NO_LOG",
      api_message: null,
      is_today: isToday,
      is_future: isFuture,
      checked_at: !isFuture && idx < 3 ? `2026-12-${String(dayNum).padStart(2, "0")}T14:57:00.000Z` : null,
    };
  });
}

function makeHistory(todayIdx: number): PlayerCheckinHistory {
  return {
    account: { id: "acc-1", uid: "2446168238796", nickname: "Hera", server_id: "S10956" },
    stats: { total_days: 14, checked_days: 6, streak: 2 },
    weeks: {
      current_week: makeWeek(14, { todayIdx }),
      previous_week: makeWeek(7),
    },
  };
}

describe("CheckinHistoryCard", () => {
  it("enforces zero sub-12px classes and >=44px touch targets", () => {
    const src = fs.readFileSync(
      path.resolve(__dirname, "../src/components/shared/checkin-history-card.tsx"),
      "utf-8"
    );
    expect(FORBIDDEN_MICRO_TEXT_REGEX.test(src)).toBe(false);

    render(<CheckinHistoryCard history={makeHistory(6)} />);
    const buttons = screen.getAllByRole("button");
    for (const btn of buttons) {
      expect(btn.className).toContain("min-h-[44px]");
    }
  });

  it("auto-expands previous week on Monday/Tuesday and collapses it Wed-Sun until toggled", () => {
    const mondayMount = render(<CheckinHistoryCard history={makeHistory(0)} />);
    expect(screen.getByText(/previousWeekTitle/i)).toBeDefined();
    mondayMount.unmount();

    render(<CheckinHistoryCard history={makeHistory(6)} />);
    expect(screen.queryByText(/previousWeekTitle/i)).toBeNull();

    const toggleBtn = screen.getByRole("button", { name: /showPreviousWeek/i });
    fireEvent.click(toggleBtn);
    expect(screen.getByText(/previousWeekTitle/i)).toBeDefined();
  });

  it("shows day inspection details when clicking a missed day cell", () => {
    render(<CheckinHistoryCard history={makeHistory(6)} />);
    const missedBtn = screen.getByRole("button", { name: /2026-12-17/i });
    fireEvent.click(missedBtn);
    expect(screen.getByText(/2026-12-17/)).toBeDefined();
    expect(screen.getByText(/reasonMissedNoLog/i)).toBeDefined();
  });

  it("renders inside StatusCard on /check when checkin_history is provided", () => {
    render(
      <StatusCard
        locale="vi"
        data={{
          uid: "2446168238796",
          nickname: "Hera",
          server_id: "S10956",
          active_plan: "FREE",
          ends_at: null,
          auto_redeem: true,
          auto_checkin: true,
          token_status: "READY",
          recent_redemptions: [],
          checkin_history: makeHistory(6),
        }}
      />
    );
    expect(screen.getByTestId("player-checkin-history-card")).toBeDefined();
  });
});
