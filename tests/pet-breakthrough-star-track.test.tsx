import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PetBreakthroughStarTrack } from "../src/components/calculators/pet-breakthrough-star-track";
import {
  findMicroTextElements,
  findMonoElementsWithVietnamese,
  getMaxBorderedContainerDepth,
  VI_DIACRITIC_REGEX,
} from "./utils/md3-audit";

describe("PetBreakthroughStarTrack Component (Dual-Point Clean Track)", () => {
  it("renders dual-point range track with colored fill strictly between start and target, zero 'Break' text", () => {
    const { container } = render(
      <PetBreakthroughStarTrack
        minBreak={5}
        maxBreak={23}
        fromBreak={5}
        toBreak={16}
        profile="epic_standard"
        locale="vi"
        onChangeRange={vi.fn()}
      />
    );

    const root = screen.getByTestId("pet-breakthrough-star-track");
    expect(root.textContent).not.toMatch(/\bBreak\b/i);
    expect(screen.queryByTestId("pet-star-milestones-strip")).toBeNull();

    const fill = screen.getByTestId("pet-star-track-progress-fill");
    expect(fill.style.left).toBe("0%");
    expect(parseFloat(fill.style.width)).toBeCloseTo(((16 - 5) / (23 - 5)) * 100, 1);

    expect(getMaxBorderedContainerDepth(container)).toBe(0);
    expect(findMicroTextElements(container)).toEqual([]);
    expect(findMonoElementsWithVietnamese(container)).toEqual([]);
  });

  it("supports keyboard ArrowLeft/ArrowRight on both Start and Target slider handles", () => {
    const onChangeRange = vi.fn();
    render(
      <PetBreakthroughStarTrack
        minBreak={5}
        maxBreak={23}
        fromBreak={8}
        toBreak={16}
        profile="epic_standard"
        locale="vi"
        onChangeRange={onChangeRange}
      />
    );

    const startHandle = screen.getByTestId("pet-star-track-from-handle");
    const targetHandle = screen.getByTestId("pet-star-track-to-handle");
    expect(startHandle.getAttribute("role")).toBe("slider");
    expect(targetHandle.getAttribute("role")).toBe("slider");

    fireEvent.keyDown(startHandle, { key: "ArrowRight" });
    expect(onChangeRange).toHaveBeenCalledWith(9, 16);

    fireEvent.keyDown(targetHandle, { key: "ArrowLeft" });
    expect(onChangeRange).toHaveBeenCalledWith(8, 15);
  });

  it("moves nearest handle on pointer down along the track and safely guards zero-width layout", () => {
    const onChangeRange = vi.fn();
    render(
      <PetBreakthroughStarTrack
        minBreak={5}
        maxBreak={23}
        fromBreak={5}
        toBreak={16}
        profile="epic_standard"
        locale="vi"
        onChangeRange={onChangeRange}
      />
    );

    const track = screen.getByTestId("pet-star-track-rail");
    // 1. Zero-width guard (jsdom default): must not emit NaN
    fireEvent.pointerDown(track, { clientX: 50 });
    expect(onChangeRange).not.toHaveBeenCalled();

    // 2. Valid width: clicking near 100% moves Target handle to 23
    vi.spyOn(track, "getBoundingClientRect").mockReturnValue({
      left: 0,
      width: 180,
      top: 0,
      right: 180,
      bottom: 44,
      height: 44,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    if (typeof globalThis.PointerEvent === "undefined") {
      Object.defineProperty(globalThis, "PointerEvent", {
        value: MouseEvent,
        configurable: true,
        writable: true,
      });
    }
    fireEvent.pointerDown(track, { clientX: 180, pointerId: 1 });
    expect(onChangeRange).toHaveBeenCalledWith(5, 23);
  });

  it("handles 44px steppers and quick skill/form milestone chips cleanly", () => {
    const onChangeRange = vi.fn();
    const onOpenSkillGuide = vi.fn();
    render(
      <PetBreakthroughStarTrack
        minBreak={5}
        maxBreak={23}
        fromBreak={18}
        toBreak={22}
        profile="epic_standard"
        locale="vi"
        onChangeRange={onChangeRange}
        onOpenSkillGuide={onOpenSkillGuide}
      />
    );

    fireEvent.click(screen.getByTestId("pet-from-break-increase"));
    expect(onChangeRange).toHaveBeenCalledWith(19, 22);

    // Clicking milestone 17 when fromBreak=18 clamps fromBreak to 16 so from < to
    fireEvent.click(screen.getByTestId("pet-milestone-chip-17"));
    expect(onChangeRange).toHaveBeenCalledWith(16, 17);

    fireEvent.click(screen.getByTestId("pet-star-track-skill-guide-btn"));
    expect(onOpenSkillGuide).toHaveBeenCalledTimes(1);
  });

  it("renders rare_standard milestones (0..17) and English locale with zero Vietnamese diacritics", () => {
    const { container } = render(
      <PetBreakthroughStarTrack
        minBreak={0}
        maxBreak={17}
        fromBreak={0}
        toBreak={11}
        profile="rare_standard"
        locale="en"
        onChangeRange={vi.fn()}
      />
    );

    expect(VI_DIACRITIC_REGEX.test(container.textContent ?? "")).toBe(false);
    expect(container.textContent).not.toMatch(/\bBreak\b/i);
    expect(screen.getByTestId("pet-milestone-chip-11")).toBeDefined();
    expect(screen.getByTestId("pet-milestone-chip-17")).toBeDefined();
  });
});
