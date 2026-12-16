"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  MessageSquare,
  CheckCircle2,
  EyeOff,
  Trash2,
  Pin,
  ShieldAlert,
  Send,
  Search,
  Plus,
  X,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import {
  getAdminCommentsAction,
  updateAdminCommentAction,
  replyAdminCommentAction,
  getAdminBannedWordsAction,
  updateAdminBannedWordsAction,
} from "@/actions/comments";
import type { AdminCommentItem, CommentStatus } from "@/types/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminPagination } from "./pagination";
import { formatServerCode } from "@/lib/utils";

interface TabCommentsProps {
  onStatsChange?: () => void;
  refreshSignal?: number;
}

export function TabComments({ onStatsChange, refreshSignal }: TabCommentsProps) {
  const [comments, setComments] = useState<AdminCommentItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [summary, setSummary] = useState({
    pending_count: 0,
    approved_count: 0,
    hidden_count: 0,
  });

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const requestIdRef = useRef(0);
  const prevRefreshSignalRef = useRef(refreshSignal);

  // Admin Reply State
  const [replyingComment, setReplyingComment] = useState<AdminCommentItem | null>(null);
  const [adminReplyText, setAdminReplyText] = useState("");
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [actionProcessingId, setActionProcessingId] = useState<string | null>(null);

  // Banned Words Dictionary State
  const [customWords, setCustomWords] = useState<string[]>([]);
  const [defaultWords, setDefaultWords] = useState<string[]>([]);
  const [newBannedWord, setNewBannedWord] = useState("");
  const [showWordsPanel, setShowWordsPanel] = useState(false);

  // Debounce searchQuery (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadComments = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    try {
      setIsLoading(true);
      setLoadError(null);
      const res = await getAdminCommentsAction({
        status: statusFilter,
        search: debouncedSearch || undefined,
        page: currentPage,
        limit: pageSize,
      });
      if (reqId !== requestIdRef.current) return;
      if (res && res.success && res.data) {
        const items = res.data.items ?? [];
        const total = typeof res.data.total === "number" ? res.data.total : items.length;
        const computedTotalPages =
          typeof res.data.total_pages === "number"
            ? res.data.total_pages
            : Math.max(1, Math.ceil(total / pageSize));
        setComments(items);
        setTotalItems(total);
        setTotalPages(computedTotalPages);
        if (res.data.summary) {
          setSummary(res.data.summary);
        }
      } else {
        setLoadError(
          res?.error?.message || "Không thể tải danh sách bình luận từ máy chủ."
        );
      }
    } catch {
      if (reqId === requestIdRef.current) {
        setLoadError("Lỗi kết nối khi tải danh sách bình luận.");
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [statusFilter, debouncedSearch, currentPage, pageSize]);

  const loadBannedWords = useCallback(async () => {
    try {
      const res = await getAdminBannedWordsAction();
      if (res && res.success && res.data) {
        setDefaultWords(res.data.default_words ?? []);
        setCustomWords(res.data.custom_words ?? []);
      }
    } catch {
      // Non-critical secondary dictionary
    }
  }, []);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  useEffect(() => {
    void loadBannedWords();
  }, [loadBannedWords]);

  useEffect(() => {
    if (refreshSignal !== undefined && refreshSignal !== prevRefreshSignalRef.current) {
      prevRefreshSignalRef.current = refreshSignal;
      void loadComments();
      void loadBannedWords();
    }
  }, [refreshSignal, loadComments, loadBannedWords]);

  const handleStatusChange = async (id: string, status: CommentStatus) => {
    setActionProcessingId(id);
    setActionError(null);
    try {
      const res = await updateAdminCommentAction(id, { status });
      if (res && res.success) {
        setComments((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status } : item))
        );
        onStatsChange?.();
      } else {
        setActionError(res?.error?.message || "Không thể cập nhật trạng thái bình luận.");
      }
    } catch {
      setActionError("Lỗi kết nối khi cập nhật bình luận.");
    } finally {
      setActionProcessingId(null);
    }
  };

  const handleTogglePin = async (item: AdminCommentItem) => {
    const nextPinned = !item.is_pinned;
    setActionProcessingId(item.id);
    setActionError(null);
    try {
      const res = await updateAdminCommentAction(item.id, {
        is_pinned: nextPinned,
      });
      if (res && res.success) {
        setComments((prev) =>
          prev.map((c) => (c.id === item.id ? { ...c, is_pinned: nextPinned } : c))
        );
      } else {
        setActionError(res?.error?.message || "Không thể thay đổi trạng thái ghim.");
      }
    } catch {
      setActionError("Lỗi kết nối khi ghim bình luận.");
    } finally {
      setActionProcessingId(null);
    }
  };

  const handleSendAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyingComment || adminReplyText.trim().length < 3 || isSendingReply) return;

    setActionError(null);
    try {
      setIsSendingReply(true);
      const res = await replyAdminCommentAction({
        page_key: replyingComment.page_key,
        content: adminReplyText.trim(),
        parent_id: replyingComment.parent_id ?? replyingComment.id,
        reply_to_comment_id: replyingComment.id,
      });
      if (res && res.success) {
        setAdminReplyText("");
        setReplyingComment(null);
        await loadComments();
      } else {
        setActionError(res?.error?.message || "Không thể gửi phản hồi bình luận.");
      }
    } catch {
      setActionError("Lỗi kết nối khi gửi phản hồi bình luận.");
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleAddBannedWord = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newBannedWord.trim().toLowerCase();
    if (!clean || customWords.includes(clean)) return;
    setActionError(null);
    const updated = [...customWords, clean];
    const res = await updateAdminBannedWordsAction(updated);
    if (res && res.success && res.data) {
      setCustomWords(res.data.custom_words);
      setNewBannedWord("");
    } else {
      setActionError(res?.error?.message || "Không thể thêm từ khóa cấm.");
    }
  };

  const handleRemoveBannedWord = async (word: string) => {
    setActionError(null);
    const updated = customWords.filter((w) => w !== word);
    const res = await updateAdminBannedWordsAction(updated);
    if (res && res.success && res.data) {
      setCustomWords(res.data.custom_words);
    } else {
      setActionError(res?.error?.message || "Không thể xóa từ khóa cấm.");
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Moderation Toolbar */}
      <Card className="border border-border/60 bg-card/85 rounded-2xl shadow-sm">
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "ALL", label: "Tất cả" },
                  { id: "PENDING_REVIEW", label: `Chờ duyệt (${summary.pending_count})` },
                  { id: "APPROVED", label: `Đang hiện (${summary.approved_count})` },
                  { id: "HIDDEN", label: `Đã ẩn (${summary.hidden_count})` },
                ] as const
              ).map((tab) => (
                <Button
                  key={tab.id}
                  type="button"
                  size="sm"
                  variant={statusFilter === tab.id ? "default" : "outline"}
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setCurrentPage(1);
                  }}
                  className="text-xs font-bold rounded-lg min-h-[44px] sm:min-h-[36px] px-3 cursor-pointer"
                >
                  {tab.label}
                </Button>
              ))}
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowWordsPanel((prev) => !prev)}
              className="text-xs font-bold min-h-[44px] sm:min-h-[36px] px-3 gap-1.5 shrink-0 cursor-pointer"
            >
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              <span>Từ khóa cấm ({defaultWords.length + customWords.length})</span>
            </Button>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Tìm theo nội dung, tên nhân vật, UID hoặc mã trang cẩm nang..."
              className="pl-9 min-h-[44px] sm:min-h-[40px] text-base sm:text-sm font-sans"
            />
          </div>

          {/* Dynamic Banned Words Manager Panel */}
          {showWordsPanel && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-3">
              <form onSubmit={handleAddBannedWord} className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={newBannedWord}
                  onChange={(e) => setNewBannedWord(e.target.value)}
                  placeholder="Thêm từ khóa cấm mới (VD: shop lậu, cày thuê...)"
                  className="min-h-[44px] sm:min-h-[38px] text-base sm:text-xs bg-background"
                />
                <Button
                  type="submit"
                  size="sm"
                  className="min-h-[44px] sm:min-h-[38px] text-xs font-bold gap-1 shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Thêm từ cấm</span>
                </Button>
              </form>
              <div className="flex flex-wrap gap-2">
                {customWords.map((word) => (
                  <Badge
                    key={word}
                    variant="outline"
                    className="text-xs gap-1.5 py-1 px-2.5 border-amber-500/40 bg-amber-500/10 text-foreground"
                  >
                    <span>{word}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBannedWord(word)}
                      aria-label={`Xóa từ cấm ${word}`}
                      className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center hover:text-destructive cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {actionError && (
            <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 flex items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300">
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="underline font-semibold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Comments List */}
      <div className="space-y-3">
        {loadError ? (
          <Card className="border border-rose-500/30 bg-rose-500/10 rounded-xl">
            <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
              <div className="flex items-start gap-2.5 text-rose-700 dark:text-rose-300">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold">Không thể tải bình luận</div>
                  <div className="text-xs opacity-90">{loadError}</div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadComments()}
                className="min-h-[44px] sm:min-h-[38px] px-4 text-xs font-bold border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-500/15 gap-1.5 shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Thử lại</span>
              </Button>
            </CardContent>
          </Card>
        ) : isLoading && comments.length === 0 ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card
                key={i}
                className="border border-border/70 bg-card/85 rounded-xl p-4 animate-pulse space-y-3"
              >
                <div className="flex items-center gap-2">
                  <div className="h-4 w-28 bg-muted rounded" />
                  <div className="h-4 w-12 bg-muted rounded" />
                  <div className="h-4 w-20 bg-muted rounded" />
                </div>
                <div className="h-10 bg-muted/60 rounded" />
              </Card>
            ))}
          </div>
        ) : comments.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-muted-foreground border border-dashed border-border/60 rounded-xl">
            Không có bình luận nào khớp bộ lọc.
          </div>
        ) : (
          comments.map((item) => (
            <Card key={item.id} className="border border-border/70 bg-card/85 rounded-xl">
              <CardContent className="p-4 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading font-bold text-sm sm:text-base text-foreground">
                      {item.author_nickname}
                    </span>
                    <Badge variant="outline" className="font-mono text-xs">
                      {item.is_admin_author ? "ADMIN" : formatServerCode(item.author_server_id)}
                    </Badge>
                    {item.author_uid && (
                      <Badge
                        variant="outline"
                        className="font-mono text-xs border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-400"
                      >
                        UID: {item.author_uid}
                      </Badge>
                    )}
                    <Badge variant="outline" className="font-mono text-xs max-w-full truncate">
                      {item.page_key}
                    </Badge>
                    <Badge
                      className={
                        item.status === "APPROVED"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 text-xs"
                          : item.status === "PENDING_REVIEW"
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-xs"
                            : "bg-muted text-muted-foreground border border-border text-xs"
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {item.status !== "APPROVED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        data-testid={`admin-approve-comment-${item.id}`}
                        disabled={actionProcessingId !== null}
                        onClick={() => handleStatusChange(item.id, "APPROVED")}
                        className="min-h-[44px] sm:min-h-[34px] px-3 text-xs text-emerald-700 dark:text-emerald-400 border-emerald-500/40 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                        Duyệt
                      </Button>
                    )}
                    {item.status !== "HIDDEN" && (
                      <Button
                        size="sm"
                        variant="outline"
                        data-testid={`admin-hide-comment-${item.id}`}
                        disabled={actionProcessingId !== null}
                        onClick={() => handleStatusChange(item.id, "HIDDEN")}
                        className="min-h-[44px] sm:min-h-[34px] px-3 text-xs text-amber-700 dark:text-amber-400 border-amber-500/40 cursor-pointer"
                      >
                        <EyeOff className="h-3.5 w-3.5 mr-1" />
                        Ẩn
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actionProcessingId !== null}
                      onClick={() => handleTogglePin(item)}
                      className="min-h-[44px] sm:min-h-[34px] px-3 text-xs cursor-pointer"
                    >
                      <Pin className="h-3.5 w-3.5 mr-1" />
                      {item.is_pinned ? "Bỏ ghim" : "Ghim"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actionProcessingId !== null}
                      onClick={() => setReplyingComment(item)}
                      className="min-h-[44px] sm:min-h-[34px] px-3 text-xs cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5 mr-1" />
                      Trả lời
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      data-testid={`admin-delete-comment-${item.id}`}
                      disabled={actionProcessingId !== null}
                      onClick={() => handleStatusChange(item.id, "DELETED")}
                      className="min-h-[44px] sm:min-h-[34px] px-3 text-xs text-destructive border-destructive/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Xóa
                    </Button>
                  </div>
                </div>

                {item.flagged_reason && (
                  <div className="text-xs font-sans text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-1.5">
                    ⚠️ Lý do gắn cờ: {item.flagged_reason}
                  </div>
                )}

                <p className="text-sm text-foreground whitespace-pre-line font-sans leading-relaxed">
                  {item.content}
                </p>

                {replyingComment?.id === item.id && (
                  <form
                    onSubmit={handleSendAdminReply}
                    className="pt-2.5 border-t border-border/60 flex flex-col sm:flex-row gap-2"
                  >
                    <Input
                      value={adminReplyText}
                      onChange={(e) => setAdminReplyText(e.target.value)}
                      placeholder="Nhập phản hồi dưới danh nghĩa 🛡️ Ban Biên Tập TopHub..."
                      className="min-h-[44px] sm:min-h-[38px] text-base sm:text-xs"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      loading={isSendingReply}
                      loadingText="Đang gửi..."
                      disabled={adminReplyText.trim().length < 3}
                      className="min-h-[44px] sm:min-h-[38px] text-xs font-bold gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Gửi</span>
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Reusable Pagination */}
      <Card className="border border-border/60 bg-card/85 rounded-xl overflow-hidden">
        <AdminPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </Card>
    </div>
  );
}
