import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { AccountProDialog } from "@/components/dashboard/admin/account-pro-dialog";
import type { AdminAccountItem } from "@/types/api";

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

const mockGetAdminAccountSubscriptionsAction = vi.fn();
const mockGrantAdminAccountProAction = vi.fn();
const mockGrantAdminProAction = vi.fn();
const mockRevokeAdminAccountProAction = vi.fn();
const mockToast = vi.fn();

vi.mock("@/actions/admin", () => ({
  getAdminAccountSubscriptionsAction: (...args: any[]) =>
    mockGetAdminAccountSubscriptionsAction(...args),
  grantAdminAccountProAction: (...args: any[]) => mockGrantAdminAccountProAction(...args),
  grantAdminProAction: (...args: any[]) => mockGrantAdminProAction(...args),
  revokeAdminAccountProAction: (...args: any[]) => mockRevokeAdminAccountProAction(...args),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: (...args: any[]) => mockToast(...args), toasts: [] }),
}));

describe("AccountProDialog", () => {
  const sampleAccount: AdminAccountItem = {
    id: "acc-1",
    uid: "1000000000001",
    nickname: "DragonLord",
    server_id: "1024",
    active_plan: "PRO",
    active_plan_source: "PAYMENT",
    ends_at: "2026-12-30T15:00:00.000Z",
    auto_redeem: true,
    auto_checkin: true,
    token_status: "EXPIRED",
    activity_status: "ACTIVE",
    created_at: "2026-10-01T00:00:00Z",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetAdminAccountSubscriptionsAction.mockResolvedValue({
      success: true,
      data: {
        account: {
          id: "acc-1",
          uid: "1000000000001",
          nickname: "DragonLord",
          server_id: "1024",
          token_status: "EXPIRED",
          activity_status: "ACTIVE",
          slot_active: true,
          auto_redeem: true,
          auto_checkin: true,
        },
        active_plan: "PRO",
        active_ends_at: "2026-12-30T15:00:00.000Z",
        has_active_payment: true,
        has_active_admin_grant: true,
        items: [
          {
            id: "sub-grant",
            plan_code: "PRO",
            status: "ACTIVE",
            source: "ADMIN_GRANT",
            starts_at: "2026-12-30T15:00:00.000Z",
            ends_at: "2027-01-29T15:00:00.000Z",
            note: "Ưu tiên team",
            granted_by: "admin",
            is_currently_active: true,
            created_at: "2026-12-20T15:00:00.000Z",
          },
          {
            id: "sub-pay",
            plan_code: "PRO",
            status: "ACTIVE",
            source: "PAYMENT",
            starts_at: "2026-12-01T00:00:00.000Z",
            ends_at: "2026-12-30T15:00:00.000Z",
            note: null,
            granted_by: null,
            is_currently_active: true,
            created_at: "2026-12-01T00:00:00.000Z",
          },
        ],
      },
    });
  });

  it("warns on non-READY token and submits single-account PRO grant", async () => {
    mockGrantAdminAccountProAction.mockResolvedValue({
      success: true,
      data: {
        accountId: "acc-1",
        uid: "1000000000001",
        nickname: "DragonLord",
        subscriptionId: "sub-new",
        startsAt: "2026-12-30T15:00:00.000Z",
        endsAt: "2027-01-29T15:00:00.000Z",
        tokenStatus: "EXPIRED",
      },
    });

    const onSuccess = vi.fn();
    render(
      <AccountProDialog
        open={true}
        onOpenChange={vi.fn()}
        account={sampleAccount}
        onSuccess={onSuccess}
      />
    );

    expect(await screen.findByText(/Token bot hiện chưa sẵn sàng/i)).toBeTruthy();

    const noteInput = screen.getByLabelText(/Lý do \/ Ghi chú cấp PRO/i);
    fireEvent.change(noteInput, { target: { value: "Hỗ trợ team" } });

    const submitBtn = screen.getByRole("button", { name: /Xác nhận cấp PRO/i });
    fireEvent.click(submitBtn);

    await waitFor(() =>
      expect(mockGrantAdminAccountProAction).toHaveBeenCalledWith(
        "acc-1",
        expect.objectContaining({
          days: 30,
          note: "Hỗ trợ team",
          activate_bot: true,
        })
      )
    );
    expect(onSuccess).toHaveBeenCalled();
  });

  it("opens destructive AlertDialog on revoke with PAYMENT warning and ADMIN_GRANT_ONLY default", async () => {
    mockRevokeAdminAccountProAction.mockResolvedValue({
      success: true,
      data: {
        accountId: "acc-1",
        uid: "1000000000001",
        revokedCount: 1,
        remainingPlan: "PRO",
        remainingEndsAt: "2026-12-30T15:00:00.000Z",
      },
    });

    const onSuccess = vi.fn();
    render(
      <AccountProDialog
        open={true}
        onOpenChange={vi.fn()}
        account={sampleAccount}
        onSuccess={onSuccess}
      />
    );

    await screen.findByText(/Ưu tiên team/i);
    const revokeBtn = screen.getByRole("button", { name: /Thu hồi PRO/i });
    fireEvent.click(revokeBtn);

    expect(await screen.findByText(/Tài khoản đang có gói trả phí PayOS/i)).toBeTruthy();
    const confirmBtn = screen.getByRole("button", { name: /Xác nhận thu hồi/i });
    fireEvent.click(confirmBtn);

    await waitFor(() =>
      expect(mockRevokeAdminAccountProAction).toHaveBeenCalledWith(
        "acc-1",
        expect.objectContaining({ scope: "ADMIN_GRANT_ONLY" })
      )
    );
    expect(onSuccess).toHaveBeenCalled();
  });

  it("parses and deduplicates multi-UID bulk input when opened in standalone mode", async () => {
    mockGrantAdminProAction.mockResolvedValue({
      success: true,
      data: {
        succeeded: [
          {
            accountId: "acc-1",
            uid: "1000000000001",
            nickname: "DragonLord",
            subscriptionId: "sub-1",
            startsAt: "2026-12-20T15:00:00.000Z",
            endsAt: "2027-01-19T15:00:00.000Z",
            tokenStatus: "READY",
          },
        ],
        failed: [
          {
            uid: "1000000000002",
            code: "ACCOUNT_NOT_FOUND",
            message: "UID chưa đăng ký trên hệ thống",
          },
        ],
      },
    });

    render(
      <AccountProDialog
        open={true}
        onOpenChange={vi.fn()}
        account={null}
        onSuccess={vi.fn()}
      />
    );

    const textarea = screen.getByLabelText(/Danh sách UID/i);
    fireEvent.change(textarea, {
      target: { value: "1000000000001\n1000000000001, 1000000000002\ninvalid-uid" },
    });

    expect(screen.getByText(/2 UID hợp lệ/i)).toBeTruthy();
    expect(screen.getByText(/1 không hợp lệ/i)).toBeTruthy();

    const submitBtn = screen.getByRole("button", { name: /Cấp PRO hàng loạt/i });
    fireEvent.click(submitBtn);

    await waitFor(() =>
      expect(mockGrantAdminProAction).toHaveBeenCalledWith(
        expect.objectContaining({
          uids: ["1000000000001", "1000000000002"],
          days: 30,
        })
      )
    );
    expect(await screen.findByText(/Thành công: 1/i)).toBeTruthy();
    expect(screen.getByText(/Thất bại: 1/i)).toBeTruthy();
  });
});
