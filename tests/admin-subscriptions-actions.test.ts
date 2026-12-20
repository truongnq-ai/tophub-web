import { describe, expect, it, vi, beforeEach } from "vitest";

const mockCookieGet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: () => ({ get: mockCookieGet, set: vi.fn(), delete: vi.fn() }),
}));

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

import {
  getAdminSubscriptionsAction,
  grantAdminProAction,
  getAdminAccountSubscriptionsAction,
  grantAdminAccountProAction,
  revokeAdminAccountProAction,
} from "../src/actions/admin";

describe("Admin Subscription Server Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns UNAUTHORIZED when admin cookie is missing", async () => {
    mockCookieGet.mockReturnValue(undefined);
    const res = await getAdminSubscriptionsAction();
    expect(res.success).toBe(false);
    expect(res.error?.code).toBe("UNAUTHORIZED");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("calls backend grant & revoke endpoints with Bearer token", async () => {
    mockCookieGet.mockReturnValue({ value: "admin-jwt-123" });
    mockFetch.mockResolvedValue({
      status: 200,
      text: async () => JSON.stringify({ success: true, data: { succeeded: [], failed: [] } }),
    });

    await grantAdminProAction({ uids: ["1000000000001"], days: 30, note: "VIP" });
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/admin/subscriptions/grant"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer admin-jwt-123" }),
      }),
    );

    await revokeAdminAccountProAction("acc_1", { scope: "ADMIN_GRANT_ONLY", reason: "Done" });
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/admin/accounts/acc_1/subscription/revoke"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer admin-jwt-123" }),
      }),
    );

    await getAdminAccountSubscriptionsAction("acc_1");
    await grantAdminAccountProAction("acc_1", { days: 7 });
    expect(mockFetch).toHaveBeenCalledTimes(4);
  });
});
