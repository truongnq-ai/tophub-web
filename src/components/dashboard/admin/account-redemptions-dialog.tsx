"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  Gift,
  Search,
  Check,
  Copy,
  Clock,
  Loader2,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableContainer } from "@/components/ui/table-loader";
import { useToast } from "@/hooks/use-toast";
import { getAdminAccountRedemptionsAction } from "@/actions/admin";
import type {
  AdminAccountItem,
  AdminRedemptionItem,
  AdminRedemptionsSummary,
} from "@/types/api";
import { extractPaginatedResult } from "./types";
import { AccountAvatar } from "./account-avatar";
import { ServerTag } from "./server-tag";
import { AdminPagination } from "./pagination";
import { formatLocalizedDateTime } from "@/lib/timezone";

interface AccountRedemptionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: AdminAccountItem | null;
}

export function AccountRedemptionsDialog({
  open,
  onOpenChange,
  account,
}: AccountRedemptionsDialogProps) {
  const { toast } = useToast();
  const [redemptions, setRedemptions] = useState<AdminRedemptionItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "ALL" | "SUCCESS" | "ALREADY_REDEEMED" | "EXPIRED" | "INELIGIBLE" | "FAILED"
  >("ALL");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Pagination & Server summary state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isServerPaginated, setIsServerPaginated] = useState(false);
  const [summary, setSummary] = useState<AdminRedemptionsSummary | null>(null);
  const requestIdRef = useRef(0);

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Reset state when dialog closes or account changes
  useEffect(() => {
    if (!open || !account) {
      setRedemptions([]);
      setErrorMessage(null);
      setSearch("");
      setDebouncedSearch("");
      setFilterStatus("ALL");
      setCurrentPage(1);
      setTotalItems(0);
      setTotalPages(1);
      setIsServerPaginated(false);
      setSummary(null);
    }
  }, [open, account]);

  const loadRedemptions = useCallback(async () => {
    if (!open || !account) return;
    const reqId = ++requestIdRef.current;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const isDefaultQuery =
        currentPage === 1 &&
        pageSize === 20 &&
        filterStatus === "ALL" &&
        !debouncedSearch;

      const res = isDefaultQuery
        ? await getAdminAccountRedemptionsAction(account.id)
        : await getAdminAccountRedemptionsAction(account.id, {
            page: currentPage,
            limit: pageSize,
            status: filterStatus !== "ALL" ? filterStatus : undefined,
            search: debouncedSearch || undefined,
          });

      if (reqId !== requestIdRef.current) return;

      if (res && res.success && res.data) {
        const norm = extractPaginatedResult<
          AdminRedemptionItem,
          AdminRedemptionsSummary
        >(res.data);

        if (norm.isServerPaginated || isDefaultQuery || norm.items.length > 0) {
          setRedemptions(norm.items);
          setTotalItems(norm.total);
          setTotalPages(norm.total_pages);
          setIsServerPaginated(norm.isServerPaginated);
          if (norm.summary) {
            setSummary(norm.summary);
          }
        }
      } else {
        setErrorMessage(
          res?.error?.message || "Không thể tải lịch sử nhận giftcode của tài khoản."
        );
      }
    } catch {
      if (reqId === requestIdRef.current) {
        setErrorMessage("Lỗi kết nối khi tải lịch sử nhận giftcode.");
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [open, account, currentPage, pageSize, filterStatus, debouncedSearch]);

  useEffect(() => {
    void loadRedemptions();
  }, [loadRedemptions]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText?.(code)?.catch(() => {});
    setCopiedCode(code);
    toast({
      title: "Đã sao chép mã Giftcode",
      description: `Mã ${code} đã được lưu vào clipboard`,
    });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const filteredRedemptions = useMemo(() => {
    return redemptions.filter((r) => {
      const matchSearch =
        !search || r.gift_code.toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === "ALL" || r.status === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [redemptions, search, filterStatus]);

  const displayRedemptions = useMemo(() => {
    if (isServerPaginated) {
      return filteredRedemptions;
    }
    const start = (currentPage - 1) * pageSize;
    return filteredRedemptions.slice(start, start + pageSize);
  }, [filteredRedemptions, isServerPaginated, currentPage, pageSize]);

  const effectiveTotalItems = isServerPaginated
    ? totalItems
    : filteredRedemptions.length;
  const effectiveTotalPages = isServerPaginated
    ? totalPages
    : Math.max(1, Math.ceil(filteredRedemptions.length / pageSize));

  const successCount = useMemo(() => {
    if (isServerPaginated && summary?.success_count !== undefined) {
      return summary.success_count + (summary.already_redeemed_count ?? 0);
    }
    return redemptions.filter(
      (r) => r.status === "SUCCESS" || r.status === "ALREADY_REDEEMED"
    ).length;
  }, [redemptions, isServerPaginated, summary]);

  const totalAccountRedemptions = useMemo(() => {
    if (isServerPaginated && summary) {
      return summary.total_redemptions;
    }
    return redemptions.length;
  }, [redemptions.length, isServerPaginated, summary]);

  const getTabStatusCount = (
    statusId: "SUCCESS" | "ALREADY_REDEEMED" | "EXPIRED" | "INELIGIBLE" | "FAILED"
  ) => {
    if (isServerPaginated && summary) {
      if (statusId === "SUCCESS" && summary.success_count !== undefined) {
        return summary.success_count;
      }
      if (
        statusId === "ALREADY_REDEEMED" &&
        summary.already_redeemed_count !== undefined
      ) {
        return summary.already_redeemed_count;
      }
      if (statusId === "EXPIRED" && summary.expired_count !== undefined) {
        return summary.expired_count;
      }
      if (statusId === "INELIGIBLE" && summary.ineligible_count !== undefined) {
        return summary.ineligible_count;
      }
      if (statusId === "FAILED") {
        return summary.failed_count;
      }
    }
    return redemptions.filter((r) => r.status === statusId).length;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SUCCESS":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 gap-1 text-xs font-bold">
            <CheckCircle2 className="h-3.5 w-3.5" />
            THÀNH CÔNG
          </Badge>
        );
      case "ALREADY_REDEEMED":
        return (
          <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 gap-1 text-xs font-bold">
            <CheckCircle2 className="h-3.5 w-3.5" />
            ĐÃ NHẬN TRƯỚC
          </Badge>
        );
      case "EXPIRED":
        return (
          <Badge className="bg-muted text-muted-foreground border border-border gap-1 text-xs font-bold">
            <Clock className="h-3.5 w-3.5" />
            HẾT HẠN
          </Badge>
        );
      case "INELIGIBLE":
        return (
          <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 gap-1 text-xs font-bold">
            <AlertCircle className="h-3.5 w-3.5" />
            CHƯA ĐỦ ĐK
          </Badge>
        );
      case "FAILED":
      default:
        return (
          <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 gap-1 text-xs font-bold">
            <XCircle className="h-3.5 w-3.5" />
            THẤT BÀI
          </Badge>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-24px)] max-w-2xl max-h-[92dvh] flex flex-col gap-0 overflow-hidden p-0 rounded-2xl bg-card border border-border/80 shadow-2xl">
        {/* Tầng 1: Compact Fixed Header */}
        <DialogHeader className="p-4 pb-3 sm:p-6 sm:pb-3 border-b border-border/50 shrink-0 text-left">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              {account && (
                <AccountAvatar
                  nickname={account.nickname}
                  isPro={account.active_plan === "PRO"}
                  size="md"
                />
              )}
              <div className="min-w-0 flex-1">
                <DialogTitle className="pr-8 text-base sm:text-lg font-bold font-heading text-foreground flex items-center gap-2">
                  <Gift className="h-5 w-5 text-amber-500 shrink-0" />
                  <span className="truncate">Lịch Sử Nhận Giftcode</span>
                </DialogTitle>
                {account && (
                  <DialogDescription className="text-xs text-muted-foreground flex items-center gap-x-2 gap-y-1 mt-1 flex-wrap">
                    <span className="font-semibold text-foreground">
                      {account.nickname || "Vô danh"}
                    </span>
                    <span aria-hidden="true">•</span>
                    <span>
                      UID:{" "}
                      <span className="font-mono font-semibold text-foreground/90">
                        {account.uid}
                      </span>
                    </span>
                    <ServerTag serverId={account.server_id} />
                  </DialogDescription>
                )}
              </div>
            </div>

            <Badge
              variant="secondary"
              className="font-mono text-xs font-bold shrink-0 w-fit"
            >
              {successCount}/{totalAccountRedemptions} Mã Thành Công
            </Badge>
          </div>
        </DialogHeader>

        {/* Tầng 2: Unified Mobile Scrollable Body / Desktop Split Scroll */}
        <div
          data-testid="redemptions-scroll-body"
          className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-4 py-3 space-y-3 sm:px-6 sm:flex sm:flex-col sm:overflow-hidden"
        >
          {/* Quick Filter Tabs & Search Bar */}
          <div className="sm:shrink-0 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "ALL", label: "Tất cả" },
                  { id: "SUCCESS", label: "Thành công" },
                  { id: "ALREADY_REDEEMED", label: "Đã nhận" },
                  { id: "EXPIRED", label: "Hết hạn" },
                  { id: "INELIGIBLE", label: "Chưa đủ ĐK" },
                  { id: "FAILED", label: "Lỗi" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilterStatus(tab.id);
                    setCurrentPage(1);
                  }}
                  className={`min-h-[44px] sm:min-h-[32px] px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    filterStatus === tab.id
                      ? "bg-primary text-primary-foreground font-bold shadow-xs"
                      : "bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                  {tab.id !== "ALL" && (
                    <span className="ml-1 opacity-80 text-xs font-mono">
                      ({getTabStatusCount(tab.id)})
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm mã..."
                className="min-h-[44px] sm:min-h-[36px] pl-9 text-base sm:text-xs bg-muted/30 rounded-lg"
              />
            </div>
          </div>

          {/* List Content */}
          <TableContainer
            isOverlayLoading={isLoading && redemptions.length > 0}
            overlayLabel="Đang tải lịch sử giftcode..."
            className="border-0 sm:flex-1 sm:min-h-0 sm:flex sm:flex-col"
          >
            <div
              data-testid="redemptions-list-scroll"
              className="py-1 sm:flex-1 sm:min-h-0 sm:overflow-y-auto sm:overscroll-y-contain sm:pr-1 space-y-2"
            >
              {isLoading && redemptions.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-xs">Đang tải lịch sử giftcode...</span>
                </div>
              ) : errorMessage ? (
                <div className="py-10 text-center space-y-3">
                  <AlertTriangle className="h-8 w-8 mx-auto text-rose-500 opacity-80" />
                  <p className="text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400">
                    {errorMessage}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void loadRedemptions()}
                    className="min-h-[44px] sm:min-h-[36px] px-4 text-xs font-bold gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Thử lại</span>
                  </Button>
                </div>
              ) : displayRedemptions.length > 0 ? (
                <div className="divide-y divide-border/40 rounded-xl border-0 sm:border sm:border-border/50 overflow-hidden bg-muted/20 sm:bg-muted/10">
                  {displayRedemptions.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 hover:bg-muted/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-sm tracking-wide text-foreground">
                            {item.gift_code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(item.gift_code)}
                            title="Sao chép mã"
                            aria-label={`Sao chép mã ${item.gift_code}`}
                            className="min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] -my-2 sm:my-0 inline-flex items-center justify-center text-muted-foreground hover:text-primary transition-colors rounded hover:bg-muted/80 cursor-pointer"
                          >
                            {copiedCode === item.gift_code ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          {getStatusBadge(item.status)}
                        </div>
                        {item.api_message && (
                          <p className="text-xs text-muted-foreground break-words">
                            {item.api_message}
                          </p>
                        )}
                      </div>

                      <div className="sm:text-right shrink-0">
                        <div className="text-xs text-muted-foreground font-mono flex items-center gap-1 sm:justify-end">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{formatLocalizedDateTime(item.created_at, "vi")}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-muted-foreground space-y-2">
                  <Gift className="h-8 w-8 mx-auto opacity-30" />
                  <p className="text-xs sm:text-sm font-semibold">
                    {search || filterStatus !== "ALL"
                      ? "Không có giftcode nào khớp với bộ lọc hiện tại"
                      : "Tài khoản này chưa có lịch sử nhận giftcode nào"}
                  </p>
                </div>
              )}
            </div>
          </TableContainer>
        </div>

        {/* Tầng 3: Compact Fixed Footer Pagination */}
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
          className="px-3 py-2 sm:px-6 sm:py-3 shrink-0 bg-card"
        />
      </DialogContent>
    </Dialog>
  );
}
