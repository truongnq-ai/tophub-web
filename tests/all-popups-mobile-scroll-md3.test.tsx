import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

const mockAdminOps = vi.hoisted(() => ({
  getAdminGiftcodesAction: vi.fn(),
  createAdminGiftcodeAction: vi.fn(),
  updateAdminGiftcodeAction: vi.fn(),
  verifyAdminGiftcodeAction: vi.fn(),
  getAdminGiftcodeReceiversAction: vi.fn(),
  getAdminProxiesAction: vi.fn(),
  createAdminProxiesAction: vi.fn(),
  updateAdminProxyAction: vi.fn(),
  deleteAdminProxyAction: vi.fn(),
  testAdminProxyAction: vi.fn(),
  updateAdminProxySettingsAction: vi.fn(),
  replayAdminFailedRecordsAction: vi.fn(),
  getAdminSystemParamsAction: vi.fn(),
  createAdminSystemParamAction: vi.fn(),
  updateAdminSystemParamAction: vi.fn(),
  deleteAdminSystemParamAction: vi.fn(),
  getAdminAnnouncementsAction: vi.fn(),
  createAdminAnnouncementAction: vi.fn(),
  updateAdminAnnouncementAction: vi.fn(),
  deleteAdminAnnouncementAction: vi.fn(),
  reorderAdminAnnouncementsAction: vi.fn(),
  resetAdminAnnouncementsAction: vi.fn(),
  getAdminAccountSubscriptionsAction: vi.fn(),
  grantAdminAccountProAction: vi.fn(),
  grantAdminProAction: vi.fn(),
  revokeAdminAccountProAction: vi.fn(),
}));

vi.mock("@/actions/admin", () => mockAdminOps);
vi.mock("@/actions/auth", () => ({
  verifyGameUidAction: vi.fn(),
  enrollGameAccountAction: vi.fn(),
}));
vi.mock("@/actions/billing", () => ({
  previewPlayerAction: vi.fn(),
  createPublicCheckoutAction: vi.fn(),
  checkPublicPaymentStatusAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn(), toasts: [] }),
}));

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { PayOsModal } from "@/components/pricing/payos-modal";
import { AddAccountDialog } from "@/components/dashboard/add-account-dialog";
import { CalculatorInfoPopover } from "@/components/calculators/calculator-info-popover";
import { CodexEntityDrawer } from "@/components/guides/codex/codex-entity-drawer";
import { getInitialCodexSeedRecords } from "@/components/guides/codex/codex-utils";
import { GuidesHubMobileDrawer } from "@/components/guides/guides-hub-mobile-drawer";
import { TabGiftcodes } from "@/components/dashboard/admin/tab-giftcodes";
import { TabProxies } from "@/components/dashboard/admin/tab-proxies";
import { TabSystemParams } from "@/components/dashboard/admin/tab-system-params";
import { AccountProDialog } from "@/components/dashboard/admin/account-pro-dialog";

describe("Phase 1 — Shared Dialog, AlertDialog & Sheet Mobile Scroll Defaults", () => {
  beforeEach(() => {
    Object.values(mockAdminOps).forEach((fn) => fn.mockReset());
  });

  it("DialogContent provides safe mobile margin, dvh height cap, vertical scroll, and pr-8 title clearance by default", () => {
    render(
      <Dialog open={true} onOpenChange={vi.fn()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tiêu đề rất dài trên mobile</DialogTitle>
          </DialogHeader>
          <div>Nội dung</div>
        </DialogContent>
      </Dialog>
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("w-[calc(100vw-24px)]");
    expect(dialog.className).toContain("max-h-[92dvh]");
    expect(dialog.className).toContain("overflow-y-auto");
    expect(dialog.className).toContain("overscroll-y-contain");

    const title = screen.getByRole("heading", { name: "Tiêu đề rất dài trên mobile" });
    expect(title.className).toContain("pr-8");
  });

  it("DialogContent allows PA2 dialogs to cleanly override overflow-y-auto with overflow-hidden", () => {
    render(
      <Dialog open={true} onOpenChange={vi.fn()}>
        <DialogContent className="flex flex-col gap-0 overflow-hidden p-0">
          <DialogHeader>
            <DialogTitle>PA2 Modal</DialogTitle>
          </DialogHeader>
          <div>Body</div>
        </DialogContent>
      </Dialog>
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("overflow-hidden");
    expect(dialog.className).not.toContain("overflow-y-auto");
  });

  it("AlertDialogContent and SheetContent provide mobile scroll defaults", () => {
    const { unmount } = render(
      <AlertDialog open={true} onOpenChange={vi.fn()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận thao tác</AlertDialogTitle>
          </AlertDialogHeader>
        </AlertDialogContent>
      </AlertDialog>
    );

    const alertDialog = screen.getByRole("alertdialog");
    expect(alertDialog.className).toContain("w-[calc(100vw-24px)]");
    expect(alertDialog.className).toContain("max-h-[92dvh]");
    expect(alertDialog.className).toContain("overflow-y-auto");
    expect(alertDialog.className).toContain("overscroll-y-contain");
    unmount();

    render(
      <Sheet open={true} onOpenChange={vi.fn()}>
        <SheetContent side="left">
          <SheetTitle>Menu</SheetTitle>
        </SheetContent>
      </Sheet>
    );

    const sheetDialog = screen.getByRole("dialog");
    expect(sheetDialog.className).toContain("overflow-y-auto");
    expect(sheetDialog.className).toContain("overscroll-y-contain");
  });
});

describe("Phase 2 — User-Facing Popups Mobile Scroll & MD3", () => {
  beforeEach(() => {
    Object.values(mockAdminOps).forEach((fn) => fn.mockReset());
  });

  it("PayOsModal enables vertical scroll on mobile instead of clipping with overflow-hidden", () => {
    render(
      <PayOsModal
        open={true}
        onOpenChange={vi.fn()}
        planPriceId="price-1m"
        planName="PRO 1 Tháng"
        amount={50000}
        months={1}
        locale="vi"
        labels={{
          vietqrModalTitle: "Thanh toán VietQR",
          vietqrModalDesc: "Quét mã QR để kích hoạt PRO",
          orderCodeLabel: "Mã đơn",
          bankLabel: "Ngân hàng",
          accountNumberLabel: "Số tài khoản",
          accountNameLabel: "Chủ tài khoản",
          amountLabel: "Số tiền",
          transferContentLabel: "Nội dung CK",
          countdownLabel: "Hiệu lực",
          waitingPayment: "Đang chờ thanh toán...",
          paymentSuccess: "Thanh toán thành công",
          copy: "Sao chép",
          copied: "Đã chép",
        }}
      />
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("overflow-y-auto");
    expect(dialog.className).toContain("max-h-[92dvh]");
    expect(dialog.className).toContain("overscroll-y-contain");
    expect(dialog.className).not.toContain("overflow-hidden");
  });

  it("AddAccountDialog has mobile scroll, >=12px helper text, and >=16px input text", () => {
    const src = readFileSync(
      resolve(process.cwd(), "src/components/dashboard/add-account-dialog.tsx"),
      "utf8"
    );
    expect(src).not.toMatch(/text-\[(?:8|9|10|11)px\]/);

    render(
      <AddAccountDialog
        labels={{
          addAccountBtn: "Thêm tài khoản",
          addModalTitle: "Thêm Nhân Vật Game",
          addModalDesc: "Nhập UID để bot tự động săn giftcode",
          uidLabel: "UID nhân vật",
          uidPlaceholder: "VD: 1000000000001",
          cancel: "Hủy",
          confirm: "Xác nhận",
          verifying: "Đang xác thực...",
          addSuccess: "Đã thêm",
        }}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Thêm tài khoản/i }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("max-h-[90dvh]");
    expect(dialog.className).toContain("overflow-y-auto");
    expect(dialog.className).toContain("overscroll-y-contain");

    const input = screen.getByPlaceholderText("VD: 1000000000001");
    expect(input.className).toContain("text-base");
  });

  it("CalculatorInfoPopover, CodexEntityDrawer, and GuidesHubMobileDrawer use dvh caps and overscroll-y-contain", () => {
    render(
      <CalculatorInfoPopover
        title="Thông tin"
        triggerTestId="calc-info-btn"
        dialogTestId="calc-info-dlg"
      >
        <div>Chi tiết</div>
      </CalculatorInfoPopover>
    );
    fireEvent.click(screen.getByTestId("calc-info-btn"));
    const calcDialog = screen.getByTestId("calc-info-dlg");
    expect(calcDialog.className).toContain("max-h-[85dvh]");

    const seed = getInitialCodexSeedRecords()[0]!;
    render(
      <NextIntlClientProvider locale="vi" messages={{}}>
        <CodexEntityDrawer entity={seed} locale="vi" onClose={vi.fn()} />
      </NextIntlClientProvider>
    );
    const codexDrawer = screen.getByTestId("codex-entity-drawer");
    expect(codexDrawer.className).toContain("max-h-[90dvh]");
    expect(codexDrawer.className).toContain("overscroll-y-contain");

    render(
      <GuidesHubMobileDrawer
        topics={[
          {
            id: "topic-1",
            slug: "getting-started",
            icon_name: "Sprout",
            sort_order: 1,
            name_vi: "Nhập Môn",
            name_en: "Getting Started",
            desc_vi: "Hướng dẫn cơ bản",
            desc_en: "Basics",
            total_posts: 1,
            posts: [],
          },
        ]}
        activeSectionId="topic-getting-started"
        locale="vi"
      />
    );
    fireEvent.click(screen.getByTestId("guides-mobile-drawer-trigger"));
    const sheetBackdrop = screen.getByTestId("guides-mobile-drawer-sheet");
    expect(sheetBackdrop.firstElementChild?.className).toContain("max-h-[80dvh]");
    expect(sheetBackdrop.firstElementChild?.className).toContain("overscroll-y-contain");
  });
});

describe("Phase 3 — Admin Operation Modals PA2 & Mobile Scroll", () => {
  beforeEach(() => {
    Object.values(mockAdminOps).forEach((fn) => fn.mockReset());
  });

  it("TabGiftcodes Receivers Modal uses PA2 unified mobile scroll body and desktop split scroll without hardcoded max-h-[380px]", async () => {
    mockAdminOps.getAdminGiftcodesAction.mockResolvedValue({
      success: true,
      data: {
        items: [
          {
            id: "gc-1",
            code: "HERO2026",
            status: "VALID",
            source: "Discord Bot",
            valid_from: null,
            valid_to: null,
            discovered_at: "2026-12-20T00:00:00Z",
            redeemed_count: 10,
            total_accounts: 100,
            active_eligible_count: 50,
            rewards: "500 Kim Cương",
            is_public: true,
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
        total_pages: 1,
        summary: { total_codes: 1, active_codes_count: 1 },
      },
    });
    mockAdminOps.getAdminGiftcodeReceiversAction.mockResolvedValue({
      success: true,
      data: {
        items: [
          {
            id: "rec-1",
            uid: "2444899855052",
            nickname: "Bông Noel",
            server_id: "10956",
            status: "SUCCESS",
            redeemed_at: "2026-12-20T02:00:00Z",
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
        total_pages: 1,
      },
    });

    render(<TabGiftcodes />);

    const receiversTrigger = await screen.findByText("10/50");
    fireEvent.click(receiversTrigger.closest("button")!);

    expect(await screen.findByText("Bông Noel")).toBeDefined();

    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("max-h-[92dvh]");
    expect(dialog.className).toContain("gap-0");
    expect(dialog.className).toContain("overflow-hidden");

    const scrollBody = screen.getByTestId("giftcode-receivers-scroll-body");
    expect(scrollBody.className).toContain("overflow-y-auto");
    expect(scrollBody.className).toContain("overscroll-y-contain");
    expect(scrollBody.className).toContain("sm:overflow-hidden");

    const listScroll = screen.getByTestId("giftcode-receivers-list-scroll");
    expect(listScroll.className).toContain("sm:flex-1");
    expect(listScroll.className).toContain("sm:min-h-0");
    expect(listScroll.className).toContain("sm:overflow-y-auto");
    expect(listScroll.className).not.toContain("max-h-[380px]");
  });

  it("TabGiftcodes Add Modal, TabProxies Add Modal, TabSystemParams Modal, and AccountProDialog support mobile scroll & pr-8", async () => {
    mockAdminOps.getAdminGiftcodesAction.mockResolvedValue({
      success: true,
      data: { items: [], total: 0, page: 1, limit: 20, total_pages: 1 },
    });
    const { unmount: u1 } = render(<TabGiftcodes />);
    fireEvent.click(await screen.findByRole("button", { name: /Thêm Mã Mới/i }));
    const addGcDialog = screen.getByRole("dialog");
    expect(addGcDialog.className).toContain("max-h-[92dvh]");
    expect(addGcDialog.className).toContain("overflow-y-auto");
    u1();

    mockAdminOps.getAdminProxiesAction.mockResolvedValue({
      success: true,
      data: {
        items: [],
        settings: { allow_direct_fallback: false, min_interval_ms: 8000 },
        pool: { total: 0, healthy: 0, cooling: 0, disabled: 0, expired: 0 },
      },
    });
    const { unmount: u2 } = render(<TabProxies />);
    fireEvent.click(await screen.findByRole("button", { name: /Thêm proxy/i }));
    const addProxyDialog = screen.getByRole("dialog");
    expect(addProxyDialog.className).toContain("max-h-[92dvh]");
    expect(addProxyDialog.className).toContain("overflow-y-auto");
    expect(addProxyDialog.className).toContain("w-[calc(100vw-24px)]");
    u2();

    mockAdminOps.getAdminSystemParamsAction.mockResolvedValue({
      success: true,
      data: [],
    });
    const { unmount: u3 } = render(<TabSystemParams />);
    fireEvent.click(await screen.findByRole("button", { name: /Thêm tham số/i }));
    const addParamDialog = screen.getByRole("dialog");
    expect(addParamDialog.className).toContain("max-h-[92dvh]");
    expect(addParamDialog.className).toContain("overflow-y-auto");
    expect(addParamDialog.className).toContain("w-[calc(100vw-24px)]");
    u3();

    render(<AccountProDialog open={true} onOpenChange={vi.fn()} account={null} />);
    const proDialog = screen.getByRole("dialog");
    expect(proDialog.className).toContain("w-[calc(100vw-24px)]");
    expect(proDialog.className).toContain("overscroll-y-contain");
  });
});
