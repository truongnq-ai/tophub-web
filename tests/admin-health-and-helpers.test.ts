import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import React from "react";
import { Switch } from "../src/components/ui/switch";
import { formatRelativeTimeVi, formatRemainingDaysVi } from "../src/lib/relative-time";

describe("Admin UI Primitives & Helpers", () => {
  it("Switch sets data-state='checked' when checked=true and data-state='unchecked' when false", () => {
    const { rerender } = render(
      React.createElement(Switch, { checked: true, "aria-label": "auto" })
    );
    const btn = screen.getByRole("switch", { name: "auto" });
    expect(btn.getAttribute("data-state")).toBe("checked");

    rerender(
      React.createElement(Switch, { checked: false, "aria-label": "auto" })
    );
    expect(btn.getAttribute("data-state")).toBe("unchecked");
  });

  it("formatRelativeTimeVi and formatRemainingDaysVi format valid dates and guard invalid/null inputs", () => {
    const now = new Date("2026-12-16T12:00:00.000Z");
    expect(formatRelativeTimeVi("2026-12-16T10:00:00.000Z", now)).toBe("2 giờ trước");
    expect(formatRelativeTimeVi("2026-12-14T12:00:00.000Z", now)).toBe("2 ngày trước");
    expect(formatRelativeTimeVi(null, now)).toBe("Chưa ghi nhận");
    expect(formatRelativeTimeVi("invalid-date", now)).toBe("Chưa ghi nhận");

    expect(formatRemainingDaysVi("2026-12-22T12:00:00.000Z", now)).toBe("Còn 6 ngày");
    expect(formatRemainingDaysVi("2026-12-15T12:00:00.000Z", now)).toBe("Đã quá hạn");
    expect(formatRemainingDaysVi(null, now)).toBeNull();
  });
});
