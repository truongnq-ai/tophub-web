import type {
  ApiResponse,
  PublicGiftcodesResponse,
  UserProfileResponse,
  GameAccountItem,
  PlanItem,
  CheckoutResponse,
  PlayerPreviewResponse,
  PlayerStatusResponse,
  PlayerEnrollResponse,
  PlayerReleaseSlotResponse,
  SlotQuotaSummary,
  PlayerHeartbeatResponse,
  PlayerRunNowResponse,
  PlayerSettingsResponse,
  AdminLoginResponse,
  AdminAccountItem,
  AdminGiftCodeItem,
  AdminVerifyGiftcodeResponse,
  AdminGiftcodeReceiverItem,
  AdminRedemptionItem,
  AdminCheckinItem,
  AdminRetryResponse,
  AdminWeeklyTimelineItem,
  AdminAccountCheckinHistory,
  AdminAccountTodayCheckinResult,
  AdminAccountPaymentsResponse,
  AdminAccountsListResponse,
  AdminGiftcodesListResponse,
  AdminGiftcodeReceiversListResponse,
  AdminRedemptionsListResponse,
  AdminCheckinsListResponse,
  CommentIntentTag,
  CommentStatus,
  PublicCommentItem,
  PublicCommentsListResponse,
  AdminCommentItem,
  AdminCommentsListResponse,
  AdminBannedWordsResponse,
  AdminWhaleAnalyticsResponse,
  AdminPaymentSyncJobState,
  AdminSystemParamItem,
  AdminSystemParamsListResponse,
  AdminProxyItem,
  AdminProxySettings,
  AdminProxiesListResponse,
  AdminProxyCreateResult,
  AdminProxyTestResult,
  AdminRecoveryReplayResult,
  AdminAnnouncementItem,
  PublicAnnouncementsListResponse,
  AdminAnnouncementsListResponse,
  AdminCreateAnnouncementInput,
  AdminUpdateAnnouncementInput,
  SubscriptionSourceType,
  AdminSubscriptionItem,
  AdminSubscriptionsSummary,
  AdminSubscriptionsListResponse,
  AdminAccountSubscriptionsResponse,
  AdminGrantProInput,
  AdminGrantProSuccessItem,
  AdminGrantProBulkResponse,
  AdminRevokeProInput,
  AdminRevokeProResponse,
  SystemHealthStatus,
  GuideSortOption,
  PublicGuideTopicsResponse,
  PublicGuideTopicPostsResponse,
  PublicGuidePostDetailResponse,
  GuidesSitemapResponse,
  AdminGuideTopicItem,
  AdminGuidePostItem,
  AdminGuidePostsListResponse,
  AdminCreateGuideTopicInput,
  AdminUpdateGuideTopicInput,
  AdminCreateGuidePostInput,
  AdminUpdateGuidePostInput,
} from "@/types/api";


const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://tophub.eagent.vn";

async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const url = `${BASE_URL}${endpoint}`;
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
    if (typeof res.text === "function") {
      const rawText = await res.text();
      try {
        const parsed = rawText ? JSON.parse(rawText) : {};
        if (parsed && typeof parsed === "object") {
          return parsed as ApiResponse<T>;
        }
      } catch {
        // Non-JSON response body (e.g., plain text "404 Not Found" or HTML 502)
      }
      return {
        success: false,
        error: {
          code: `HTTP_${res.status || 500}`,
          message:
            res.status === 404
              ? `Không tìm thấy API endpoint (${endpoint}) trên máy chủ (HTTP 404).`
              : `Máy chủ API trả về phản hồi không phải JSON (HTTP ${res.status || 500}).`,
        },
      };
    }
    const data = await res.json();
    return data as ApiResponse<T>;
  } catch (err: any) {
    return {
      success: false,
      error: {
        code: "NETWORK_ERROR",
        message: err?.message || "Failed to communicate with API server",
      },
    };
  }
}

export const apiClient = {
  // Public Endpoints
  getHealth: async (): Promise<ApiResponse<SystemHealthStatus>> => {
    try {
      const res = await fetch(`${BASE_URL}/health`, {
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
      });
      const parsed = (await res.json()) as Partial<SystemHealthStatus>;
      if (typeof parsed?.db === "boolean" && typeof parsed?.bot === "boolean") {
        return {
          success: true,
          data: {
            status: parsed.status === "ok" ? "ok" : "error",
            db: parsed.db,
            bot: parsed.bot,
            uptime: parsed.uptime,
            timestamp: parsed.timestamp,
          },
        };
      }
      return {
        success: false,
        error: { code: `HTTP_${res.status || 500}`, message: "Phản hồi /health không hợp lệ" },
      };
    } catch (err: unknown) {
      return {
        success: false,
        error: {
          code: "NETWORK_ERROR",
          message: err instanceof Error ? err.message : "Không thể kết nối /health",
        },
      };
    }
  },

  getPublicGiftcodes: (page = 1, limit = 20) =>
    apiFetch<PublicGiftcodesResponse>(`/api/v1/giftcodes/public?page=${page}&limit=${limit}`, {
      next: { revalidate: 60 },
    }),

  getPlans: () =>
    apiFetch<PlanItem[]>("/api/v1/plans", {
      next: { revalidate: 300 },
    }),

  previewPlayer: (
    uid: string,
    options?: { knownUids?: string[]; headers?: Record<string, string> }
  ) => {
    const params = new URLSearchParams({ uid });
    if (options?.knownUids && options.knownUids.length > 0) {
      params.set("known_uids", options.knownUids.join(","));
    }
    return apiFetch<PlayerPreviewResponse>(
      `/api/v1/players/preview?${params.toString()}`,
      options?.headers ? { headers: options.headers, cache: "no-store" } : undefined
    );
  },

  getPlayerSlotQuota: (
    options?: { knownUids?: string[]; headers?: Record<string, string> }
  ) => {
    const params = new URLSearchParams();
    if (options?.knownUids && options.knownUids.length > 0) {
      params.set("known_uids", options.knownUids.join(","));
    }
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiFetch<SlotQuotaSummary>(`/api/v1/players/slot-quota${qs}`, {
      ...(options?.headers ? { headers: options.headers } : {}),
      cache: "no-store",
    });
  },

  getPlayerStatus: (uid: string) =>
    apiFetch<PlayerStatusResponse>(`/api/v1/players/status?uid=${encodeURIComponent(uid)}`, {
      cache: "no-store",
    }),

  enrollPlayer: (
    uid: string,
    options?: { knownSavedUids?: string[]; headers?: Record<string, string> }
  ) =>
    apiFetch<PlayerEnrollResponse>("/api/v1/players/enroll", {
      method: "POST",
      ...(options?.headers ? { headers: options.headers } : {}),
      body: JSON.stringify(
        options?.knownSavedUids && options.knownSavedUids.length > 0
          ? { uid, known_saved_uids: options.knownSavedUids }
          : { uid }
      ),
    }),

  releasePlayerSlot: (
    uid: string,
    options?: { knownSavedUids?: string[]; headers?: Record<string, string> }
  ) =>
    apiFetch<PlayerReleaseSlotResponse>("/api/v1/players/release-slot", {
      method: "POST",
      ...(options?.headers ? { headers: options.headers } : {}),
      body: JSON.stringify(
        options?.knownSavedUids && options.knownSavedUids.length > 0
          ? { uid, known_saved_uids: options.knownSavedUids }
          : { uid }
      ),
    }),

  triggerRunNow: (uid: string) =>
    apiFetch<PlayerRunNowResponse>("/api/v1/players/run-now", {
      method: "POST",
      body: JSON.stringify({ uid }),
    }),

  updatePlayerSettings: (
    uid: string,
    settings: { auto_redeem?: boolean; auto_checkin?: boolean },
    headers?: Record<string, string>
  ) =>
    apiFetch<PlayerSettingsResponse>("/api/v1/players/settings", {
      method: "PATCH",
      ...(headers ? { headers } : {}),
      body: JSON.stringify({ uid, ...settings }),
    }),

  touchPlayerKeepAlive: (uid: string, headers?: Record<string, string>) =>
    apiFetch<PlayerHeartbeatResponse>("/api/v1/players/heartbeat", {
      method: "POST",
      ...(headers ? { headers } : {}),
      body: JSON.stringify({ uid }),
      cache: "no-store",
    }),

  createPublicCheckout: (uid: string, planPriceId: string) =>
    apiFetch<CheckoutResponse>("/api/v1/billing/checkout", {
      method: "POST",
      body: JSON.stringify({ uid, plan_price_id: planPriceId }),
    }),

  // Admin Endpoints
  adminLogin: (username: string, password: string) =>
    apiFetch<AdminLoginResponse>("/api/v1/admin/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),

  getAdminAccounts: (
    token: string,
    query?: {
      page?: number;
      limit?: number;
      search?: string;
      plan?: string;
      server_id?: string;
      country?: string;
      spender_tier?: string;
      token_status?: string;
      activity_status?: string;
      sort_by?: string;
    }
  ) => {
    const params = new URLSearchParams();
    if (query?.page) params.set("page", String(query.page));
    if (query?.limit) params.set("limit", String(query.limit));
    if (query?.search) params.set("search", query.search);
    if (query?.plan) params.set("plan", query.plan);
    if (query?.server_id) params.set("server_id", query.server_id);
    if (query?.country) params.set("country", query.country);
    if (query?.spender_tier) params.set("spender_tier", query.spender_tier);
    if (query?.token_status) params.set("token_status", query.token_status);
    if (query?.activity_status) params.set("activity_status", query.activity_status);
    if (query?.sort_by) params.set("sort_by", query.sort_by);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiFetch<AdminAccountsListResponse | AdminAccountItem[]>(
      `/api/v1/admin/accounts${qs}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    );
  },

  updateAdminAccount: (
    token: string,
    accountId: string,
    data: { auto_redeem?: boolean; auto_checkin?: boolean }
  ) =>
    apiFetch<AdminAccountItem>(`/api/v1/admin/accounts/${accountId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    }),

  getAdminGiftcodes: (
    token: string,
    query?: { status?: string; search?: string; page?: number; limit?: number }
  ) => {
    const params = new URLSearchParams();
    if (query?.status) params.set("status", query.status);
    if (query?.search) params.set("search", query.search);
    if (query?.page) params.set("page", String(query.page));
    if (query?.limit) params.set("limit", String(query.limit));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiFetch<AdminGiftcodesListResponse | AdminGiftCodeItem[]>(`/api/v1/admin/giftcodes${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  },

  createAdminGiftcode: (
    token: string,
    data: {
      code: string;
      source?: string;
      valid_to?: string | null;
      rewards?: string;
      is_public?: boolean;
    }
  ) =>
    apiFetch<AdminGiftCodeItem>("/api/v1/admin/giftcodes", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    }),

  updateAdminGiftcode: (
    token: string,
    id: string,
    data: {
      code?: string;
      source?: string;
      status?: "VALID" | "EXPIRED" | "PENDING_VALIDATION";
      valid_to?: string | null;
      rewards?: string;
      is_public?: boolean;
      trigger_auto_redeem?: boolean;
    }
  ) =>
    apiFetch<AdminGiftCodeItem>(`/api/v1/admin/giftcodes/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    }),

  verifyAdminGiftcode: (token: string, id: string) =>
    apiFetch<AdminVerifyGiftcodeResponse>(`/api/v1/admin/giftcodes/${encodeURIComponent(id)}/verify`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }),

  getAdminGiftcodeReceivers: (
    token: string,
    code: string,
    query?: { page?: number; limit?: number; search?: string; status?: string }
  ) => {
    const params = new URLSearchParams();
    if (query?.page) params.set("page", String(query.page));
    if (query?.limit) params.set("limit", String(query.limit));
    if (query?.search) params.set("search", query.search);
    if (query?.status) params.set("status", query.status);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiFetch<AdminGiftcodeReceiversListResponse | AdminGiftcodeReceiverItem[]>(
      `/api/v1/admin/giftcodes/${encodeURIComponent(code)}/receivers${qs}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    );
  },

  getAdminRedemptions: (
    token: string,
    query?: { status?: string; code?: string; search?: string; page?: number; limit?: number }
  ) => {
    const params = new URLSearchParams();
    if (query?.status) params.set("status", query.status);
    if (query?.code) params.set("code", query.code);
    if (query?.search) params.set("search", query.search);
    if (query?.page) params.set("page", String(query.page));
    if (query?.limit) params.set("limit", String(query.limit));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiFetch<AdminRedemptionsListResponse | AdminRedemptionItem[]>(`/api/v1/admin/redemptions${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  },

  retryAdminRedemption: (token: string, id: string) =>
    apiFetch<{ id: string; status: string; api_message?: string; queued?: boolean }>(
      `/api/v1/admin/redemptions/${id}/retry`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  retryAllAdminRedemptions: (token: string, giftCode?: string) =>
    apiFetch<AdminRetryResponse>("/api/v1/admin/redemptions/retry-all", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ gift_code: giftCode }),
    }),

  getAdminCheckins: (
    token: string,
    query?: { status?: string; game_day?: string; search?: string; page?: number; limit?: number }
  ) => {
    const params = new URLSearchParams();
    if (query?.status) params.set("status", query.status);
    if (query?.game_day) params.set("game_day", query.game_day);
    if (query?.search) params.set("search", query.search);
    if (query?.page) params.set("page", String(query.page));
    if (query?.limit) params.set("limit", String(query.limit));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiFetch<AdminCheckinsListResponse | AdminCheckinItem[]>(`/api/v1/admin/checkins${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  },

  retryAdminCheckin: (token: string, id: string) =>
    apiFetch<{ id: string; status: string; api_message?: string }>(`/api/v1/admin/checkins/${id}/retry`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }),

  retryAllAdminCheckins: (token: string, gameDay?: string) =>
    apiFetch<AdminRetryResponse>("/api/v1/admin/checkins/retry-all", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ game_day: gameDay }),
    }),

  getAdminAccountRedemptions: (
    token: string,
    accountId: string,
    query?: { status?: string; code?: string; search?: string; page?: number; limit?: number }
  ) => {
    const params = new URLSearchParams();
    params.set("account_id", accountId);
    if (query?.status) params.set("status", query.status);
    if (query?.code) params.set("code", query.code);
    if (query?.search) params.set("search", query.search);
    if (query?.page) params.set("page", String(query.page));
    if (query?.limit) params.set("limit", String(query.limit));
    return apiFetch<AdminRedemptionsListResponse | AdminRedemptionItem[]>(
      `/api/v1/admin/redemptions?${params.toString()}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    );
  },

  getAdminAccountCheckins: (
    token: string,
    accountId: string,
    weeks = 2
  ) =>
    apiFetch<AdminAccountCheckinHistory>(`/api/v1/admin/accounts/${accountId}/checkins?weeks=${weeks}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),

  retryAdminAccountTodayCheckin: (token: string, accountId: string) =>
    apiFetch<AdminAccountTodayCheckinResult>(
      `/api/v1/admin/accounts/${encodeURIComponent(accountId)}/checkins/retry-today`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  getAdminAccountPayments: (
    token: string,
    accountId: string,
    query?: {
      page?: number;
      limit?: number;
      channel?: string;
      method?: string;
      search?: string;
      refresh?: boolean;
    }
  ) => {
    const params = new URLSearchParams();
    if (query?.page) params.set("page", String(query.page));
    if (query?.limit) params.set("limit", String(query.limit));
    if (query?.channel) params.set("channel", query.channel);
    if (query?.method) params.set("method", query.method);
    if (query?.search) params.set("search", query.search);
    if (query?.refresh) params.set("refresh", "true");
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiFetch<AdminAccountPaymentsResponse>(
      `/api/v1/admin/accounts/${encodeURIComponent(accountId)}/payments${qs}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    );
  },

  getAdminWhaleAnalytics: (
    token: string,
    query?: {
      country?: string;
      server_id?: string;
      spender_tier?: string;
      tier?: string;
      activity_status?: string;
      activity?: string;
      channel?: string;
      search?: string;
      page?: number;
      limit?: number;
      sort_by?: string;
    }
  ) => {
    const params = new URLSearchParams();
    if (query?.country) params.set("country", query.country);
    if (query?.server_id) params.set("server_id", query.server_id);
    if (query?.spender_tier || query?.tier) {
      params.set("spender_tier", (query.spender_tier || query.tier)!);
    }
    if (query?.activity_status || query?.activity) {
      params.set("activity_status", (query.activity_status || query.activity)!);
    }
    if (query?.channel) params.set("channel", query.channel);
    if (query?.search) params.set("search", query.search);
    if (query?.page) params.set("page", String(query.page));
    if (query?.limit) params.set("limit", String(query.limit));
    if (query?.sort_by) params.set("sort_by", query.sort_by);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiFetch<AdminWhaleAnalyticsResponse>(
      `/api/v1/admin/payments/analytics${qs}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    );
  },

  triggerAdminPaymentsSyncAll: (token: string) =>
    apiFetch<AdminPaymentSyncJobState>("/api/v1/admin/payments/sync-all", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }),

  getAdminPaymentsSyncStatus: (token: string) =>
    apiFetch<AdminPaymentSyncJobState>("/api/v1/admin/payments/sync-status", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),

  getAdminSystemParams: (
    token: string,
    query?: { group?: string; status?: string; search?: string }
  ) => {
    const params = new URLSearchParams();
    if (query?.group) params.set("group", query.group);
    if (query?.status) params.set("status", query.status);
    if (query?.search) params.set("search", query.search);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiFetch<AdminSystemParamsListResponse>(
      `/api/v1/admin/system-params${qs}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    );
  },

  createAdminSystemParam: (
    token: string,
    payload: {
      group: string;
      code: string;
      value: string;
      description?: string | null;
      status?: "ACTIVE" | "INACTIVE";
    }
  ) =>
    apiFetch<AdminSystemParamItem>("/api/v1/admin/system-params", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  updateAdminSystemParam: (
    token: string,
    id: string,
    payload: {
      group?: string;
      code?: string;
      value?: string;
      description?: string | null;
      status?: "ACTIVE" | "INACTIVE";
    }
  ) =>
    apiFetch<AdminSystemParamItem>(
      `/api/v1/admin/system-params/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }
    ),

  deleteAdminSystemParam: (token: string, id: string) =>
    apiFetch<AdminSystemParamItem>(
      `/api/v1/admin/system-params/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  getAdminProxies: (token: string) =>
    apiFetch<AdminProxiesListResponse>("/api/v1/admin/proxies", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),

  createAdminProxies: (
    token: string,
    payload: { raw: string; label?: string; expires_at?: string | null }
  ) =>
    apiFetch<AdminProxyCreateResult>("/api/v1/admin/proxies", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  updateAdminProxy: (
    token: string,
    id: string,
    payload: { enabled?: boolean; label?: string | null; expires_at?: string | null }
  ) =>
    apiFetch<AdminProxyItem>(
      `/api/v1/admin/proxies/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }
    ),

  deleteAdminProxy: (token: string, id: string) =>
    apiFetch<{ id: string }>(
      `/api/v1/admin/proxies/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  testAdminProxy: (token: string, id: string) =>
    apiFetch<AdminProxyTestResult>(
      `/api/v1/admin/proxies/${encodeURIComponent(id)}/test`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  updateAdminProxySettings: (
    token: string,
    payload: Partial<AdminProxySettings>
  ) =>
    apiFetch<AdminProxySettings>("/api/v1/admin/proxies/settings", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  replayAdminFailedRecords: (
    token: string,
    payload: { dry_run: boolean }
  ) =>
    apiFetch<AdminRecoveryReplayResult>("/api/v1/admin/recovery/replay", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  getAdminWeeklyTimeline: (token: string) =>
    apiFetch<AdminWeeklyTimelineItem[]>("/api/v1/admin/checkins/weekly-timeline", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),


  // Authenticated Endpoints (Requires Bearer token)
  getUserProfile: (token: string) =>
    apiFetch<UserProfileResponse>("/api/v1/users/me", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),

  getUserAccounts: (token: string) =>
    apiFetch<GameAccountItem[]>("/api/v1/users/me/accounts", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),

  linkGameAccount: (token: string, uid: string) =>
    apiFetch<GameAccountItem>("/api/v1/users/me/accounts", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ uid }),
    }),

  updateGameAccount: (
    token: string,
    accountId: string,
    data: { auto_redeem?: boolean; auto_checkin?: boolean }
  ) =>
    apiFetch<GameAccountItem>(`/api/v1/users/me/accounts/${accountId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    }),

  unlinkGameAccount: (token: string, accountId: string) =>
    apiFetch<{ message: string }>(`/api/v1/users/me/accounts/${accountId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }),

  createCheckout: (token: string, planPriceId: string) =>
    apiFetch<CheckoutResponse>("/api/v1/billing/checkout", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ plan_price_id: planPriceId }),
    }),

  // Guide Comments Public Endpoints
  getPublicComments: (params: {
    page_key: string;
    sort?: "newest" | "most_helpful";
    viewer_uid?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    qs.set("page_key", params.page_key);
    if (params.sort) qs.set("sort", params.sort);
    if (params.viewer_uid) qs.set("viewer_uid", params.viewer_uid);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return apiFetch<PublicCommentsListResponse>(`/api/v1/comments?${qs.toString()}`, {
      cache: "no-store",
    });
  },

  createPublicComment: (data: {
    page_key: string;
    uid: string;
    content: string;
    intent_tag?: CommentIntentTag;
    parent_id?: string | null;
    reply_to_comment_id?: string | null;
  }) =>
    apiFetch<PublicCommentItem>("/api/v1/comments", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  toggleCommentLike: (commentId: string, uid: string) =>
    apiFetch<{ id: string; viewer_has_liked: boolean; helpful_count: number }>(
      `/api/v1/comments/${encodeURIComponent(commentId)}/like`,
      {
        method: "POST",
        body: JSON.stringify({ uid }),
      }
    ),

  deleteOwnComment: (commentId: string, uid: string) =>
    apiFetch<{ id: string; status: string }>(
      `/api/v1/comments/${encodeURIComponent(commentId)}`,
      {
        method: "DELETE",
        body: JSON.stringify({ uid }),
      }
    ),

  // Guide Comments Admin Moderation Endpoints
  getAdminComments: (
    token: string,
    query?: {
      status?: string;
      page_key?: string;
      search?: string;
      page?: number;
      limit?: number;
    }
  ) => {
    const qs = new URLSearchParams();
    if (query?.status) qs.set("status", query.status);
    if (query?.page_key) qs.set("page_key", query.page_key);
    if (query?.search) qs.set("search", query.search);
    if (query?.page) qs.set("page", String(query.page));
    if (query?.limit) qs.set("limit", String(query.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<AdminCommentsListResponse>(`/api/v1/admin/comments${suffix}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  },

  updateAdminComment: (
    token: string,
    id: string,
    data: { status?: CommentStatus; is_pinned?: boolean }
  ) =>
    apiFetch<{ id: string; status: CommentStatus; is_pinned: boolean }>(
      `/api/v1/admin/comments/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      }
    ),

  replyAdminComment: (
    token: string,
    data: {
      page_key: string;
      content: string;
      parent_id?: string | null;
      reply_to_comment_id?: string | null;
      is_pinned?: boolean;
    }
  ) =>
    apiFetch<AdminCommentItem>("/api/v1/admin/comments/reply", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    }),

  getAdminBannedWords: (token: string) =>
    apiFetch<AdminBannedWordsResponse>("/api/v1/admin/comments/banned-words", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),

  updateAdminBannedWords: (token: string, words: string[]) =>
    apiFetch<{ custom_words: string[] }>("/api/v1/admin/comments/banned-words", {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ words }),
    }),

  // System Announcements Public & Admin Endpoints
  getPublicAnnouncements: () =>
    apiFetch<PublicAnnouncementsListResponse>("/api/v1/announcements/public", {
      cache: "no-store",
    }),

  getAdminAnnouncements: (token: string) =>
    apiFetch<AdminAnnouncementsListResponse>("/api/v1/admin/announcements", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),

  createAdminAnnouncement: (
    token: string,
    payload: AdminCreateAnnouncementInput
  ) =>
    apiFetch<AdminAnnouncementItem>("/api/v1/admin/announcements", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  updateAdminAnnouncement: (
    token: string,
    id: string,
    payload: AdminUpdateAnnouncementInput
  ) =>
    apiFetch<AdminAnnouncementItem>(
      `/api/v1/admin/announcements/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }
    ),

  deleteAdminAnnouncement: (token: string, id: string) =>
    apiFetch<{ id: string }>(
      `/api/v1/admin/announcements/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  reorderAdminAnnouncements: (token: string, ids: string[]) =>
    apiFetch<{ items: AdminAnnouncementItem[] }>(
      "/api/v1/admin/announcements/reorder",
      {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ids }),
      }
    ),

  resetAdminAnnouncements: (token: string) =>
    apiFetch<{ items: AdminAnnouncementItem[] }>(
      "/api/v1/admin/announcements/reset",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  // Admin Subscriptions (PRO Grant / Extend / Revoke)
  getAdminSubscriptions: (
    token: string,
    query?: {
      page?: number;
      limit?: number;
      search?: string;
      status?: string;
      source?: string;
    }
  ) => {
    const params = new URLSearchParams();
    if (query?.page) params.set("page", String(query.page));
    if (query?.limit) params.set("limit", String(query.limit));
    if (query?.search) params.set("search", query.search);
    if (query?.status) params.set("status", query.status);
    if (query?.source) params.set("source", query.source);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiFetch<AdminSubscriptionsListResponse>(
      `/api/v1/admin/subscriptions${qs}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    );
  },

  grantAdminPro: (token: string, payload: AdminGrantProInput) =>
    apiFetch<AdminGrantProBulkResponse>("/api/v1/admin/subscriptions/grant", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  getAdminAccountSubscriptions: (token: string, accountId: string) =>
    apiFetch<AdminAccountSubscriptionsResponse>(
      `/api/v1/admin/accounts/${encodeURIComponent(accountId)}/subscriptions`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    ),

  grantAdminAccountPro: (
    token: string,
    accountId: string,
    payload: Omit<AdminGrantProInput, "uids">
  ) =>
    apiFetch<AdminGrantProSuccessItem>(
      `/api/v1/admin/accounts/${encodeURIComponent(accountId)}/subscription/grant`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }
    ),

  revokeAdminAccountPro: (
    token: string,
    accountId: string,
    payload: AdminRevokeProInput
  ) =>
    apiFetch<AdminRevokeProResponse>(
      `/api/v1/admin/accounts/${encodeURIComponent(accountId)}/subscription/revoke`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }
    ),

  // Dynamic Guides Public & Admin Endpoints
  getPublicGuideTopics: (params?: {
    sort?: GuideSortOption;
    limit?: number;
    search?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.sort) qs.set("sort", params.sort);
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.search) qs.set("search", params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<PublicGuideTopicsResponse>(`/api/v1/guides/topics${suffix}`, {
      next: { revalidate: 60, tags: ["guides"] },
    } as RequestInit);
  },

  getPublicGuideTopicPosts: (
    topicSlug: string,
    params?: {
      sort?: GuideSortOption;
      page?: number;
      limit?: number;
      q?: string;
    }
  ) => {
    const qs = new URLSearchParams();
    if (params?.sort) qs.set("sort", params.sort);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.q) qs.set("q", params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<PublicGuideTopicPostsResponse>(
      `/api/v1/guides/topics/${encodeURIComponent(topicSlug)}/posts${suffix}`,
      {
        next: { revalidate: 60, tags: ["guides"] },
      } as RequestInit
    );
  },

  getPublicGuidePostDetail: (
    topicSlug: string,
    postSlug: string,
    viewerUid?: string
  ) => {
    const qs = viewerUid ? `?viewer_uid=${encodeURIComponent(viewerUid)}` : "";
    return apiFetch<PublicGuidePostDetailResponse>(
      `/api/v1/guides/posts/${encodeURIComponent(topicSlug)}/${encodeURIComponent(postSlug)}${qs}`,
      {
        cache: "no-store",
      }
    );
  },

  recordGuidePostView: (
    postId: string,
    clientHeaders?: Record<string, string>
  ) =>
    apiFetch<{ view_count: number; counted: boolean }>(
      `/api/v1/guides/posts/${encodeURIComponent(postId)}/view`,
      {
        method: "POST",
        headers: clientHeaders ?? {},
        cache: "no-store",
      }
    ),

  toggleGuidePostLike: (postId: string, uid: string) =>
    apiFetch<{ liked: boolean; like_count: number }>(
      `/api/v1/guides/posts/${encodeURIComponent(postId)}/like`,
      {
        method: "POST",
        body: JSON.stringify({ uid }),
        cache: "no-store",
      }
    ),

  getGuidesSitemap: () =>
    apiFetch<GuidesSitemapResponse>("/api/v1/guides/sitemap", {
      next: { revalidate: 3600, tags: ["guides"] },
    } as RequestInit),

  getAdminGuideTopics: (token: string) =>
    apiFetch<{ items: AdminGuideTopicItem[] }>("/api/v1/admin/guides/topics", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }),

  createAdminGuideTopic: (token: string, payload: AdminCreateGuideTopicInput) =>
    apiFetch<AdminGuideTopicItem>("/api/v1/admin/guides/topics", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  updateAdminGuideTopic: (
    token: string,
    id: string,
    payload: AdminUpdateGuideTopicInput
  ) =>
    apiFetch<AdminGuideTopicItem>(
      `/api/v1/admin/guides/topics/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }
    ),

  reorderAdminGuideTopics: (token: string, ids: string[]) =>
    apiFetch<{ items: AdminGuideTopicItem[] }>(
      "/api/v1/admin/guides/topics/reorder",
      {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ids }),
      }
    ),

  deleteAdminGuideTopic: (token: string, id: string) =>
    apiFetch<{ id: string }>(
      `/api/v1/admin/guides/topics/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  getAdminGuidePosts: (
    token: string,
    query?: {
      topic_id?: string;
      status?: string;
      search?: string;
      page?: number;
      limit?: number;
    }
  ) => {
    const qs = new URLSearchParams();
    if (query?.topic_id) qs.set("topic_id", query.topic_id);
    if (query?.status) qs.set("status", query.status);
    if (query?.search) qs.set("search", query.search);
    if (query?.page) qs.set("page", String(query.page));
    if (query?.limit) qs.set("limit", String(query.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<AdminGuidePostsListResponse>(
      `/api/v1/admin/guides/posts${suffix}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    );
  },

  getAdminGuidePostById: (token: string, id: string) =>
    apiFetch<AdminGuidePostItem>(
      `/api/v1/admin/guides/posts/${encodeURIComponent(id)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    ),

  createAdminGuidePost: (token: string, payload: AdminCreateGuidePostInput) =>
    apiFetch<AdminGuidePostItem>("/api/v1/admin/guides/posts", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  updateAdminGuidePost: (
    token: string,
    id: string,
    payload: AdminUpdateGuidePostInput
  ) =>
    apiFetch<AdminGuidePostItem>(
      `/api/v1/admin/guides/posts/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }
    ),

  deleteAdminGuidePost: (token: string, id: string) =>
    apiFetch<{ id: string }>(
      `/api/v1/admin/guides/posts/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    ),
};
