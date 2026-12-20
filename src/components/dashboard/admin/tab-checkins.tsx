"use client";

import React, { useState, useMemo, useRef, useCallback, useEffect } from "react";
import {
  CalendarCheck,
  Search,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  Sparkles,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  getAdminCheckinsAction,
  retryAdminCheckinAction,
  retryAllAdminCheckinsAction,
} from "@/actions/admin";
import type { AdminCheckinsSummary } from "@/types/api";
import { extractPaginatedResult, type AdminCheckin } from "./types";
import { AccountAvatar } from "./account-avatar";
import { ServerTag } from "./server-tag";
import { AdminPagination } from "./pagination";
import { AdminEmptyState } from "./empty-state";
import { TableContainer, TableSkeletonRows } from "@/components/ui/table-loader";
import { WeeklyCheckinTimeline } from "./weekly-checkin-timeline";
import { formatServerCode } from "@/lib/utils";
import { formatLocalizedDate, formatLocalizedTimeWithTz } from "@/lib/timezone";

type CheckinFilterStatus =
  | "ALL"
  | "SUCCESS"
  | "ALREADY_CHECKED"
  | "INELIGIBLE"
  | "PENDING"
  | "FAILED";

interface TabCheckinsProps {
  refreshSignal?: number;
}

function renderCheckinStatusBadge(status: AdminCheckin["status"]) {
  if (status === "SUCCESS") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300 font-semibold bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
        <CheckCircle2 className="h-3.5 w-3.5" />
        ĐÃ ĐIỂM DANH
      </span>
    );
  }
  if (status === "ALREADY_CHECKED") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-sky-700 dark:text-sky-300 font-semibold bg-sky-500/15 px-2.5 py-0.5 rounded-full border border-sky-500/30">
        <CheckCircle2 className="h-3.5 w-3.5" />
        ĐÃ ĐIỂM DANH TRƯỚC
      </span>
    );
  }
  if (status === "INELIGIBLE") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300 font-semibold bg-amber-500/15 px-2.5 py-0.5 rounded-full border border-amber-500/30">
        <AlertCircle className="h-3.5 w-3.5" />
        CHƯA ĐỦ ĐK
      </span>
    );
  }
  if (status === "PENDING") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300 font-semibold bg-amber-500/15 px-2.5 py-0.5 rounded-full border border-amber-500/30">
        <Clock className="h-3.5 w-3.5" />
        CHỜ ĐIỂM DANH
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-rose-700 dark:text-rose-300 font-semibold bg-rose-500/15 px-2.5 py-0.5 rounded-full border border-rose-500/30">
      <XCircle className="h-3.5 w-3.5" />
      THẤT BẠI
    </span>
  );
}

export function TabCheckins({ refreshSignal }: TabCheckinsProps = {}) {
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const todayUtc = new Date().toISOString().slice(0, 10);
  const [checkins, setCheckins] = useState<AdminCheckin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<CheckinFilterStatus>("ALL");
  const [filterDay, setFilterDay] = useState<string>("ALL");
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [isRetryingAll, setIsRetryingAll] = useState(false);

  // Pagination & Server summary state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isServerPaginated, setIsServerPaginated] = useState(false);
  const [summary, setSummary] = useState<AdminCheckinsSummary | null>(null);
  const requestIdRef = useRef(0);
  const prevRefreshSignalRef = useRef(refreshSignal);

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchCheckins = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    try {
      setIsLoading(true);
      setLoadError(null);
      const res = await getAdminCheckinsAction({
        page: currentPage,
        limit: pageSize,
        status: filterStatus !== "ALL" ? filterStatus : undefined,
        game_day: filterDay !== "ALL" ? filterDay : undefined,
        search: debouncedSearch || undefined,
      });

      if (reqId !== requestIdRef.current) return;

      if (res && res.success && res.data) {
        const norm = extractPaginatedResult<AdminCheckin, AdminCheckinsSummary>(res.data);
        setCheckins(norm.items);
        setTotalItems(norm.total);
        setTotalPages(norm.total_pages);
        setIsServerPaginated(norm.isServerPaginated);
        if (norm.summary) {
          setSummary(norm.summary);
        }
      } else {
        setLoadError(
          res?.error?.message || "Không thể tải lịch sử điểm danh từ máy chủ."
        );
      }
    } catch {
      if (reqId === requestIdRef.current) {
        setLoadError("Lỗi kết nối khi tải lịch sử điểm danh.");
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [currentPage, pageSize, filterStatus, filterDay, debouncedSearch]);

  useEffect(() => {
    void fetchCheckins();
  }, [fetchCheckins]);

  useEffect(() => {
    if (refreshSignal !== undefined && refreshSignal !== prevRefreshSignalRef.current) {
      prevRefreshSignalRef.current = refreshSignal;
      void fetchCheckins();
    }
  }, [refreshSignal, fetchCheckins]);

  const uniqueDays = useMemo(() => {
    if (summary?.distinct_days && summary.distinct_days.length > 0) {
      return summary.distinct_days;
    }
    return Array.from(new Set(checkins.map((c) => c.game_day).filter(Boolean))).sort(
      (a, b) => b.localeCompare(a)
    );
  }, [checkins, summary]);

  const handleRetrySingle = async (item: AdminCheckin) => {
    setRetryingId(item.id);
    try {
      const res = await retryAdminCheckinAction(item.id);
      const returnedStatus = res.data?.status;
      const isSuccess =
        res.success && (returnedStatus === "SUCCESS" || returnedStatus === "ALREADY_CHECKED");
      const isIneligible = res.success && returnedStatus === "INELIGIBLE";
      const newStatus: AdminCheckin["status"] = isSuccess
        ? (returnedStatus as "SUCCESS" | "ALREADY_CHECKED") || "SUCCESS"
        : isIneligible
          ? "INELIGIBLE"
          : "FAILED";

      setCheckins((prev) =>
        prev.map((c) =>
          c.id === item.id
            ? {
                ...c,
                status: newStatus,
                api_message: res.data?.api_message ?? c.api_message,
                created_at: new Date().toISOString(),
              }
            : c
        )
      );

      if (isSuccess && summary) {
        setSummary((prev) =>
          prev
            ? {
                ...prev,
                failed_count: Math.max(0, prev.failed_count - 1),
                success_count:
                  newStatus === "SUCCESS" ? prev.success_count + 1 : prev.success_count,
                already_checked_count:
                  newStatus === "ALREADY_CHECKED"
                    ? prev.already_checked_count + 1
                    : prev.already_checked_count,
              }
            : prev
        );
      }

      const isAlready = newStatus === "ALREADY_CHECKED";
      toast({
        title: isAlready
          ? "Đã điểm danh trước đó"
          : isSuccess
            ? "Điểm danh lại thành công"
            : isIneligible
              ? "Chưa đủ điều kiện điểm danh"
              : "Điểm danh thất bại",
        description:
          res.data?.api_message ||
          (isAlready
            ? `Tài khoản ${item.nickname} (${item.uid}) đã tự điểm danh trong game trước đó.`
            : `Tài khoản ${item.nickname} (${item.uid}) ngày ${item.game_day}`),
        variant: isSuccess ? "default" : "destructive",
      });
    } catch {
      toast({
        title: "Không thể điểm danh lại",
        description: "Không thể kết nối tới máy chủ để điểm danh lại.",
        variant: "destructive",
      });
    } finally {
      setRetryingId(null);
    }
  };

  const failedCount =
    isServerPaginated && summary
      ? summary.failed_count
      : checkins.filter((c) => c.status === "FAILED").length;
  const ineligibleCount =
    isServerPaginated && summary && summary.ineligible_count !== undefined
      ? summary.ineligible_count
      : checkins.filter((c) => c.status === "INELIGIBLE").length;
  const pendingCount =
    isServerPaginated && summary
      ? summary.pending_count
      : checkins.filter((c) => c.status === "PENDING").length;
  const successCount =
    isServerPaginated && summary
      ? summary.success_count + summary.already_checked_count
      : checkins.filter((c) => c.status === "SUCCESS" || c.status === "ALREADY_CHECKED").length;
  const totalCheckinsCount =
    isServerPaginated && summary ? summary.total_checkins : checkins.length;
  const checkinRate =
    totalCheckinsCount > 0 ? Math.round((successCount / totalCheckinsCount) * 100) : 0;

  const handleRetryAll = async () => {
    const failedCheckins = checkins.filter((c) => c.status === "FAILED");
    if (failedCount === 0 && failedCheckins.length === 0) {
      toast({
        title: "Không có lượt lỗi",
        description: "Toàn bộ tài khoản đã hoàn thành điểm danh hoặc tự điểm danh trong ngày.",
      });
      return;
    }

    setIsRetryingAll(true);
    try {
      const res = await retryAllAdminCheckinsAction(filterDay !== "ALL" ? filterDay : undefined);
      if (!res.success) {
        toast({
          title: "Không thể điểm danh lại",
          description: res.error?.message || "Máy chủ từ chối yêu cầu điểm danh lại.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Đã kích hoạt điểm danh lại",
        description:
          res.data?.message ??
          `Đang điểm danh lại ${res.data?.retried_count ?? 0} tài khoản lỗi; danh sách sẽ tự làm mới.`,
      });
      setTimeout(() => void fetchCheckins(), 15_000);
    } catch {
      toast({
        title: "Không thể điểm danh lại",
        description: "Không thể kết nối tới máy chủ để điểm danh lại.",
        variant: "destructive",
      });
    } finally {
      setIsRetryingAll(false);
    }
  };

  const filteredCheckins = useMemo(() => {
    const q = search.toLowerCase();
    return checkins.filter((c) => {
      const matchesSearch =
        !search ||
        c.uid.toLowerCase().includes(q) ||
        c.nickname.toLowerCase().includes(q) ||
        c.server_id.toLowerCase().includes(q) ||
        formatServerCode(c.server_id).toLowerCase().includes(q);

      const matchesStatus = filterStatus === "ALL" || c.status === filterStatus;
      const matchesDay = filterDay === "ALL" || c.game_day === filterDay;

      return matchesSearch && matchesStatus && matchesDay;
    });
  }, [checkins, search, filterStatus, filterDay]);

  const effectiveTotalItems = isServerPaginated ? totalItems : filteredCheckins.length;
  const effectiveTotalPages = isServerPaginated
    ? totalPages
    : Math.max(1, Math.ceil(filteredCheckins.length / pageSize));

  const paginatedCheckins = useMemo(() => {
    if (isServerPaginated) {
      return filteredCheckins;
    }
    const start = (currentPage - 1) * pageSize;
    return filteredCheckins.slice(start, start + pageSize);
  }, [filteredCheckins, isServerPaginated, currentPage, pageSize]);

  const handleClearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setFilterStatus("ALL");
    setFilterDay("ALL");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-4">
      {/* 7-Day Weekly Timeline Widget */}
      <WeeklyCheckinTimeline
        selectedDay={filterDay === "ALL" ? null : filterDay}
        onSelectDay={(day) => {
          setFilterDay(day || "ALL");
          setCurrentPage(1);
        }}
        refreshSignal={refreshSignal}
      />

      <Card className="border border-border/60 bg-card/85 backdrop-blur-md rounded-2xl overflow-hidden shadow-lg">
        <CardHeader className="pb-4 border-b border-border/50 space-y-4">
          {/* Tier 1: Full-width Title + Summary Badges + Retry All */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-lg sm:text-xl font-bold font-heading text-card-foreground">
                  Lịch Sử Điểm Danh Hàng Ngày
                </CardTitle>
                <Badge variant="secondary" className="font-mono text-xs font-bold tabular-nums">
                  {effectiveTotalItems}/{totalCheckinsCount}
                </Badge>
                {failedCount > 0 && (
                  <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-xs font-semibold">
                    {failedCount} lỗi
                  </Badge>
                )}
                {ineligibleCount > 0 && (
                  <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold">
                    {ineligibleCount} chưa đủ ĐK
                  </Badge>
                )}
                {pendingCount > 0 && (
                  <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold">
                    {pendingCount} chờ điểm danh
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs sm:text-sm text-muted-foreground font-sans">
                Theo dõi lịch sử bot điểm danh hàng ngày theo mốc thời gian server game (00:00 UTC).
              </CardDescription>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleRetryAll}
              loading={isRetryingAll}
              loadingText="Đang điểm danh lại..."
              disabled={isRetryingAll || failedCount === 0 || retryingId !== null}
              className="min-h-[44px] sm:min-h-[38px] px-3.5 gap-1.5 text-xs font-bold border-rose-500/35 text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 shadow-xs shrink-0 cursor-pointer"
            >
              <CalendarCheck className="h-4 w-4" />
              <span>Điểm Danh Lại Lỗi ({failedCount})</span>
            </Button>
          </div>

          {/* Tier 2: Search + Day Select + Status Filter Chips */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Tìm UID, tên, máy chủ..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="min-h-[44px] sm:min-h-[40px] text-base sm:text-sm pl-9 bg-background border-border/60 font-sans"
                />
              </div>

              <select
                value={filterDay}
                onChange={(e) => {
                  setFilterDay(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Lọc theo ngày điểm danh"
                className="min-h-[44px] sm:min-h-[40px] rounded-md border border-border/60 bg-background px-3 py-1.5 text-sm sm:text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring font-mono cursor-pointer"
              >
                <option value="ALL">Tất cả ngày</option>
                {uniqueDays.map((day, idx) => {
                  const label =
                    idx === 0 ? `${day} (Hôm nay)` : idx === 1 ? `${day} (Hôm qua)` : day;
                  return (
                    <option key={day} value={day}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border/60 p-1 bg-muted/40">
              {(
                [
                  { id: "ALL", label: "Tất cả", active: "bg-primary text-primary-foreground" },
                  { id: "SUCCESS", label: "Đã điểm danh", active: "bg-emerald-600 text-white" },
                  { id: "ALREADY_CHECKED", label: "Tự điểm danh", active: "bg-sky-600 text-white" },
                  {
                    id: "INELIGIBLE",
                    label: `Chưa đủ ĐK ${ineligibleCount > 0 ? `(${ineligibleCount})` : ""}`.trim(),
                    active: "bg-amber-500 text-zinc-950",
                  },
                  { id: "PENDING", label: "Chờ điểm danh", active: "bg-amber-600 text-white" },
                  {
                    id: "FAILED",
                    label: `Lỗi ${failedCount > 0 ? `(${failedCount})` : ""}`.trim(),
                    active: "bg-rose-600 text-white",
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilterStatus(tab.id);
                    setCurrentPage(1);
                  }}
                  aria-pressed={filterStatus === tab.id}
                  className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    filterStatus === tab.id
                      ? `${tab.active} shadow-sm`
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Daily Summary Banner HUD */}
          <div className="p-3 rounded-xl bg-muted/40 border border-border/50 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                <span>Tiến độ điểm danh:</span>
              </span>
              <span className="font-mono text-emerald-700 dark:text-emerald-400 font-bold tabular-nums">
                {checkinRate}% hoàn thành ({successCount}/{totalCheckinsCount})
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-muted-foreground">Chọn nhanh:</span>
              <button
                type="button"
                onClick={() => {
                  setFilterDay("ALL");
                  setCurrentPage(1);
                }}
                className={`min-h-[36px] sm:min-h-[28px] px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                  filterDay === "ALL"
                    ? "bg-primary text-primary-foreground font-bold"
                    : "bg-muted hover:bg-muted/80 text-muted-foreground"
                }`}
              >
                Tất cả
              </button>
              {uniqueDays.slice(0, 2).map((day, idx) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    setFilterDay(day);
                    setCurrentPage(1);
                  }}
                  className={`min-h-[36px] sm:min-h-[28px] px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                    filterDay === day
                      ? "bg-primary text-primary-foreground font-bold"
                      : "bg-muted hover:bg-muted/80 text-muted-foreground"
                  }`}
                >
                  {idx === 0 ? "Hôm nay" : "Hôm qua"}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loadError ? (
            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-rose-500/10 border-b border-rose-500/20 text-sm">
              <div className="flex items-start gap-2.5 text-rose-700 dark:text-rose-300">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold">Không thể tải dữ liệu điểm danh</div>
                  <div className="text-xs opacity-90">{loadError}</div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void fetchCheckins()}
                className="min-h-[44px] sm:min-h-[38px] px-4 text-xs font-bold border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-500/15 gap-1.5 shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Thử lại</span>
              </Button>
            </div>
          ) : (
            <TableContainer
              isOverlayLoading={isLoading && paginatedCheckins.length > 0}
              overlayLabel="Đang tải lịch sử điểm danh..."
              className="border-0 rounded-none"
            >
              {isMobile ? (
                paginatedCheckins.length > 0 ? (
                  <div className="divide-y divide-border/60">
                    {paginatedCheckins.map((item) => (
                      <div key={item.id} className="p-4 space-y-3 bg-card/40">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AccountAvatar nickname={item.nickname} size="md" />
                            <div className="min-w-0">
                              <div className="font-bold text-foreground text-base truncate">
                                {item.nickname}
                              </div>
                              <div className="font-mono text-xs text-muted-foreground tabular-nums">
                                {item.uid}
                              </div>
                            </div>
                          </div>
                          <ServerTag serverId={item.server_id} />
                        </div>

                        <div className="rounded-xl bg-muted/40 p-3 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-mono text-xs font-semibold bg-background/70 px-2 py-0.5 rounded border border-border/60 text-foreground inline-flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                              {item.game_day}
                            </span>
                            {renderCheckinStatusBadge(item.status)}
                          </div>

                          {item.api_message && (
                            <div className="text-xs text-muted-foreground font-sans break-words">
                              {item.api_message}
                            </div>
                          )}

                          <div className="font-mono text-xs text-muted-foreground">
                            {formatLocalizedTimeWithTz(item.created_at, "vi")}{" "}
                            {formatLocalizedDate(item.created_at, "vi")}
                          </div>
                        </div>

                        {(item.status === "FAILED" || item.status === "INELIGIBLE") &&
                        item.game_day === todayUtc ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRetrySingle(item)}
                            loading={retryingId === item.id}
                            loadingText="Đang thử..."
                            disabled={retryingId === item.id || isRetryingAll}
                            className="w-full min-h-[44px] text-xs font-bold text-primary border-primary/35 hover:bg-primary/10 gap-1.5 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Điểm danh lại</span>
                          </Button>
                        ) : item.status === "FAILED" || item.status === "INELIGIBLE" ? (
                          <div className="text-xs text-muted-foreground font-mono italic">
                            Đã đóng sổ
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : isLoading ? (
                  <div className="p-6 text-center text-xs text-muted-foreground">
                    Đang tải lịch sử điểm danh...
                  </div>
                ) : (
                  <AdminEmptyState
                    title="Không tìm thấy lịch sử điểm danh"
                    description="Không có bản ghi điểm danh nào khớp với tiêu chí tìm kiếm hoặc ngày được chọn."
                    onClearFilters={handleClearFilters}
                  />
                )
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted/40 text-muted-foreground uppercase text-xs tracking-wider border-b border-border/50 font-heading font-bold whitespace-nowrap">
                      <tr>
                        <th className="px-4 py-3">Tài Khoản / UID</th>
                        <th className="px-4 py-3">Máy Chủ</th>
                        <th className="px-4 py-3">Ngày Điểm Danh</th>
                        <th className="px-4 py-3">Trạng Thái</th>
                        <th className="px-4 py-3">Phản Hồi Hệ Thống Game</th>
                        <th className="px-4 py-3">Thời Gian Thực Hiện</th>
                        <th className="px-4 py-3 text-right">Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40 text-card-foreground">
                      {isLoading && paginatedCheckins.length === 0 ? (
                        <TableSkeletonRows rows={pageSize > 10 ? 10 : pageSize} columns={7} />
                      ) : paginatedCheckins.length > 0 ? (
                        paginatedCheckins.map((item) => (
                          <tr key={item.id} className="hover:bg-muted/30 transition-colors group">
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <AccountAvatar nickname={item.nickname} size="sm" />
                                <div className="min-w-0">
                                  <div className="font-bold text-foreground text-sm truncate">
                                    {item.nickname}
                                  </div>
                                  <div className="font-mono text-xs text-muted-foreground tabular-nums">
                                    {item.uid}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <ServerTag serverId={item.server_id} />
                            </td>

                            <td className="px-4 py-3.5">
                              <span className="font-mono text-xs font-semibold bg-muted/60 px-2.5 py-0.5 rounded border border-border/60 text-foreground inline-flex items-center gap-1.5 w-fit">
                                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                                {item.game_day}
                              </span>
                            </td>

                            <td className="px-4 py-3.5">{renderCheckinStatusBadge(item.status)}</td>

                            <td className="px-4 py-3.5 max-w-xs text-xs text-muted-foreground">
                              {item.api_message ? (
                                <div className="flex items-center gap-1.5">
                                  {item.status === "FAILED" ? (
                                    <AlertCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                                  ) : item.status === "INELIGIBLE" ? (
                                    <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                                  ) : item.status === "ALREADY_CHECKED" ? (
                                    <AlertCircle className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                                  ) : null}
                                  <span className="truncate" title={item.api_message}>
                                    {item.api_message}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-muted-foreground/60">—</span>
                              )}
                            </td>

                            <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground tabular-nums">
                              {formatLocalizedTimeWithTz(item.created_at, "vi")}{" "}
                              {formatLocalizedDate(item.created_at, "vi")}
                            </td>

                            <td className="px-4 py-3.5 text-right">
                              {(item.status === "FAILED" || item.status === "INELIGIBLE") &&
                              item.game_day === todayUtc ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleRetrySingle(item)}
                                  loading={retryingId === item.id}
                                  loadingText="Đang thử..."
                                  disabled={retryingId === item.id || isRetryingAll}
                                  className="h-9 px-3 text-xs font-bold text-primary border-primary/30 hover:bg-primary/10 gap-1.5 cursor-pointer"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>Điểm danh lại</span>
                                </Button>
                              ) : item.status === "FAILED" || item.status === "INELIGIBLE" ? (
                                <span className="text-xs text-muted-foreground font-mono italic">
                                  Đã đóng sổ
                                </span>
                              ) : item.status === "ALREADY_CHECKED" ? (
                                <span className="text-xs text-sky-700 dark:text-sky-400 font-mono italic">
                                  Tự điểm danh
                                </span>
                              ) : item.status === "PENDING" ? (
                                <span className="text-xs text-amber-700 dark:text-amber-400 font-mono italic">
                                  Chờ tới giờ
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground font-mono italic">
                                  Hoàn thành
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} className="p-0">
                            <AdminEmptyState
                              title="Không tìm thấy lịch sử điểm danh"
                              description="Không có bản ghi điểm danh nào khớp với tiêu chí tìm kiếm hoặc ngày được chọn."
                              onClearFilters={handleClearFilters}
                            />
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </TableContainer>
          )}

          <AdminPagination
            currentPage={currentPage}
            totalPages={effectiveTotalPages}
            totalItems={effectiveTotalItems}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
