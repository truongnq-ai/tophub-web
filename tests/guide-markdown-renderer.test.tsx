import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  extractMarkdownToc,
  parseImportedMarkdownFile,
  sanitizeMarkdownImageUrl,
  sanitizeMarkdownLinkUrl,
} from "@/lib/guide-markdown";
import { GuideMarkdownRenderer } from "@/components/guides/markdown/guide-markdown-renderer";

describe("GuideMarkdownRenderer & guide-markdown utils (AC-GUIDE-15,16,21)", () => {
  it("neutralizes raw HTML and dangerous URLs (E3,E4,E5)", () => {
    expect(sanitizeMarkdownLinkUrl("javascript:alert(1)")).toBe("");
    expect(sanitizeMarkdownLinkUrl("data:text/html,<script>")).toBe("");
    expect(sanitizeMarkdownLinkUrl("https://topherohub.com/guides")).toBe(
      "https://topherohub.com/guides"
    );
    expect(sanitizeMarkdownImageUrl("http://insecure.example.com/a.png")).toBe("");
    expect(sanitizeMarkdownImageUrl("https://cdn.example.com/a.png")).toBe(
      "https://cdn.example.com/a.png"
    );
    expect(sanitizeMarkdownImageUrl("/images/heroes/test.webp")).toBe(
      "/images/heroes/test.webp"
    );

    const md = [
      "# Main Heading",
      "",
      "<script>alert(1)</script>",
      "",
      "[bad](javascript:alert(1))",
      "",
      "[ext](https://example.com)",
      "",
      "![badimg](http://insecure.example.com/x.png)",
    ].join("\n");

    const { container } = render(
      <GuideMarkdownRenderer markdown={md} locale="vi" />
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.innerHTML).not.toContain("dangerouslySetInnerHTML");
    expect(container.querySelector("h1")).toBeNull();
    const h2 = container.querySelector("h2");
    expect(h2?.textContent).toBe("Main Heading");
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
    const ext = screen.getByRole("link", { name: "ext" });
    expect(ext.getAttribute("target")).toBe("_blank");
    expect(ext.getAttribute("rel")).toContain("noopener");
    expect(container.querySelector("img")).toBeNull();
  });

  it("generates matching TOC & heading IDs with duplicate suffixes while ignoring fenced code blocks (E6,E7)", () => {
    const md = [
      "## Setup",
      "",
      "```md",
      "## Fake Heading Inside Code",
      "```",
      "",
      "## Setup",
    ].join("\n");

    const toc = extractMarkdownToc(md);
    expect(toc).toEqual([
      { id: "setup", level: 2, title: "Setup" },
      { id: "setup-2", level: 2, title: "Setup" },
    ]);

    const { container } = render(
      <GuideMarkdownRenderer markdown={md} locale="vi" />
    );
    const headings = Array.from(container.querySelectorAll("h2"));
    expect(headings.map((h) => h.id)).toEqual(["setup", "setup-2"]);
  });

  it("maps GitHub alert markers to CalloutBox and keeps unknown markers as normal blockquotes (AC-GUIDE-16)", () => {
    const md = [
      "> [!TIP] Mẹo tiết kiệm",
      "> Đợi sự kiện Double-Dip rồi hãy xả mảnh.",
      "",
      "> [!UNKNOWN] Ghi chú thường",
      "> Giữ nguyên blockquote.",
    ].join("\n");

    render(<GuideMarkdownRenderer markdown={md} locale="vi" />);
    expect(screen.getByText("Mẹo tiết kiệm")).toBeDefined();
    expect(screen.getByText(/Ghi chú thường/)).toBeDefined();
  });

  it("parses front-matter & H1 fallback and rejects >500KB imports (AC-GUIDE-21)", () => {
    const parsed = parseImportedMarkdownFile(
      "event.md",
      '---\ntitle_vi: "Sự Kiện Tuần"\nsummary_vi: "Tóm tắt nhanh"\n---\n# Fallback H1\nNội dung chính.',
      128
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.titleVi).toBe("Sự Kiện Tuần");
      expect(parsed.summaryVi).toBe("Tóm tắt nhanh");
      expect(parsed.body).toContain("# Fallback H1");
    }

    const oversized = parseImportedMarkdownFile("big.md", "a", 512_001);
    expect(oversized.ok).toBe(false);
  });

  it("renders GitHub alerts with intact paragraphs, ordered lists, and semantic badges without splitting inline tokens into bullets", () => {
    const md = [
      "> [!NOTE]",
      "> **Phạm vi áp dụng:** Chuẩn hóa cho **Pre-Season**, **S0 ổn định** và `S1+`.",
      "",
      "> [!IMPORTANT]",
      "> **Lưu ý phân tầng:**",
      "> 1. **Pre-Season:** Thứ tự ngày bị đảo.",
      "> 2. **S0 ổn định:** Chạy lịch cố định.",
      "",
      "> [!TIP]",
      "> **6 thói quen:**",
      "> 1. **Mẹo 1:** Giữ `09:00`.",
      "> 2. **Mẹo 2:** Nâng `T-1 ➔ T`.",
      "",
      "> [!WARNING]",
      "> **Cảnh báo trang trí:** Không cộng điểm.",
      "",
      "> [!CAUTION]",
      "> **Bẫy đỏ:** Không tiêu nhầm.",
    ].join("\n");

    const { container } = render(
      <GuideMarkdownRenderer markdown={md} locale="vi" />
    );

    expect(screen.getByText("GHI CHÚ")).toBeDefined();
    expect(screen.getByText("QUAN TRỌNG")).toBeDefined();
    expect(screen.getByText("MẸO TỐI ƯU")).toBeDefined();
    expect(screen.getByText("CẢNH BÁO")).toBeDefined();
    expect(screen.getByText("BẪY ĐỎ")).toBeDefined();

    expect(container.querySelectorAll("ul")).toHaveLength(0);
    const orderedLists = container.querySelectorAll("ol");
    expect(orderedLists).toHaveLength(2);
    expect(orderedLists[0]?.querySelectorAll("li")).toHaveLength(2);
    expect(orderedLists[1]?.querySelectorAll("li")).toHaveLength(2);
  });

  it("renders a mobile-only horizontal swipe hint and responsive th wrapping on Markdown tables", () => {
    const md = [
      "| Ngày GAR | Chủ Đề Ngày | Nguồn Ghi Điểm |",
      "| :---: | :--- | :--- |",
      "| **Ngày 1** | **Xây Nội Thành** | +40đ / LC |",
    ].join("\n");

    const { container } = render(
      <GuideMarkdownRenderer markdown={md} locale="vi" />
    );

    const hint = screen.getByTestId("markdown-table-scroll-hint");
    expect(hint.className).toContain("sm:hidden");
    expect(hint.textContent).toContain("Vuốt ngang");

    const firstTh = container.querySelector("th");
    expect(firstTh?.className).toContain("sm:whitespace-nowrap");
    expect(firstTh?.className).not.toMatch(/(?:^|\s)whitespace-nowrap(?:\s|$)/);
  });

  it("renders representative GAR guide Markdown with intact callouts, numbered tips, and zero wrong entity icons", () => {
    const garMd = [
      "---",
      "title_vi: Cẩm Nang Sự Kiện Quân Bị Hội (GAR) — Chuẩn Đa Mùa Giải",
      "summary_vi: Hướng dẫn tối ưu GAR.",
      "---",
      "",
      "> [!NOTE]",
      "> **Phạm vi áp dụng:** Chuẩn hóa cho **Pre-Season**, **S0 ổn định** và **Mùa giải S1+ / Lâu Đài Lv.40+**, tối ưu cho **F2P** (`$1 – $15`).",
      "",
      "> [!IMPORTANT]",
      "> **Lưu ý phân tầng theo Tuổi Server:**",
      "> 1. **Giai đoạn Pre-Season:** Thứ tự bị đảo.",
      "> 2. **Giai đoạn S0 ổn định ➔ S1+:** Chạy lịch cố định.",
      "> 3. **Vật phẩm & Công nghệ theo Mùa:** Gắn nhãn `S1+ / Lv.40+`.",
      "",
      "| Ngày GAR | Chủ Đề | Nguồn Điểm |",
      "| :---: | :--- | :--- |",
      "| **Ngày 4 (Thứ 5)** | **Triệu Hồi Anh Hùng** | **Mảnh Trang Bị Độc Quyền (`6.000đ/mảnh`)** |",
      "",
      "> [!WARNING]",
      "> **Lưu ý về Sự Kiện Trang Trí:** Sự kiện *Tăng Cấp Đồ Trang Trí* **KHÔNG cộng điểm**.",
      "",
      "| Rương | Điểm | Thưởng |",
      "| :---: | :---: | :--- |",
      "| **Rương 1** | `12.000` | `Huy Chương Vinh Dự x50` |",
      "",
      "> [!NOTE]",
      "> **Ghi chú đa mùa giải:** Ở **Pre-Season / S0** mốc điểm sẽ điều chỉnh.",
      "",
      "| Giai Đoạn | Tình Trạng | Chiến Thuật |",
      "| :--- | :--- | :--- |",
      "| **S1+** | Mở `Xu Vinh Quang` | Ưu tiên `Hồn Đá Đỏ` |",
      "",
      "1. Kiểm tra `Thú Cưng / Bí Bảo / Trang Bị`.",
      "2. Kiểm tra `Quân Bị Dũng Sĩ`.",
      "3. Kiểm tra `Xây Lãnh Thổ`.",
      "4. Kiểm tra `Bồi Dưỡng Anh Hùng`.",
      "5. Kiểm tra `Rồng Đen`.",
      "",
      "> [!TIP]",
      "> **6 thói quen giúp F2P chạm Rương 6–9:**",
      "> 1. **Mẹo 1:** Giữ `09:00`.",
      "> 2. **Mẹo 2:** Cắm mỏ `09:05`.",
      "> 3. **Mẹo 3:** Nâng `T-1 ➔ T`.",
      "> 4. **Mẹo 4:** Dừng `360k`.",
      "> 5. **Mẹo 5:** Chia nửa đồ.",
      "> 6. **Mẹo 6:** Đào `Kim Cương`.",
    ].join("\n");

    const parsed = parseImportedMarkdownFile("cam-nang-quan-bi-hoi-gar-vi.md", garMd, Buffer.byteLength(garMd));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const { container } = render(
      <GuideMarkdownRenderer markdown={parsed.body} locale="vi" />
    );

    expect(screen.getAllByText("GHI CHÚ")).toHaveLength(2);
    expect(screen.getAllByText("QUAN TRỌNG")).toHaveLength(1);
    expect(screen.getAllByText("CẢNH BÁO")).toHaveLength(1);
    expect(screen.getAllByText("MẸO TỐI ƯU")).toHaveLength(1);
    expect(screen.getAllByTestId("markdown-table-scroll-hint")).toHaveLength(3);

    const orderedLists = container.querySelectorAll("ol");
    expect(orderedLists).toHaveLength(3);
    expect(orderedLists[0]?.querySelectorAll("li")).toHaveLength(3);
    expect(orderedLists[1]?.querySelectorAll("li")).toHaveLength(5);
    expect(orderedLists[2]?.querySelectorAll("li")).toHaveLength(6);

    const rateCode = screen.getByText("6.000đ/mảnh").closest("code");
    expect(rateCode?.getAttribute("data-entity-id")).toBeNull();
    const slashCode = screen.getByText("Thú Cưng / Bí Bảo / Trang Bị").closest("code");
    expect(slashCode?.getAttribute("data-entity-id")).toBeNull();
  });
});
