"use server";

import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { apiClient } from "@/lib/api-client";
import type {
  AdminCreateGuidePostInput,
  AdminCreateGuideTopicInput,
  AdminGuidePostItem,
  AdminGuidePostsListResponse,
  AdminGuideTopicItem,
  AdminUpdateGuidePostInput,
  AdminUpdateGuideTopicInput,
  ApiResponse,
} from "@/types/api";

const ADMIN_COOKIE_NAME = "tophub_admin_token";

function getAdminTokenOrUnauthorized<T>():
  | { token: string }
  | { errorResponse: ApiResponse<T> } {
  try {
    const token = cookies().get(ADMIN_COOKIE_NAME)?.value;
    if (!token) {
      return {
        errorResponse: {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Yêu cầu đăng nhập quản trị viên",
          },
        },
      };
    }
    return { token };
  } catch {
    return {
      errorResponse: {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Yêu cầu đăng nhập quản trị viên",
        },
      },
    };
  }
}

function revalidateGuidesCaches() {
  try {
    revalidateTag("guides");
    revalidatePath("/vi/guides", "layout");
    revalidatePath("/en/guides", "layout");
    revalidatePath("/sitemap.xml");
  } catch {
    // Ignore outside Next.js server context (e.g., unit tests)
  }
}

export async function getAdminGuideTopicsAction(): Promise<
  ApiResponse<{ items: AdminGuideTopicItem[] }>
> {
  const auth = getAdminTokenOrUnauthorized<{ items: AdminGuideTopicItem[] }>();
  if ("errorResponse" in auth) return auth.errorResponse;
  return apiClient.getAdminGuideTopics(auth.token);
}

export async function createAdminGuideTopicAction(
  payload: AdminCreateGuideTopicInput
): Promise<ApiResponse<AdminGuideTopicItem>> {
  const auth = getAdminTokenOrUnauthorized<AdminGuideTopicItem>();
  if ("errorResponse" in auth) return auth.errorResponse;
  const res = await apiClient.createAdminGuideTopic(auth.token, payload);
  if (res.success) revalidateGuidesCaches();
  return res;
}

export async function updateAdminGuideTopicAction(
  id: string,
  payload: AdminUpdateGuideTopicInput
): Promise<ApiResponse<AdminGuideTopicItem>> {
  const auth = getAdminTokenOrUnauthorized<AdminGuideTopicItem>();
  if ("errorResponse" in auth) return auth.errorResponse;
  const res = await apiClient.updateAdminGuideTopic(auth.token, id, payload);
  if (res.success) revalidateGuidesCaches();
  return res;
}

export async function reorderAdminGuideTopicsAction(
  ids: string[]
): Promise<ApiResponse<{ items: AdminGuideTopicItem[] }>> {
  const auth = getAdminTokenOrUnauthorized<{ items: AdminGuideTopicItem[] }>();
  if ("errorResponse" in auth) return auth.errorResponse;
  const res = await apiClient.reorderAdminGuideTopics(auth.token, ids);
  if (res.success) revalidateGuidesCaches();
  return res;
}

export async function deleteAdminGuideTopicAction(
  id: string
): Promise<ApiResponse<{ id: string }>> {
  const auth = getAdminTokenOrUnauthorized<{ id: string }>();
  if ("errorResponse" in auth) return auth.errorResponse;
  const res = await apiClient.deleteAdminGuideTopic(auth.token, id);
  if (res.success) revalidateGuidesCaches();
  return res;
}

export async function getAdminGuidePostsAction(query?: {
  topic_id?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<ApiResponse<AdminGuidePostsListResponse>> {
  const auth = getAdminTokenOrUnauthorized<AdminGuidePostsListResponse>();
  if ("errorResponse" in auth) return auth.errorResponse;
  return apiClient.getAdminGuidePosts(auth.token, query);
}

export async function getAdminGuidePostByIdAction(
  id: string
): Promise<ApiResponse<AdminGuidePostItem>> {
  const auth = getAdminTokenOrUnauthorized<AdminGuidePostItem>();
  if ("errorResponse" in auth) return auth.errorResponse;
  return apiClient.getAdminGuidePostById(auth.token, id);
}

export async function createAdminGuidePostAction(
  payload: AdminCreateGuidePostInput
): Promise<ApiResponse<AdminGuidePostItem>> {
  const auth = getAdminTokenOrUnauthorized<AdminGuidePostItem>();
  if ("errorResponse" in auth) return auth.errorResponse;
  const res = await apiClient.createAdminGuidePost(auth.token, payload);
  if (res.success) revalidateGuidesCaches();
  return res;
}

export async function updateAdminGuidePostAction(
  id: string,
  payload: AdminUpdateGuidePostInput
): Promise<ApiResponse<AdminGuidePostItem>> {
  const auth = getAdminTokenOrUnauthorized<AdminGuidePostItem>();
  if ("errorResponse" in auth) return auth.errorResponse;
  const res = await apiClient.updateAdminGuidePost(auth.token, id, payload);
  if (res.success) revalidateGuidesCaches();
  return res;
}

export async function deleteAdminGuidePostAction(
  id: string
): Promise<ApiResponse<{ id: string }>> {
  const auth = getAdminTokenOrUnauthorized<{ id: string }>();
  if ("errorResponse" in auth) return auth.errorResponse;
  const res = await apiClient.deleteAdminGuidePost(auth.token, id);
  if (res.success) revalidateGuidesCaches();
  return res;
}
