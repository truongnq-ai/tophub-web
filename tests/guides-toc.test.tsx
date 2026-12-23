import fs from "node:fs";
import path from "node:path";
import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import {
  GuidesToc,
  sanitizeTocTitle,
} from "../src/components/guides/guides-toc";
import { extractMarkdownToc } from "../src/lib/guide-markdown";

vi.mock("next-intl", () => ({
  useLocale: () => "vi",
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      onThisPage: "Trên Trang Này",
      readingProgressLabel: "Tiến độ đọc",
      mobileTocBtn: "Mục lục bài viết",
      neonShuttleAria: "Tiến độ đọc và Mục lục Neon",
      neonSectionEntered: "Đang đọc mục",
      neonTocHint: "Bấm để mở mục lục • Tự động sáng theo vị trí đọc",
    };
    return map[key] ?? key;
  },
}));

const TOC_A = extractMarkdownToc(
  [
    "## 1. Quy tắc đội hình 1 hàng",
    "### 1.1 Mục tiêu đầu game",
    "## 2. Mẹo tích Kim Cương",
  ].join("\n")
);

const TOC_B = extractMarkdownToc(
  [
    "## 1. Quán Rượu & Chiêu Mộ",
    "## 2. Ngưỡng dự phòng 20,000",
  ].join("\n")
);

describe("GuidesToc (Scroll-Tracking Neon Shuttle Bubble & Markdown TOC)", () => {
  const observeSpy = vi.fn();
  const disconnectSpy = vi.fn();

  beforeEach(() => {
    observeSpy.mockClear();
    disconnectSpy.mockClear();

    class MockIntersectionObserver {
      observe = observeSpy;
      unobserve = vi.fn();
      disconnect = disconnectSpy;
    }
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  });

  it("returns null when no tocItems or article is provided", () => {
    const { container } = render(<GuidesToc />);
    expect(container.firstChild).toBeNull();
  });

  it("renders floating Neon Shuttle bubble for Markdown tocItems with active glow and dimmed inactive items", () => {
    render(<GuidesToc tocItems={TOC_A} articleKey="getting-started/rule-1" />);

    const shuttleBtn = screen.getByRole("button", {
      name: /Tiến độ đọc và Mục lục Neon/i,
    });
    expect(shuttleBtn).toBeDefined();
    expect(shuttleBtn.textContent).toContain("0%");

    fireEvent.click(shuttleBtn);
    expect(screen.getByText("Trên Trang Này")).toBeDefined();

    const firstLink = screen.getByText("1. Quy tắc đội hình 1 hàng").closest("a");
    const secondLink = screen.getByText("2. Mẹo tích Kim Cương").closest("a");
    expect(firstLink?.getAttribute("data-neon-active")).toBe("true");
    expect(secondLink?.getAttribute("data-neon-active")).toBe("false");
    expect(secondLink?.className).toContain("opacity-35");
  });

  it("resets active section highlight when navigating to a different post", () => {
    const { rerender } = render(
      <GuidesToc tocItems={TOC_A} articleKey="getting-started/rule-1" />
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Tiến độ đọc và Mục lục Neon/i })
    );
    rerender(<GuidesToc tocItems={TOC_B} articleKey="getting-started/diamond" />);

    const link1 = screen.getByText("1. Quán Rượu & Chiêu Mộ").closest("a");
    const link2 = screen.getByText("2. Ngưỡng dự phòng 20,000").closest("a");
    expect(link1?.getAttribute("data-neon-active")).toBe("true");
    expect(link2?.getAttribute("data-neon-active")).toBe("false");
  });

  it("strips raw Markdown tokens via sanitizeTocTitle and enforces MD3 touch/font rules", () => {
    expect(sanitizeTocTitle("1. Điểm gãy **Pyromancer** đạt `560 Mảnh`")).toBe(
      "1. Điểm gãy Pyromancer đạt 560 Mảnh"
    );

    render(
      <div>
        <div id={TOC_A[0]!.id} data-tab-hidden="true" />
        <div id={TOC_A[2]!.id} data-tab-hidden="false" />
        <GuidesToc tocItems={TOC_A} articleKey="getting-started/rule-1" />
      </div>
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Tiến độ đọc và Mục lục Neon/i })
    );
    act(() => {
      window.dispatchEvent(
        new CustomEvent("tophub:tab-change", { detail: { tab: "data" } })
      );
    });

    const closeBtn = screen.getByRole("button", { name: "Close TOC" });
    expect(closeBtn.className).toContain("min-h-[44px]");
    expect(closeBtn.className).toContain("min-w-[44px]");

    const progressLabel = screen.getByText("Tiến độ đọc");
    expect(progressLabel.className).toContain("font-sans");
    expect(progressLabel.className).toContain("text-xs");
    expect(progressLabel.className).not.toContain("font-mono");

    const source = fs.readFileSync(
      path.resolve(__dirname, "../src/components/guides/guides-toc.tsx"),
      "utf8"
    );
    expect(source).not.toMatch(/text-\[(8|9|10|11)px\]/);
  });

  it("anchors shuttle at bottom-right on mobile (<xl) and non-overlapping right gutter on xl desktop", () => {
    render(<GuidesToc tocItems={TOC_A} articleKey="getting-started/rule-1" />);
    const shuttleBtn = screen.getByRole("button", {
      name: /Tiến độ đọc và Mục lục Neon/i,
    });
    const wrapper = shuttleBtn.parentElement;
    expect(wrapper?.className).toContain("bottom-4");
    expect(wrapper?.className).toContain("xl:bottom-auto");

    fireEvent.click(shuttleBtn);
    const panel = screen.getByRole("complementary", { name: "Trên Trang Này" });
    expect(panel.className).toContain("bottom-20");
    expect(panel.className).toContain("xl:top-20");
    expect(panel.className).toContain("xl:right-24");
  });

  it("keeps first section active at top of page even when scrollHeight is initially small", () => {
    render(
      <div>
        <div id={TOC_A[0]!.id} />
        <div id={TOC_A[1]!.id} />
        <div id={TOC_A[2]!.id} />
        <GuidesToc tocItems={TOC_A} articleKey="getting-started/rule-1" />
      </div>
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Tiến độ đọc và Mục lục Neon/i })
    );
    const firstLink = screen.getByText("1. Quy tắc đội hình 1 hàng").closest("a");
    const lastLink = screen.getByText("2. Mẹo tích Kim Cương").closest("a");
    expect(firstLink?.getAttribute("data-neon-active")).toBe("true");
    expect(lastLink?.getAttribute("data-neon-active")).toBe("false");
  });
});
