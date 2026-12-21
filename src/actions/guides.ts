"use server";

import { revalidateTag } from "next/cache";
import { apiClient } from "@/lib/api-client";
import { getSignedClientContextHeaders } from "@/lib/client-identity";
import type {
  ApiResponse,
  GuideSortOption,
  PublicGuidePostDetailResponse,
  PublicGuideTopicPostsResponse,
  PublicGuideTopicsResponse,
} from "@/types/api";

export async function getPublicGuideTopicsAction(params?: {
  sort?: GuideSortOption;
  limit?: number;
  search?: string;
}): Promise<ApiResponse<PublicGuideTopicsResponse>> {
  return apiClient.getPublicGuideTopics(params);
}

export async function getPublicGuideTopicPostsAction(
  topicSlug: string,
  params?: {
    sort?: GuideSortOption;
    page?: number;
    limit?: number;
    q?: string;
  }
): Promise<ApiResponse<PublicGuideTopicPostsResponse>> {
  return apiClient.getPublicGuideTopicPosts(topicSlug, params);
}

export async function getPublicGuidePostDetailAction(
  topicSlug: string,
  postSlug: string,
  viewerUid?: string
): Promise<ApiResponse<PublicGuidePostDetailResponse>> {
  return apiClient.getPublicGuidePostDetail(topicSlug, postSlug, viewerUid);
}

export async function recordGuidePostViewAction(
  postId: string
): Promise<ApiResponse<{ view_count: number; counted: boolean }>> {
  const clientHeaders = await getSignedClientContextHeaders({
    createCookieIfMissing: true,
  });
  return apiClient.recordGuidePostView(postId, clientHeaders);
}

export async function toggleGuidePostLikeAction(
  postId: string,
  uid: string
): Promise<ApiResponse<{ liked: boolean; like_count: number }>> {
  const res = await apiClient.toggleGuidePostLike(postId, uid);
  if (res.success) {
    try {
      revalidateTag("guides");
    } catch {
      // Ignore in test environments without Next request context
    }
  }
  return res;
}
