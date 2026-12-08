import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CalculatorInfoPopover } from "../src/components/calculators/calculator-info-popover";
import {
  countMicroTextOccurrences,
  findMicroTextElements,
  findMonoElementsWithVietnamese,
  getMaxBorderedContainerDepth,
  readSource,
} from "./utils/md3-audit";

describe("CalculatorInfoPopover — Shared MD3 Floating Info Popup Component", () => {
  it("contains zero sub-12px micro-text classes in source file", () => {
    expect(
      countMicroTextOccurrences(
        readSource("src/components/calculators/calculator-info-popover.tsx")
      )
    ).toBe(0);
  });

  it("opens popup dialog on trigger click and closes via close button, backdrop, or Escape key", () => {
    const { container } = render(
      <CalculatorInfoPopover
        title="Thông tin & Bảng chi phí"
        subtitle="Dữ liệu giải mã từ Meta.bytes"
        locale="vi"
        triggerTestId="test-info-trigger"
        dialogTestId="test-info-dialog"
      >
        <div>Nội dung hướng dẫn chi tiết</div>
      </CalculatorInfoPopover>
    );

    expect(screen.queryByTestId("test-info-dialog")).toBeNull();

    // Open via trigger click
    fireEvent.click(screen.getByTestId("test-info-trigger"));
    expect(screen.getByTestId("test-info-dialog")).toBeDefined();
    expect(screen.getByText("Nội dung hướng dẫn chi tiết")).toBeDefined();
    expect(getMaxBorderedContainerDepth(container)).toBeLessThanOrEqual(1);
    expect(findMicroTextElements(container)).toEqual([]);
    expect(findMonoElementsWithVietnamese(container)).toEqual([]);

    // Close via Escape key
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("test-info-dialog")).toBeNull();

    // Reopen and close via backdrop click
    fireEvent.click(screen.getByTestId("test-info-trigger"));
    expect(screen.getByTestId("test-info-dialog")).toBeDefined();
    fireEvent.click(screen.getByTestId("test-info-dialog-backdrop"));
    expect(screen.queryByTestId("test-info-dialog")).toBeNull();

    // Reopen and close via close [X] button
    fireEvent.click(screen.getByTestId("test-info-trigger"));
    expect(screen.getByTestId("test-info-dialog")).toBeDefined();
    fireEvent.click(screen.getByTestId("test-info-dialog-close"));
    expect(screen.queryByTestId("test-info-dialog")).toBeNull();
  });

  it("supports optional controlled open and onOpenChange props without breaking uncontrolled mode", () => {
    const handleOpenChange = vi.fn();
    const { rerender } = render(
      <CalculatorInfoPopover
        title="Controlled Info"
        open={false}
        onOpenChange={handleOpenChange}
        triggerTestId="ctrl-trigger"
        dialogTestId="ctrl-dialog"
      >
        <div>Body</div>
      </CalculatorInfoPopover>
    );

    expect(screen.queryByTestId("ctrl-dialog")).toBeNull();
    fireEvent.click(screen.getByTestId("ctrl-trigger"));
    expect(handleOpenChange).toHaveBeenCalledWith(true);

    rerender(
      <CalculatorInfoPopover
        title="Controlled Info"
        open={true}
        onOpenChange={handleOpenChange}
        triggerTestId="ctrl-trigger"
        dialogTestId="ctrl-dialog"
      >
        <div>Body</div>
      </CalculatorInfoPopover>
    );
    expect(screen.getByTestId("ctrl-dialog")).toBeDefined();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(handleOpenChange).toHaveBeenCalledWith(false);
  });
});
