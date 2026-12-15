"use server";

import { cookies } from "next/headers";
import { apiClient } from "@/lib/api-client";
import { getSignedClientContextHeaders } from "@/lib/client-identity";
import type {
  ApiResponse,
  PlayerPreviewResponse,
  PlayerStatusResponse,
  PlayerEnrollResponse,
  PlayerReleaseSlotResponse,
  SlotQuotaSummary,
  PlayerHeartbeatResponse,
  PlayerRunNowResponse,
  PlayerSettingsResponse,
} from "@/types/api";

const ACTIVE_UID_COOKIE = "tophub_active_uid";

function sanitizeKnownUids(uids?: readonly string[]): string[] | undefined {
  if (!uids || uids.length === 0) return undefined;
  const clean = Array.from(new Set(uids.map((u) => u.trim()).filter((u) => /^\d{10,20}$/.test(u)))).slice(0, 20);
  return clean.length > 0 ? clean : undefined;
}

/**
 * Tra cứu thông tin người chơi công khai theo UID (kiểm tra tồn tại và trạng thái kích hoạt bot)
 */
export async function previewPlayerAction(
  uid: string,
  knownUids?: string[]
): Promise<ApiResponse<PlayerPreviewResponse>> {
  const cleanUid = uid.trim();
  if (!cleanUid || !/^\d{10,20}$/.test(cleanUid)) {
    return {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Vui lòng nhập UID game hợp lệ (10 đến 20 chữ số)",
      },
    };
  }

  const cleanKnown = sanitizeKnownUids(knownUids);
  const headers = await getSignedClientContextHeaders();
  if (!cleanKnown && !headers) {
    return apiClient.previewPlayer(cleanUid);
  }
  return apiClient.previewPlayer(cleanUid, {
    ...(cleanKnown ? { knownUids: cleanKnown } : {}),
    ...(headers ? { headers } : {}),
  });
}

/**
 * Kiểm tra hạn mức slot miễn phí (2 UID/người) và cooldown đổi slot
 */
export async function getSlotQuotaAction(
  knownUids?: string[]
): Promise<ApiResponse<SlotQuotaSummary>> {
  const cleanKnown = sanitizeKnownUids(knownUids);
  const headers = await getSignedClientContextHeaders();
  if (!cleanKnown && !headers) {
    return apiClient.getPlayerSlotQuota();
  }
  return apiClient.getPlayerSlotQuota({
    ...(cleanKnown ? { knownUids: cleanKnown } : {}),
    ...(headers ? { headers } : {}),
  });
}

/**
 * Lấy trạng thái hoạt động của bot cho UID (thời hạn, auto-redeem, check-in, lịch sử giftcode)
 */
export async function getPlayerStatusAction(uid: string): Promise<ApiResponse<PlayerStatusResponse>> {
  const cleanUid = uid.trim();
  if (!cleanUid || !/^\d{10,20}$/.test(cleanUid)) {
    return {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Vui lòng nhập UID game hợp lệ (10 đến 20 chữ số)",
      },
    };
  }

  return apiClient.getPlayerStatus(cleanUid);
}

/**
 * Kích hoạt đăng ký bot tự động cho UID
 */
export async function enrollPlayerAction(
  uid: string,
  knownSavedUids?: string[]
): Promise<ApiResponse<PlayerEnrollResponse>> {
  const cleanUid = uid.trim();
  if (!cleanUid || !/^\d{10,20}$/.test(cleanUid)) {
    return {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Vui lòng nhập UID game hợp lệ (10 đến 20 chữ số)",
      },
    };
  }

  const cleanKnown = sanitizeKnownUids(knownSavedUids);
  const headers = await getSignedClientContextHeaders();
  const res =
    !cleanKnown && !headers
      ? await apiClient.enrollPlayer(cleanUid)
      : await apiClient.enrollPlayer(cleanUid, {
          ...(cleanKnown ? { knownSavedUids: cleanKnown } : {}),
          ...(headers ? { headers } : {}),
        });
  if (res.success && res.data) {
    // Tự động set active cookie khi enroll thành công
    const cookieStore = cookies();
    cookieStore.set(ACTIVE_UID_COOKIE, cleanUid, {
      path: "/",
      maxAge: 90 * 86400, // 90 ngày
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  }

  return res;
}

/**
 * Ngừng Bot & nhường 1 slot miễn phí để đăng ký UID mới (cooldown 7 ngày)
 */
export async function releaseSlotAction(
  uid: string,
  knownSavedUids?: string[]
): Promise<ApiResponse<PlayerReleaseSlotResponse>> {
  const cleanUid = uid.trim();
  if (!cleanUid || !/^\d{10,20}$/.test(cleanUid)) {
    return {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Vui lòng nhập UID game hợp lệ (10 đến 20 chữ số)",
      },
    };
  }

  const cleanKnown = sanitizeKnownUids(knownSavedUids);
  if (process.env.AUTH_SECRET?.trim()) {
    try {
      const activeUid = cookies().get(ACTIVE_UID_COOKIE)?.value?.trim();
      const isRecognized = activeUid === cleanUid || Boolean(cleanKnown?.includes(cleanUid));
      if (!isRecognized) {
        return {
          success: false,
          error: {
            code: "FORBIDDEN",
            message: "Không thể ngừng Bot cho UID không thuộc danh sách đã lưu trên phiên này.",
          },
        };
      }
    } catch {
      // Allow direct server invocation in isolated unit environments without Next cookies() context
    }
  }

  const headers = await getSignedClientContextHeaders();
  return apiClient.releasePlayerSlot(cleanUid, {
    ...(cleanKnown ? { knownSavedUids: cleanKnown } : {}),
    ...(headers ? { headers } : {}),
  });
}

/**
 * Kích hoạt chạy bot tức thì (Run Now)
 */
export async function triggerRunNowAction(uid: string): Promise<ApiResponse<PlayerRunNowResponse>> {
  const cleanUid = uid.trim();
  if (!cleanUid || !/^\d{10,20}$/.test(cleanUid)) {
    return {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Vui lòng nhập UID game hợp lệ (10 đến 20 chữ số)",
      },
    };
  }

  return apiClient.triggerRunNow(cleanUid);
}

/**
 * Cập nhật cấu hình tính năng bot (auto_redeem, auto_checkin)
 */
export async function updatePlayerSettingsAction(
  uid: string,
  settings: { auto_redeem?: boolean; auto_checkin?: boolean }
): Promise<ApiResponse<PlayerSettingsResponse>> {
  const cleanUid = uid.trim();
  if (!cleanUid || !/^\d{10,20}$/.test(cleanUid)) {
    return {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Vui lòng nhập UID game hợp lệ (10 đến 20 chữ số)",
      },
    };
  }

  const headers = await getSignedClientContextHeaders();
  return headers
    ? apiClient.updatePlayerSettings(cleanUid, settings, headers)
    : apiClient.updatePlayerSettings(cleanUid, settings);
}

/**
 * Đặt hoặc xóa UID đang kích hoạt trên thiết bị (Cookie)
 */
export async function setActiveUidCookieAction(uid: string | null): Promise<{ success: boolean }> {
  const cookieStore = cookies();
  if (uid) {
    cookieStore.set(ACTIVE_UID_COOKIE, uid.trim(), {
      path: "/",
      maxAge: 90 * 86400,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  } else {
    cookieStore.delete(ACTIVE_UID_COOKIE);
  }
  return { success: true };
}

/**
 * Đọc UID đang kích hoạt trên thiết bị (Server Component)
 */
export async function getActiveUidCookieAction(): Promise<string | null> {
  const cookieStore = cookies();
  return cookieStore.get(ACTIVE_UID_COOKIE)?.value || null;
}

/**
 * Gửi Keep-Alive heartbeat làm mới năng lượng Bot +7 ngày cho UID
 */
export async function touchPlayerKeepAliveAction(
  uid: string
): Promise<ApiResponse<PlayerHeartbeatResponse>> {
  const cleanUid = uid.trim();
  if (!cleanUid || !/^\d{10,20}$/.test(cleanUid)) {
    return {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Vui lòng nhập UID game hợp lệ (10 đến 20 chữ số)",
      },
    };
  }

  const headers = await getSignedClientContextHeaders();
  return headers
    ? apiClient.touchPlayerKeepAlive(cleanUid, headers)
    : apiClient.touchPlayerKeepAlive(cleanUid);
}
