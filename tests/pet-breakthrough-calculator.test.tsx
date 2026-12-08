import React from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import viMessages from "../messages/vi.json";
import enMessages from "../messages/en.json";
import { getCalculatorToolBySlug } from "../src/content/calculators/registry";
import { PetBreakthroughCalculator } from "../src/components/calculators/pet-breakthrough-calculator";
import {
  findMicroTextElements,
  findMonoElementsWithVietnamese,
  getMaxBorderedContainerDepth,
  VI_DIACRITIC_REGEX,
} from "./utils/md3-audit";

function renderWithIntl(ui: React.ReactElement, locale: "vi" | "en" = "vi") {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "vi" ? viMessages : enMessages}
    >
      {ui}
    </NextIntlClientProvider>
  );
}

describe("7.2 Đột Phá Thú Cưng — PetBreakthroughCalculator (MD3 Overhaul)", () => {
  const toolContext = getCalculatorToolBySlug("pets-behemoths", "breakthrough");

  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders default epic pet (840007) from Tím 0★ to Cam 5★ with clean totals and zero 'Break' jargon", () => {
    expect(toolContext).not.toBeNull();
    if (!toolContext) return;

    const { container } = renderWithIntl(
      <PetBreakthroughCalculator
        zone={toolContext.zone}
        category={toolContext.category}
        tool={toolContext.tool}
        locale="vi"
      />,
      "vi"
    );

    expect(screen.getAllByText("7.2").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Mèo Ánh Lửa").length).toBeGreaterThan(0);

    // Default 5 -> 16: 18 same, 71 any, 0 essence (essence unlocks at Đỏ 0★+)
    expect(screen.getByTestId("pet-required-same").textContent).toContain("18");
    expect(screen.getByTestId("pet-required-any").textContent).toContain("71");
    expect(screen.getByTestId("pet-required-essence").textContent).toContain("0");

    // Zero internal "Break" jargon anywhere
    expect(container.textContent).not.toMatch(/\bbreak\b/i);
  });

  it("supports 2-step sequential pet picker across Rare (830001) and Fodder-only (840017) profiles", () => {
    if (!toolContext) return;

    renderWithIntl(
      <PetBreakthroughCalculator
        zone={toolContext.zone}
        category={toolContext.category}
        tool={toolContext.tool}
        locale="vi"
      />,
      "vi"
    );

    // 1. Open 2-step picker -> choose Liên Minh -> Quái Dẻo (830001)
    fireEvent.click(screen.getByTestId("pet-picker-trigger"));
    fireEvent.click(screen.getByRole("button", { name: /Liên Minh/i }));
    fireEvent.click(screen.getByRole("button", { name: /Quái Dẻo/i }));

    // Jump target to F4 • Đỏ 0★ (break 17) while start is clamped at 0
    fireEvent.click(screen.getByRole("button", { name: /F4 • Đỏ 0★/i }));

    expect(screen.getByTestId("pet-required-same").textContent).toContain("46");
    expect(screen.getByTestId("pet-required-any").textContent).toContain("96");
    expect(screen.getByTestId("pet-required-essence").textContent).toContain("15.5K");

    // 2. Switch to Đặc Biệt -> Dart (840017, epic_fodder_only)
    fireEvent.click(screen.getByTestId("pet-picker-trigger"));
    fireEvent.click(screen.getByRole("button", { name: /Đặc Biệt/i }));
    fireEvent.click(screen.getByRole("button", { name: /Dart/i }));

    fireEvent.click(screen.getByRole("button", { name: /F4 • Đỉnh Cao/i }));

    expect(screen.getByTestId("pet-fodder-only-badge")).toBeDefined();
    expect(screen.getByTestId("pet-required-same").textContent).toContain("0");
    expect(screen.getByTestId("pet-required-any").textContent).toContain("268");
    expect(screen.getByTestId("pet-required-essence").textContent).toContain("31K");
  });

  it("supports K/M compact bag inputs and subtracts owned resources cleanly", () => {
    if (!toolContext) return;

    renderWithIntl(
      <PetBreakthroughCalculator
        zone={toolContext.zone}
        category={toolContext.category}
        tool={toolContext.tool}
        locale="vi"
      />,
      "vi"
    );

    const sameInput = screen.getByTestId("pet-owned-same-input");
    fireEvent.change(sameInput, { target: { value: "10" } });
    expect(screen.getByTestId("pet-status-same").textContent).toContain("8");

    // Jump to F4 • Đỉnh Cao (31K essence needed) and test K/M bag subtraction
    fireEvent.click(screen.getByRole("button", { name: /F4 • Đỉnh Cao/i }));
    const essenceInput = screen.getByTestId("pet-owned-essence-input");
    fireEvent.change(essenceInput, { target: { value: "10k" } });
    expect(screen.getByTestId("pet-status-essence").textContent).toContain("21K");
    fireEvent.change(essenceInput, { target: { value: "31k" } });
    expect(screen.getByTestId("pet-status-essence").textContent).toMatch(/Đủ/i);
  });

  it("opens Info Popover (i) with skill milestones and milestone breakdown table without 'Break' text", () => {
    if (!toolContext) return;

    renderWithIntl(
      <PetBreakthroughCalculator
        zone={toolContext.zone}
        category={toolContext.category}
        tool={toolContext.tool}
        locale="vi"
      />,
      "vi"
    );

    fireEvent.click(screen.getByTestId("pet-open-skill-guide-btn"));

    const skillMilestones = screen.getByTestId("pet-info-skill-milestones");
    const breakdownTable = screen.getByTestId("pet-info-breakdown-table");

    expect(skillMilestones).toBeDefined();
    expect(breakdownTable).toBeDefined();
    expect(within(breakdownTable).queryByText(/\bbreak\b/i)).toBeNull();
    expect(document.body.textContent).not.toMatch(/\bbreak\b/i);
  });

  it("passes Google MD3 layout depth, 12px typography floor, and zero Vietnamese in font-mono", () => {
    if (!toolContext) return;

    const { container } = renderWithIntl(
      <PetBreakthroughCalculator
        zone={toolContext.zone}
        category={toolContext.category}
        tool={toolContext.tool}
        locale="vi"
      />,
      "vi"
    );

    expect(getMaxBorderedContainerDepth(container)).toBeLessThanOrEqual(1);
    expect(findMicroTextElements(container)).toEqual([]);
    expect(findMonoElementsWithVietnamese(container)).toEqual([]);
  });

  it("maintains 100% English purity (zero Vietnamese diacritics) across main screen, picker, and info popup", () => {
    if (!toolContext) return;

    const { container } = renderWithIntl(
      <PetBreakthroughCalculator
        zone={toolContext.zone}
        category={toolContext.category}
        tool={toolContext.tool}
        locale="en"
      />,
      "en"
    );

    // 1. Main view
    expect(container.textContent).not.toMatch(VI_DIACRITIC_REGEX);

    // 2. Inside 2-Step Pet Picker overlay
    fireEvent.click(screen.getByTestId("pet-picker-trigger"));
    expect(document.body.textContent).not.toMatch(VI_DIACRITIC_REGEX);
    fireEvent.keyDown(document, { key: "Escape" });

    // 3. Inside (i) Info Popover (skill milestones + breakdown table)
    fireEvent.click(screen.getByTestId("pet-open-skill-guide-btn"));
    expect(screen.getByTestId("pet-info-skill-milestones")).toBeDefined();
    expect(document.body.textContent).not.toMatch(VI_DIACRITIC_REGEX);
  });
});
