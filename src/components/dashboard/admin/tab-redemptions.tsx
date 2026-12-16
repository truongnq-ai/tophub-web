"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  Search,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Clock,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  getAdminRedemptionsAction,
  retryAdminRedemptionAction,
  retryAllAdminRedemptionsAction,
} from "@/actions/admin";
import {
  extractPaginatedResult,
  type AdminRedemption,
  type AdminRedemptionsSummary,
} from "./types";
import { AccountAvatar } from "./account-avatar";
import { ServerTag } from "./server-tag";
import { AdminPagination } from "./pagination";
import { AdminEmptyState } from "./empty-state";
import { TableContainer, TableSkeletonRows } from "@/components/ui/table-loader";
import { formatServerCode } from "@/lib/utils";
import { formatLocalizedDate, formatLocalizedTimeWithTz } from "@/lib/timezone";

type RedemptionFilterStatus =
  | "ALL"
  | "SUCCESS"
  | "ALREADY_REDEEMED"
  | "EXPIRED"
  | "INELIGIBLE"
  | "FAILED";

interface TabRedemptionsProps {
  refreshSignal?: number;
}

function renderRedemptionStatusBadge(status: AdminRedemption["status"]) {
  if (status === "SUCCESS") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300 font-semibold bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
        <CheckCircle2 className="h-3.5 w-3.5" />
        THÀNH CÔNG
      </span>
    );
  }
  if (status === "ALREADY_REDEEMED") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300 font-semibold bg-amber-500/15 px-2.5 py-0.5 rounded-full border border-amber-500/30">
        <AlertCircle className="h-3.5 w-3.5" />
        ĐÃ NHẬN TRƯỚC ĐÓ
      </span>
    );
  }
  if (status === "EXPIRED") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-semibold bg-muted px-2.5 py-0.5 rounded-full border border-border">
        <Clock className="h-3.5 w-3.5" />
        HẾT HẠN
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
  return (
    <span className="inline-flex items-center gap-1 text-xs text-rose-700 dark:text-rose-300 font-semibold bg-rose-500/15 px-2.5 py-0.5 rounded-full border border-rose-500/30">
      <XCircle className="h-3.5 w-3.5" />
      THẤT BÀI
    </span>
  );
}

export function TabRedemptions({ refreshSignal }: TabRedemptionsProps = {}) {
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [redemptions, setRedemptions] = useState<AdminRedemption[]>([]);
  const [summary, setSummary] = useState<AdminRedemptionsSummary | undefined>(undefined);
  const [totalItems, setTotalItems] = useState(0);
  const [isServerPaginated, setIsServerPaginated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<RedemptionFilterStatus>("ALL");
  const [filterCode, setFilterCode] = useState<string>("ALL");
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [isRetryingAll, setIsRetryingAll] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const requestIdRef = useRef(0);
  const prevRefreshSignalRef = useRef(refreshSignal);

  // Debounce search (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchRedemptions = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    try {
      setIsLoading(true);
      setLoadError(null);
      const res = await getAdminRedemptionsAction({
        page: currentPage,
        limit: pageSize,
        status: filterStatus !== "ALL" ? filterStatus : undefined,
        code: filterCode !== "ALL" ? filterCode : undefined,
        search: debouncedSearch || undefined,
      });
      if (reqId !== requestIdRef.current) return;
      if (res.success && res.data) {
        const norm = extractPaginatedResult(res.data, currentPage, pageSize);
        setRedemptions(norm.items);
        setTotalItems(norm.total);
        setIsServerPaginated(norm.isServerPaginated);
        if (norm.summary) {
          setSummary(norm.summary);
        }
      } else {
        setLoadError(
          res.error?.message || "Không thể tải lịch sử đổi giftcode từ máy chủ."
        );
      }
    } catch {
      if (reqId === requestIdRef.current) {
        setLoadError("Lỗi kết nối khi tải lịch sử đổi giftcode.");
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [currentPage, pageSize, filterStatus, filterCode, debouncedSearch]);

  useEffect(() => {
    void fetchRedemptions();
  }, [fetchRedemptions]);

  useEffect(() => {
    if (refreshSignal !== undefined && refreshSignal !== prevRefreshSignalRef.current) {
      prevRefreshSignalRef.current = refreshSignal;
      void fetchRedemptions();
    }
  }, [refreshSignal, fetchRedemptions]);

  const uniqueCodes = useMemo(() => {
    return Array.from(
      new Set([
        ...(summary?.distinct_codes || []),
        ...redemptions.map((r) => r.gift_code).filter(Boolean),
      ])
    );
  }, [summary, redemptions]);

  const handleRetrySingle = async (item: AdminRedemption) => {
    setRetryingId(item.id);
    try {
      const res = await retryAdminRedemptionAction(item.id);
      if (res.success && Boolean(res.data?.queued)) {
        toast({
          title: "Đã đưa vào hàng đợi ưu tiên",
          description:
            res.data?.api_message ||
            `Đã đẩy mã ${item.gift_code} cho ${item.nickname} (${item.uid}) vào hàng đợi bot worker.`,
        });
        setTimeout(() => void fetchRedemptions(), 4000);
        return;
      }

      const isSuccess = res.success && res.data?.status === "SUCCESS";
      const isAlready = res.success && res.data?.status === "ALREADY_REDEEMED";
      const isExpired = res.success && res.data?.status === "EXPIRED";
      const isIneligible = res.success && res.data?.status === "INELIGIBLE";
      const newStatus: AdminRedemption["status"] = isSuccess
        ? "SUCCESS"
        : isAlready
          ? "ALREADY_REDEEMED"
          : isExpired
            ? "EXPIRED"
            : isIneligible
              ? "INELIGIBLE"
              : "FAILED";
      const apiMessage =
        res.data?.api_message ||
        (isSuccess
          ? "Thành công: Đã kích hoạt qua bot worker"
          : isAlready
            ? "Đã nhận quà từ trước"
            : isExpired
              ? "Mã quà tặng đã hết hạn"
              : isIneligible
                ? "Tài khoản chưa đủ điều kiện nhận quà từ máy chủ game"
                : "Đổi mã thất bại");

      setRedemptions((prev) =>
        prev.map((r) =>
          r.id === item.id
            ? {
                ...r,
                status: newStatus,
                api_message: apiMessage,
                created_at: new Date().toISOString(),
              }
            : r
        )
      );

      toast({
        title: isSuccess
          ? "Kích hoạt thành công"
          : isAlready
            ? "Đã có quà từ trước"
            : isExpired
              ? "Mã hết hạn"
              : isIneligible
                ? "Chưa đủ điều kiện nhận quà"
                : "Thử lại thất bại",
        description: `Mã ${item.gift_code} cho tài khoản ${item.nickname} (${item.uid}): ${apiMessage}`,
        variant: isSuccess || isAlready ? "default" : "destructive",
      });
    } catch {
      toast({
        title: "Không thể thử lại",
        description: "Không thể kết nối tới máy chủ để thử lại mã quà tặng.",
        variant: "destructive",
      });
    } finally {
      setRetryingId(null);
    }
  };

  const failedCount =
    summary?.failed_count ?? redemptions.filter((r) => r.status === "FAILED").length;
  const ineligibleCount =
    summary?.ineligible_count ?? redemptions.filter((r) => r.status === "INELIGIBLE").length;

  const handleRetryAllFailed = async () => {
    const failedItems = redemptions.filter((r) => r.status === "FAILED");
    if (failedCount === 0 && failedItems.length === 0) {
      toast({
        title: "Không có mã lỗi",
        description: "Tất cả các lượt đổi giftcode hiện tại đều đã thành công.",
      });
      return;
    }

    setIsRetryingAll(true);
    try {
      const res = await retryAllAdminRedemptionsAction(filterCode !== "ALL" ? filterCode : undefined);
      if (!res.success) {
        toast({
          title: "Không thể thử lại hàng loạt",
          description: res.error?.message || "Máy chủ từ chối yêu cầu thử lại.",
          variant: "destructive",
        });
        return;
      }
      const count = res.data?.retried_count ?? Math.max(failedCount, failedItems.length);
      toast({
        title: "Đã đưa mã lỗi vào hàng đợi",
        description:
          res.data?.message ||
          `Đã đưa ${count} lượt đổi quà bị thất bại vào hàng đợi bot worker.`,
      });
      setTimeout(() => void fetchRedemptions(), 5000);
    } catch {
      toast({
        title: "Không thể thử lại hàng loạt",
        description: "Không thể kết nối tới máy chủ.",
        variant: "destructive",
      });
    } finally {
      setIsRetryingAll(false);
    }
  };

  const filteredRedemptions = useMemo(() => {
    const q = search.toLowerCase();
    return redemptions.filter((r) => {
      const matchesSearch =
        r.uid.toLowerCase().includes(q) ||
        r.nickname.toLowerCase().includes(q) ||
        r.gift_code.toLowerCase().includes(q) ||
        r.server_id.toLowerCase().includes(q) ||
        formatServerCode(r.server_id).toLowerCase().includes(q);

      const matchesStatus = filterStatus === "ALL" || r.status === filterStatus;
      const matchesCode = filterCode === "ALL" || r.gift_code === filterCode;

      return matchesSearch && matchesStatus && matchesCode;
    });
  }, [redemptions, search, filterStatus, filterCode]);

  const isPendingClientFilter = search.trim() !== debouncedSearch;
  const effectiveTotalItems =
    isServerPaginated && !isPendingClientFilter ? totalItems : filteredRedemptions.length;
  const totalPages = Math.max(1, Math.ceil(effectiveTotalItems / pageSize));
  const paginatedRedemptions = useMemo(() => {
    if (isServerPaginated) return filteredRedemptions;
    const start = (currentPage - 1) * pageSize;
    return filteredRedemptions.slice(start, start + pageSize);
  }, [filteredRedemptions, isServerPaginated, currentPage, pageSize]);

  const totalRedemptionsInDb =
    summary?.total_redemptions ?? Math.max(effectiveTotalItems, redemptions.length);

  const handleClearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setFilterStatus("ALL");
    setFilterCode("ALL");
    setCurrentPage(1);
  };

  return (
    <Card className="border border-border/60 bg-card/85 backdrop-blur-md rounded-2xl overflow-hidden shadow-lg">
      <CardHeader className="pb-4 border-b border-border/50 space-y-4">
        {/* Tier 1: Full-width Title + Summary Badges + Retry All */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-lg sm:text-xl font-bold font-heading text-card-foreground">
                Lịch Sử Đổi Giftcode
              </CardTitle>
              <Badge variant="secondary" className="font-mono text-xs font-bold tabular-nums">
                {effectiveTotalItems}/{totalRedemptionsInDb}
              </Badge>
              {failedCount > 0 && (
                <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-xs font-semibold">
                  {failedCount} mã lỗi
                </Badge>
              )}
              {ineligibleCount > 0 && (
                <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold">
                  {ineligibleCount} chưa đủ ĐK
                </Badge>
              )}
            </div>
            <CardDescription className="text-xs sm:text-sm text-muted-foreground font-sans">
              Theo dõi chi tiết kết quả bot kích hoạt mã quà tặng cho từng người chơi và xử lý lỗi.
            </CardDescription>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleRetryAllFailed}
            loading={isRetryingAll}
            loadingText="Đang thử lại..."
            disabled={isRetryingAll || failedCount === 0 || retryingId !== null}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 gap-1.5 text-xs font-bold border-rose-500/35 text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 shadow-xs shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Thử Lại Tất Cả Lỗi ({failedCount})</span>
          </Button>
        </div>

        {/* Tier 2: Search + Code Select + Compact Responsive Status Filter Chips */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Tìm UID, tên, mã quà..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="min-h-[44px] sm:min-h-[40px] text-base sm:text-sm pl-9 bg-background border-border/60 font-sans"
              />
            </div>

            <select
              value={filterCode}
              onChange={(e) => {
                setFilterCode(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Lọc theo mã quà tặng"
              className="min-h-[44px] sm:min-h-[40px] rounded-md border border-border/60 bg-background px-3 py-1.5 text-sm sm:text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring font-mono cursor-pointer"
            >
              <option value="ALL">Tất cả mã ({uniqueCodes.length})</option>
              {uniqueCodes.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border/60 p-1 bg-muted/40">
            {(
              [
                { id: "ALL", label: "Tất cả", active: "bg-primary text-primary-foreground" },
                { id: "SUCCESS", label: "Thành công", active: "bg-emerald-600 text-white" },
                { id: "ALREADY_REDEEMED", label: "Đã có quà", active: "bg-amber-500 text-zinc-950" },
                { id: "EXPIRED", label: "Hết hạn", active: "bg-foreground text-background" },
                {
                  id: "INELIGIBLE",
                  label: `Chưa đủ ĐK (${ineligibleCount})`,
                  active: "bg-amber-600 text-white",
                },
                { id: "FAILED", label: `Lỗi (${failedCount})`, active: "bg-rose-600 text-white" },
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

        {isRetryingAll && (
          <div className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs flex items-center text-rose-700 dark:text-rose-300 animate-pulse">
            <span className="flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>
                Đang kích hoạt bot thử lại tất cả lượt đổi mã bị lỗi (concurrency: 3, delay jitter)...
              </span>
            </span>
          </div>
        )}
      </CardHeader>

      <CardContent className="p-0">
        {loadError ? (
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-rose-500/10 border-b border-rose-500/20 text-sm">
            <div className="flex items-start gap-2.5 text-rose-700 dark:text-rose-300">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold">Không thể tải dữ liệu đổi Giftcode</div>
                <div className="text-xs opacity-90">{loadError}</div>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void fetchRedemptions()}
              className="min-h-[44px] sm:min-h-[38px] px-4 text-xs font-bold border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-500/15 gap-1.5 shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Thử lại</span>
            </Button>
          </div>
        ) : (
          <TableContainer
            isOverlayLoading={isLoading && paginatedRedemptions.length > 0}
            overlayLabel="Đang tải lịch sử đổi mã..."
            className="border-0 rounded-none"
          >
            {isMobile ? (
              paginatedRedemptions.length > 0 ? (
                <div className="divide-y divide-border/60">
                  {paginatedRedemptions.map((item) => (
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
                          <span className="font-mono font-bold text-xs bg-background/80 px-2.5 py-0.5 rounded border border-border/60 text-foreground">
                            {item.gift_code}
                          </span>
                          {renderRedemptionStatusBadge(item.status)}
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

                      {(item.status === "FAILED" || item.status === "INELIGIBLE") && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRetrySingle(item)}
                          loading={retryingId === item.id}
                          loadingText="Đang thử..."
                          disabled={retryingId === item.id || isRetryingAll}
                          className="w-full min-h-[44px] text-xs font-bold text-rose-700 dark:text-rose-300 border-rose-500/35 hover:bg-rose-500/10 gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Thử lại</span>
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              ) : isLoading ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Đang tải lịch sử đổi mã...
                </div>
              ) : (
                <AdminEmptyState
                  title="Không tìm thấy lịch sử đổi mã"
                  description="Chưa có dữ liệu nào khớp với các điều kiện lọc hoặc từ khóa tìm kiếm."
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
                      <th className="px-4 py-3">Mã Giftcode</th>
                      <th className="px-4 py-3">Trạng Thái</th>
                      <th className="px-4 py-3">Phản Hồi Hệ Thống Game</th>
                      <th className="px-4 py-3">Thời Gian</th>
                      <th className="px-4 py-3 text-right">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40 text-card-foreground">
                    {isLoading && paginatedRedemptions.length === 0 ? (
                      <TableSkeletonRows rows={pageSize > 10 ? 10 : pageSize} columns={7} />
                    ) : paginatedRedemptions.length > 0 ? (
                      paginatedRedemptions.map((item) => (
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
                            <span className="font-mono font-bold text-xs bg-muted/60 px-2.5 py-0.5 rounded border border-border/60 text-foreground">
                              {item.gift_code}
                            </span>
                          </td>

                          <td className="px-4 py-3.5">{renderRedemptionStatusBadge(item.status)}</td>

                          <td className="px-4 py-3.5 max-w-xs text-xs text-muted-foreground">
                            <div className="flex items-center gap-1.5">
                              {item.status === "FAILED" ? (
                                <AlertCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                              ) : item.status === "ALREADY_REDEEMED" ||
                                item.status === "INELIGIBLE" ? (
                                <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                              ) : item.status === "EXPIRED" ? (
                                <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              ) : null}
                              <span className="truncate" title={item.api_message}>
                                {item.api_message}
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground tabular-nums">
                            {formatLocalizedTimeWithTz(item.created_at, "vi")}{" "}
                            {formatLocalizedDate(item.created_at, "vi")}
                          </td>

                          <td className="px-4 py-3.5 text-right">
                            {item.status === "FAILED" || item.status === "INELIGIBLE" ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRetrySingle(item)}
                                loading={retryingId === item.id}
                                loadingText="Đang thử..."
                                disabled={retryingId === item.id || isRetryingAll}
                                className="h-9 px-3 text-xs font-bold text-rose-700 dark:text-rose-300 border-rose-500/30 hover:bg-rose-500/10 gap-1.5 cursor-pointer"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Thử lại</span>
                              </Button>
                            ) : item.status === "ALREADY_REDEEMED" ? (
                              <span className="text-xs text-amber-700 dark:text-amber-400 font-mono">
                                Đã có quà
                              </span>
                            ) : item.status === "EXPIRED" ? (
                              <span className="text-xs text-muted-foreground font-mono">
                                Hết hạn
                              </span>
                            ) : (
                              <span className="text-xs text-emerald-700 dark:text-emerald-400 font-mono">
                                Đã nhận
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="p-0">
                          <AdminEmptyState
                            title="Không tìm thấy lịch sử đổi mã"
                            description="Chưa có dữ liệu nào khớp với các điều kiện lọc hoặc từ khóa tìm kiếm."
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
          totalPages={totalPages}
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
  );
}
