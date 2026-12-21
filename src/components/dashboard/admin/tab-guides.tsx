"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Eye,
  Heart,
  MessageSquare,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  createAdminGuidePostAction,
  createAdminGuideTopicAction,
  deleteAdminGuidePostAction,
  deleteAdminGuideTopicAction,
  getAdminGuidePostByIdAction,
  getAdminGuidePostsAction,
  getAdminGuideTopicsAction,
  reorderAdminGuideTopicsAction,
  updateAdminGuidePostAction,
  updateAdminGuideTopicAction,
} from "@/actions/admin-guides";
import type {
  AdminCreateGuidePostInput,
  AdminCreateGuideTopicInput,
  AdminGuidePostItem,
  AdminGuideTopicItem,
  AdminUpdateGuidePostInput,
  AdminUpdateGuideTopicInput,
} from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableContainer, TableSkeletonRows } from "@/components/ui/table-loader";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { AdminPagination } from "./pagination";
import { GuidesTopicManager } from "./guides-topic-manager";
import { GuidesPostEditor } from "./guides-post-editor";

interface TabGuidesProps {
  onStatsChange?: () => void;
  refreshSignal?: number;
}

function formatActionError(error: unknown, fallback: string): string {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  if (typeof error === "object" && "message" in error) {
    const obj = error as { code?: unknown; message?: unknown };
    const msg = typeof obj.message === "string" ? obj.message : fallback;
    return typeof obj.code === "string" && obj.code ? `${obj.code}: ${msg}` : msg;
  }
  return fallback;
}

export function TabGuides({ onStatsChange, refreshSignal }: TabGuidesProps) {
  const isMobile = useIsMobile();
  const [subTab, setSubTab] = useState<"posts" | "topics">("posts");
  const [topics, setTopics] = useState<AdminGuideTopicItem[]>([]);
  const [posts, setPosts] = useState<AdminGuidePostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [topicFilter, setTopicFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [editorMode, setEditorMode] = useState<"closed" | "create" | "edit">(
    "closed"
  );
  const [editingPost, setEditingPost] = useState<AdminGuidePostItem | null>(
    null
  );
  const [confirmDeletePost, setConfirmDeletePost] =
    useState<AdminGuidePostItem | null>(null);

  const reqRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadData = useCallback(async () => {
    const reqId = ++reqRef.current;
    setLoading(true);
    try {
      const [topicsRes, postsRes] = await Promise.all([
        getAdminGuideTopicsAction(),
        getAdminGuidePostsAction({
          topic_id: topicFilter === "ALL" ? undefined : topicFilter,
          status: statusFilter === "ALL" ? undefined : statusFilter,
          search: debouncedSearch || undefined,
          page,
          limit: pageSize,
        }),
      ]);
      if (reqId !== reqRef.current) return;

      if (topicsRes?.success && topicsRes.data) {
        setTopics(topicsRes.data.items ?? []);
      }
      if (postsRes?.success && postsRes.data) {
        setPosts(postsRes.data.items ?? []);
        setTotalItems(postsRes.data.total ?? 0);
        setTotalPages(postsRes.data.total_pages ?? 1);
      } else if (postsRes && !postsRes.success) {
        setErrorBanner(
          formatActionError(postsRes.error, "Không thể tải danh sách bài viết.")
        );
      }
    } catch (err) {
      if (reqId === reqRef.current) {
        setErrorBanner(
          err instanceof Error ? err.message : "Lỗi kết nối máy chủ."
        );
      }
    } finally {
      if (reqId === reqRef.current) {
        setLoading(false);
      }
    }
  }, [topicFilter, statusFilter, debouncedSearch, page, pageSize]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshSignal]);

  const handleSaveTopic = async (
    payload: AdminCreateGuideTopicInput | AdminUpdateGuideTopicInput,
    topicId?: string
  ) => {
    setErrorBanner(null);
    const res = topicId
      ? await updateAdminGuideTopicAction(
          topicId,
          payload as AdminUpdateGuideTopicInput
        )
      : await createAdminGuideTopicAction(
          payload as AdminCreateGuideTopicInput
        );
    if (!res?.success) {
      throw new Error(formatActionError(res?.error, "Không thể lưu chủ đề."));
    }
    await loadData();
    onStatsChange?.();
  };

  const handleToggleTopicActive = async (topic: AdminGuideTopicItem) => {
    setBusyId(topic.id);
    setErrorBanner(null);
    try {
      const res = await updateAdminGuideTopicAction(topic.id, {
        is_active: !topic.is_active,
      });
      if (!res?.success) {
        setErrorBanner(
          formatActionError(res?.error, "Không thể cập nhật trạng thái chủ đề.")
        );
        return;
      }
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleReorderTopics = async (ids: string[]) => {
    setErrorBanner(null);
    const res = await reorderAdminGuideTopicsAction(ids);
    if (!res?.success) {
      setErrorBanner(
        formatActionError(res?.error, "Không thể sắp xếp thứ tự chủ đề.")
      );
      return;
    }
    await loadData();
  };

  const handleDeleteTopic = async (topicId: string) => {
    setBusyId(topicId);
    setErrorBanner(null);
    try {
      const res = await deleteAdminGuideTopicAction(topicId);
      if (!res?.success) {
        setErrorBanner(formatActionError(res?.error, "Không thể xóa chủ đề."));
        return;
      }
      await loadData();
      onStatsChange?.();
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenEditPost = async (post: AdminGuidePostItem) => {
    setBusyId(post.id);
    setErrorBanner(null);
    try {
      const res = await getAdminGuidePostByIdAction(post.id);
      if (res?.success && res.data) {
        setEditingPost(res.data);
      } else {
        setEditingPost(post);
      }
      setEditorMode("edit");
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePost = async (
    payload: AdminCreateGuidePostInput | AdminUpdateGuidePostInput,
    postId?: string
  ) => {
    setErrorBanner(null);
    const res = postId
      ? await updateAdminGuidePostAction(
          postId,
          payload as AdminUpdateGuidePostInput
        )
      : await createAdminGuidePostAction(
          payload as AdminCreateGuidePostInput
        );
    if (!res?.success) {
      throw new Error(
        formatActionError(res?.error, "Không thể lưu bài viết Markdown.")
      );
    }
    setEditorMode("closed");
    setEditingPost(null);
    await loadData();
    onStatsChange?.();
  };

  const handleTogglePin = async (post: AdminGuidePostItem) => {
    setBusyId(post.id);
    try {
      const res = await updateAdminGuidePostAction(post.id, {
        is_pinned: !post.is_pinned,
      });
      if (!res?.success) {
        setErrorBanner(
          formatActionError(res?.error, "Không thể thay đổi trạng thái ghim.")
        );
        return;
      }
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePost = async (postId: string) => {
    setBusyId(postId);
    setErrorBanner(null);
    try {
      const res = await deleteAdminGuidePostAction(postId);
      if (!res?.success) {
        setErrorBanner(
          formatActionError(res?.error, "Không thể xóa bài viết.")
        );
        return;
      }
      await loadData();
      onStatsChange?.();
    } finally {
      setBusyId(null);
    }
  };

  if (editorMode !== "closed") {
    return (
      <GuidesPostEditor
        topics={topics}
        initialPost={editorMode === "edit" ? editingPost : null}
        onCancel={() => {
          setEditorMode("closed");
          setEditingPost(null);
        }}
        onSave={handleSavePost}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-amber-500" />
            Quản Lý Cẩm Nang (Markdown CMS)
          </h2>
          <p className="text-xs font-sans text-muted-foreground">
            Quản lý chủ đề diễn đàn và đăng bài cẩm nang trực tiếp từ Markdown.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-border/60 bg-muted/40 p-1">
          <button
            type="button"
            onClick={() => setSubTab("posts")}
            className={`rounded-lg px-3.5 min-h-[40px] text-xs font-semibold transition-colors ${
              subTab === "posts"
                ? "bg-amber-500 text-zinc-950"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Bài Viết ({totalItems})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("topics")}
            className={`rounded-lg px-3.5 min-h-[40px] text-xs font-semibold transition-colors ${
              subTab === "topics"
                ? "bg-amber-500 text-zinc-950"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Chủ Đề (Topic) ({topics.length})
          </button>
        </div>
      </div>

      {errorBanner && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm font-sans text-rose-700 dark:text-rose-300">
          {errorBanner}
        </div>
      )}

      {subTab === "topics" ? (
        <GuidesTopicManager
          topics={topics}
          busyId={busyId}
          onSaveTopic={handleSaveTopic}
          onToggleActive={handleToggleTopicActive}
          onReorder={handleReorderTopics}
          onDeleteTopic={handleDeleteTopic}
        />
      ) : (
        <div className="space-y-4">
          <Card className="border-border/60 bg-card/70">
            <CardContent className="p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                <div className="relative flex-1 min-w-[180px] max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Tìm tiêu đề hoặc slug..."
                    className="pl-9 text-base sm:text-sm min-h-[44px]"
                  />
                </div>

                <select
                  aria-label="Lọc theo chủ đề"
                  value={topicFilter}
                  onChange={(e) => {
                    setTopicFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-input bg-background px-3 py-2 text-base sm:text-sm min-h-[44px]"
                >
                  <option value="ALL">Tất cả chủ đề</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name_vi}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Lọc theo trạng thái"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-input bg-background px-3 py-2 text-base sm:text-sm min-h-[44px]"
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="PUBLISHED">Đã xuất bản</option>
                  <option value="DRAFT">Bản nháp</option>
                  <option value="ARCHIVED">Lưu trữ</option>
                </select>
              </div>

              <Button
                type="button"
                onClick={() => {
                  setEditingPost(null);
                  setEditorMode("create");
                }}
                className="min-h-[44px] bg-amber-500 text-zinc-950 hover:bg-amber-400"
              >
                <Plus className="mr-1.5 h-4 w-4" />+ Viết bài Markdown
              </Button>
            </CardContent>
          </Card>

          {loading ? (
            <TableContainer>
              <Table>
                <TableBody>
                  <TableSkeletonRows rows={5} columns={6} />
                </TableBody>
              </Table>
            </TableContainer>
          ) : posts.length === 0 ? (
            <Card className="border-border/60 bg-card/60">
              <CardContent className="py-12 text-center space-y-2">
                <p className="font-heading text-sm font-semibold text-foreground">
                  Chưa có bài viết nào phù hợp
                </p>
                <p className="text-xs font-sans text-muted-foreground">
                  Nhấn &quot;+ Viết bài Markdown&quot; để đăng bài cẩm nang mới.
                </p>
              </CardContent>
            </Card>
          ) : isMobile ? (
            <div className="space-y-3">
              {posts.map((post) => (
                <Card key={post.id} className="border-border/60 bg-card/80">
                  <CardContent className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-heading text-sm font-bold text-foreground line-clamp-2">
                          {post.is_pinned && (
                            <Pin className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
                          )}
                          {post.title_vi || post.title_en || post.slug}
                        </p>
                        <p className="text-xs font-sans text-muted-foreground">
                          {post.topic_name_vi} • /{post.slug}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className="text-xs shrink-0 font-mono"
                      >
                        {post.status}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/50">
                      <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" />
                          {post.view_count}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3.5 w-3.5" />
                          {post.like_count}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5" />
                          {post.comment_count}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handleOpenEditPost(post)}
                          className="min-h-[44px]"
                        >
                          <Pencil className="mr-1 h-3.5 w-3.5" />
                          Sửa
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label="Xóa bài viết"
                          onClick={() => setConfirmDeletePost(post)}
                          className="min-h-[44px] min-w-[44px] text-rose-600 dark:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bài viết</TableHead>
                    <TableHead>Chủ đề</TableHead>
                    <TableHead>Ngôn ngữ</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead className="text-right">Tương tác</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {posts.map((post) => (
                    <TableRow key={post.id}>
                      <TableCell>
                        <div className="max-w-sm">
                          <div className="font-heading text-sm font-semibold text-foreground flex items-center gap-1.5">
                            {post.is_pinned && (
                              <Pin className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                            )}
                            <span className="truncate">
                              {post.title_vi || post.title_en || post.slug}
                            </span>
                          </div>
                          <div className="font-mono text-xs text-muted-foreground truncate">
                            /{post.topic_slug}/{post.slug}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs font-sans">
                          {post.topic_name_vi}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {post.title_vi && (
                            <Badge variant="outline" className="text-xs">
                              VI
                            </Badge>
                          )}
                          {post.title_en && (
                            <Badge variant="outline" className="text-xs">
                              EN
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-xs ${
                            post.status === "PUBLISHED"
                              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          {post.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-3 font-mono text-xs text-muted-foreground">
                          <span title="Lượt xem">
                            <Eye className="mr-1 inline h-3.5 w-3.5" />
                            {post.view_count}
                          </span>
                          <span title="Lượt thích">
                            <Heart className="mr-1 inline h-3.5 w-3.5" />
                            {post.like_count}
                          </span>
                          <span title="Bình luận">
                            <MessageSquare className="mr-1 inline h-3.5 w-3.5" />
                            {post.comment_count}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label="Ghim bài viết"
                            disabled={busyId === post.id}
                            onClick={() => void handleTogglePin(post)}
                            className={
                              post.is_pinned ? "text-amber-600 dark:text-amber-400" : ""
                            }
                          >
                            <Pin className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busyId === post.id}
                            onClick={() => void handleOpenEditPost(post)}
                          >
                            <Pencil className="mr-1 h-3.5 w-3.5" />
                            Sửa
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label="Xóa bài viết"
                            disabled={busyId === post.id}
                            onClick={() => setConfirmDeletePost(post)}
                            className="text-rose-600 dark:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {totalPages > 1 && (
            <AdminPagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(next) => {
                setPageSize(next);
                setPage(1);
              }}
            />
          )}
        </div>
      )}

      <AlertDialog
        open={Boolean(confirmDeletePost)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeletePost(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="pr-8">
              Xác nhận xóa bài viết?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Bài viết{" "}
              <strong className="text-foreground">
                {confirmDeletePost?.title_vi || confirmDeletePost?.title_en}
              </strong>{" "}
              sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-[44px]">Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmDeletePost) {
                  void handleDeletePost(confirmDeletePost.id);
                }
                setConfirmDeletePost(null);
              }}
              className="min-h-[44px] bg-rose-600 text-white hover:bg-rose-700"
            >
              Xác nhận xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
