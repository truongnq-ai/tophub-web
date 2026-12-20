"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Receipt,
  Search,
  Check,
  Copy,
  Clock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Wallet,
  TrendingUp,
  Crown,
  CalendarClock,
  Globe,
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
import { getAdminAccountPaymentsAction } from "@/actions/admin";
import type {
  AdminAccountItem,
  AdminAccountPaymentsSummary,
  AdminPaymentOrderItem,
  SpenderTier,
} from "@/types/api";
import { AccountAvatar } from "./account-avatar";
import { ServerTag } from "./server-tag";
import { AdminPagination } from "./pagination";
import { formatLocalizedDateTime } from "@/lib/timezone";

interface AccountPaymentsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: AdminAccountItem | null;
}

export function formatVndCurrency(amount: number): string {
  return `${(amount || 0).toLocaleString("vi-VN")} ₫`;
}

export function formatPaymentMethodLabel(method: string): string {
  switch (method) {
    case "QR_9PAY":
      return "QR 9Pay";
    case "QR_9PAY_MOMO":
      return "MoMo QR";
    case "ZALO_PAY":
      return "ZaloPay";
    case "QR_DEEPLINK":
      return "QR Banking";
    case "OFFICIAL_STORE":
      return "Official Store (Web Quốc Tế)";
    default:
      return method || "Khác";
  }
}

const ISO_WITH_TZ_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

export function formatPaymentTimestamp(
  value?: string | null,
  locale: string = "vi",
  emptyLabel: string = "Chưa phát sinh"
): string {
  const trimmed = value?.trim();
  if (!trimmed) return emptyLabel;
  if (ISO_WITH_TZ_REGEX.test(trimmed)) {
    return formatLocalizedDateTime(trimmed, locale);
  }
  return trimmed;
}

export function AccountPaymentsDialog({
  open,
  onOpenChange,
  account,
}: AccountPaymentsDialogProps) {
  const { toast } = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [orders, setOrders] = useState<AdminPaymentOrderItem[]>([]);
  const [summary, setSummary] = useState<AdminAccountPaymentsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterChannel, setFilterChannel] = useState<string>("ALL");
  const [filterMethod, setFilterMethod] = useState<string>("ALL");
  const [copiedTxn, setCopiedTxn] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const requestIdRef = useRef(0);
  const accountId = account?.id ?? null;

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = search.trim();
      setDebouncedSearch((prev) => {
        if (prev !== next) {
          setCurrentPage(1);
        }
        return next;
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setOrders([]);
    setSummary(null);
    setErrorMessage(null);
    setSearch("");
    setDebouncedSearch("");
    setFilterChannel("ALL");
    setFilterMethod("ALL");
    setCurrentPage(1);
    setTotalItems(0);
    setTotalPages(1);
  }, [open, accountId]);

  const loadPayments = React.useCallback(
    async (forceRefresh = false) => {
      if (!open || !accountId) return;
      const reqId = ++requestIdRef.current;

      if (forceRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const res = await getAdminAccountPaymentsAction(accountId, {
          page: currentPage,
          limit: pageSize,
          channel: filterChannel !== "ALL" ? filterChannel : undefined,
          method: filterMethod !== "ALL" ? filterMethod : undefined,
          search: debouncedSearch || undefined,
          refresh: forceRefresh || undefined,
        });

        if (reqId !== requestIdRef.current) return;

        if (res && res.success && res.data) {
          setOrders(res.data.items ?? []);
          setTotalItems(res.data.total ?? 0);
          setTotalPages(res.data.total_pages ?? 1);
          setSummary(res.data.summary ?? null);
          if (forceRefresh) {
            toastRef.current({
              title: "Đã làm mới lịch sử nạp",
              description: `Cập nhật thành công dữ liệu từ Funtap & Official Store cho ${account?.nickname || accountId}`,
            });
          }
        } else {
          setErrorMessage(
            res?.error?.message || "Không thể tải lịch sử nạp từ cổng Funtap"
          );
        }
      } catch {
        if (reqId === requestIdRef.current) {
          setErrorMessage("Lỗi kết nối khi tra cứu lịch sử nạp Funtap");
        }
      } finally {
        if (reqId === requestIdRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [
      open,
      accountId,
      account?.nickname,
      currentPage,
      pageSize,
      filterChannel,
      filterMethod,
      debouncedSearch,
    ]
  );

  useEffect(() => {
    void loadPayments(false);
  }, [loadPayments]);

  const handleCopyTxn = (txnNo: string) => {
    navigator.clipboard?.writeText?.(txnNo)?.catch(() => {});
    setCopiedTxn(txnNo);
    toast({
      title: "Đã sao chép mã giao dịch",
      description: `Mã ${txnNo} đã được lưu vào clipboard`,
    });
    setTimeout(() => setCopiedTxn(null), 2000);
  };

  const renderSpenderTierBadge = (tier?: SpenderTier) => {
    switch (tier) {
      case "MEGA_WHALE":
        return (
          <Badge className="bg-gradient-to-r from-rose-500 to-amber-500 text-zinc-950 font-black text-xs gap-1 shadow-sm">
            <Crown className="h-3.5 w-3.5" />
            MEGA WHALE
          </Badge>
        );
      case "WHALE":
        return (
          <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-zinc-950 font-black text-xs gap-1 shadow-sm">
            <Crown className="h-3.5 w-3.5" />
            WHALE / VIP
          </Badge>
        );
      case "DOLPHIN":
        return (
          <Badge className="bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30 font-bold text-xs gap-1">
            <TrendingUp className="h-3.5 w-3.5" />
            DOLPHIN
          </Badge>
        );
      case "PAYER":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold text-xs">
            PAYER
          </Badge>
        );
      case "F2P":
      default:
        return (
          <Badge variant="outline" className="text-muted-foreground border-border/60 text-xs">
            F2P (0 ₫)
          </Badge>
        );
    }
  };

  const getMethodBadge = (method: string) => {
    const label = formatPaymentMethodLabel(method);
    if (method === "OFFICIAL_STORE") {
      return (
        <Badge className="bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/35 text-xs font-bold">
          {label}
        </Badge>
      );
    }
    if (method === "QR_9PAY_MOMO") {
      return (
        <Badge className="bg-pink-500/15 text-pink-700 dark:text-pink-300 border border-pink-500/30 text-xs font-bold">
          {label}
        </Badge>
      );
    }
    if (method === "ZALO_PAY") {
      return (
        <Badge className="bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 text-xs font-bold">
          {label}
        </Badge>
      );
    }
    if (method === "QR_DEEPLINK") {
      return (
        <Badge className="bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 text-xs font-bold">
          {label}
        </Badge>
      );
    }
    return (
      <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-xs font-bold">
        {label}
      </Badge>
    );
  };

  const funtapExternalUrl = account
    ? `https://nap.funtap.games/transaction-history?game_id=1453&character_id=${account.uid}`
    : "https://nap.funtap.games/top-heroes";

  const allTabCount = summary?.fetched_orders ?? summary?.total_orders ?? totalItems;
  const resolvedCountry = summary?.country || account?.country;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-24px)] max-w-3xl max-h-[92dvh] flex flex-col gap-0 overflow-hidden p-0 rounded-2xl bg-card border border-border/80 shadow-2xl">
        {/* Tầng 1: Compact Fixed Header */}
        <DialogHeader className="p-4 pb-3 sm:p-6 sm:pb-3 border-b border-border/50 space-y-2.5 shrink-0 text-left">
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
                  <Receipt className="h-5 w-5 text-amber-500 shrink-0" />
                  <span className="truncate">
                    Lịch Sử Nạp Game (Funtap) &amp; Official Store
                  </span>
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
                    <span className="inline-flex items-center gap-1.5 flex-wrap">
                      <ServerTag serverId={account.server_id} />
                      {resolvedCountry && resolvedCountry !== "UNKNOWN" && (
                        <span className="inline-flex items-center gap-1 rounded border border-border/70 bg-muted/50 px-1.5 py-0.5 text-xs font-semibold text-foreground">
                          <Globe className="h-3 w-3 text-sky-500" />
                          {resolvedCountry}
                        </span>
                      )}
                    </span>
                  </DialogDescription>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {summary && renderSpenderTierBadge(summary.spender_tier)}

              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadPayments(true)}
                disabled={isLoading || isRefreshing}
                className="min-h-[44px] sm:min-h-[36px] px-3 text-xs font-semibold gap-1.5 border-border/60 cursor-pointer"
                title="Làm mới dữ liệu trực tiếp từ Funtap & Official Store"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-primary" : ""}`}
                />
                <span>Làm mới</span>
              </Button>

              <a
                href={funtapExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Mở trang lịch sử nạp gốc trên nap.funtap.games"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:h-9 sm:w-9 rounded-lg border border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
              >
                <ExternalLink className="h-4 w-4" />
                <span className="sr-only">Mở trang Funtap</span>
              </a>
            </div>
          </div>
        </DialogHeader>

        {/* Tầng 2: Unified Mobile Scrollable Body / Desktop Split Container */}
        <div
          data-testid="payments-scroll-body"
          className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-4 py-3 space-y-3 sm:px-6 sm:flex sm:flex-col sm:overflow-hidden"
        >
          {/* Partial History Notice */}
          {summary?.is_partial_history && (
            <div className="sm:shrink-0 px-3 py-2.5 rounded-xl bg-amber-500/10 border-0 sm:border sm:border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-700 dark:text-amber-300">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  Đang tổng hợp {summary.fetched_orders ?? orders.length}/{summary.total_orders}{" "}
                  giao dịch gần nhất từ cổng Funtap.
                </span>
              </div>
              <a
                href={funtapExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline hover:opacity-80 shrink-0 min-h-[44px] sm:min-h-0 inline-flex items-center"
              >
                Xem toàn bộ trên Funtap
              </a>
            </div>
          )}

          {/* 4 KPI Summary Cards (2x2 on Mobile, 4 cols on Desktop) */}
          {summary && (
            <div
              data-testid="payments-kpi-grid"
              className="sm:shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5"
            >
              <div className="p-2.5 sm:p-3 rounded-xl bg-amber-500/10 border-0 sm:border sm:border-amber-500/25 space-y-1">
                <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  <span className="truncate">Tổng Tiền Đã Nạp</span>
                </div>
                <div className="text-sm sm:text-lg font-black font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                  {formatVndCurrency(summary.total_amount_vnd)}
                </div>
                <div className="text-xs text-muted-foreground font-sans space-y-0.5 tabular-nums">
                  <div>
                    Funtap: {formatVndCurrency(summary.funtap_amount_vnd ?? summary.total_amount_vnd)}
                  </div>
                  {(summary.store_amount_pts ?? 0) > 0 && (
                    <div className="text-purple-700 dark:text-purple-300">
                      Official Store: {(summary.store_amount_pts ?? 0).toLocaleString("vi-VN")} Pts
                      (≈ {formatVndCurrency(summary.store_amount_vnd_est ?? 0)})
                    </div>
                  )}
                </div>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-muted/40 border-0 sm:border sm:border-border/50 space-y-1">
                <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                  <Receipt className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  <span className="truncate">Tổng Số Giao Dịch</span>
                </div>
                <div className="text-sm sm:text-lg font-black text-foreground tabular-nums">
                  <span className="font-mono">{summary.success_orders}</span>{" "}
                  <span className="font-sans font-bold">đơn</span>
                </div>
                <div className="text-xs text-muted-foreground font-sans">
                  Trên tổng <span className="font-mono">{summary.total_orders}</span> lệnh (TB:{" "}
                  <span className="font-mono tabular-nums">
                    {formatVndCurrency(summary.average_amount_vnd)}
                  </span>
                  )
                </div>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-muted/40 border-0 sm:border sm:border-border/50 space-y-1">
                <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                  <Crown className="h-3.5 w-3.5 text-purple-500 shrink-0" />
                  <span className="truncate">Đơn Nạp Cao Nhất</span>
                </div>
                <div className="text-sm sm:text-lg font-black font-mono text-purple-700 dark:text-purple-400 tabular-nums">
                  {formatVndCurrency(summary.max_order_amount_vnd)}
                </div>
                <div
                  className="text-xs text-muted-foreground font-sans truncate"
                  title={summary.max_order_description || undefined}
                >
                  {summary.max_order_description || "Chưa có giao dịch"}
                </div>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-muted/40 border-0 sm:border sm:border-border/50 space-y-1">
                <div className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                  <span className="truncate">Lần Nạp Gần Nhất</span>
                </div>
                <div className="text-xs sm:text-sm font-bold font-mono text-foreground truncate">
                  {formatPaymentTimestamp(summary.last_payment_at, "vi", "Chưa phát sinh")}
                </div>
                <div className="text-xs text-muted-foreground font-sans truncate">
                  Đầu tiên:{" "}
                  <span className="font-mono">
                    {summary.first_payment_at ? summary.first_payment_at.slice(0, 10) : "—"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Filter Pills & Search Input */}
          <div className="sm:shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-1.5">
              {/* Channel Filter Pills */}
              <div className="inline-flex flex-wrap rounded-xl border-0 sm:border sm:border-border/60 p-1 bg-muted/40 text-xs gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setFilterChannel("ALL");
                    setCurrentPage(1);
                  }}
                  className={`min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    filterChannel === "ALL"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Tất cả kênh
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilterChannel("FUNTAP");
                    setCurrentPage(1);
                  }}
                  className={`min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    filterChannel === "FUNTAP"
                      ? "bg-emerald-600 text-white"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Funtap VN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilterChannel("OFFICIAL_STORE");
                    setCurrentPage(1);
                  }}
                  className={`min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    filterChannel === "OFFICIAL_STORE"
                      ? "bg-purple-600 text-white"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Official Store
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setFilterMethod("ALL");
                    setCurrentPage(1);
                  }}
                  className={`min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    filterMethod === "ALL"
                      ? "bg-primary text-primary-foreground font-bold shadow-xs"
                      : "bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Tất cả ({allTabCount})
                </button>

                {(summary?.methods_breakdown ?? []).map((m) => (
                  <button
                    key={m.method}
                    type="button"
                    onClick={() => {
                      setFilterMethod(m.method);
                      setCurrentPage(1);
                    }}
                    className={`min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      filterMethod === m.method
                        ? "bg-primary text-primary-foreground font-bold shadow-xs"
                        : "bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {formatPaymentMethodLabel(m.method)}
                    <span className="ml-1 opacity-80 text-xs font-mono">({m.count})</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="relative sm:w-56 shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm gói nạp, mã đơn..."
                className="min-h-[44px] sm:min-h-[36px] pl-9 text-base sm:text-xs bg-muted/30 rounded-lg"
              />
            </div>
          </div>

          {/* Transaction List */}
          <TableContainer
            isOverlayLoading={isLoading && orders.length > 0}
            overlayLabel="Đang tải lịch sử giao dịch..."
            className="border-0 sm:flex-1 sm:min-h-0 sm:flex sm:flex-col"
          >
            <div
              data-testid="payments-orders-scroll"
              className="py-1 sm:flex-1 sm:min-h-0 sm:overflow-y-auto sm:overscroll-y-contain sm:pr-1 space-y-2"
            >
              {isLoading && orders.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-xs">
                    Đang tải lịch sử nạp từ Funtap &amp; Official Store...
                  </span>
                </div>
              ) : errorMessage ? (
                <div className="py-10 text-center space-y-3">
                  <AlertCircle className="h-8 w-8 mx-auto text-rose-500 opacity-80" />
                  <p className="text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400">
                    {errorMessage}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void loadPayments(true)}
                    className="min-h-[44px] sm:min-h-[36px] px-4 text-xs font-bold cursor-pointer"
                  >
                    Thử lại
                  </Button>
                </div>
              ) : orders.length > 0 ? (
                <div className="divide-y divide-border/40 rounded-xl border-0 sm:border sm:border-border/50 overflow-hidden bg-muted/20 sm:bg-muted/10">
                  {orders.map((item) => {
                    const isOfficialStore =
                      item.channel === "OFFICIAL_STORE" ||
                      item.currency === "PTS" ||
                      item.currency === "STORE_POINT";
                    const isRefunded = String(item.status).toUpperCase() === "REFUNDED";
                    const vndEst = item.amount_vnd_est ?? item.amount;
                    const isHighValue = vndEst >= 449000;
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 hover:bg-muted/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-foreground font-sans">
                              {item.description}
                            </span>
                            {isOfficialStore ? (
                              <Badge className="bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/35 text-xs font-bold">
                                Official Store
                              </Badge>
                            ) : (
                              getMethodBadge(item.method)
                            )}
                            {isRefunded ? (
                              <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 gap-1 text-xs font-bold">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                HOÀN TIỀN
                              </Badge>
                            ) : item.is_success ? (
                              <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 gap-1 text-xs font-bold">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                THÀNH CÔNG
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-xs text-amber-700 dark:text-amber-400 border-amber-500/30"
                              >
                                TRẠNG THÁI #{item.status}
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-xs text-muted-foreground font-sans flex-wrap">
                            <span>
                              Mã GD:{" "}
                              <span className="font-mono text-foreground/90 font-semibold">
                                {item.txn_no}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyTxn(item.txn_no)}
                              title="Sao chép mã giao dịch"
                              aria-label={`Sao chép mã giao dịch ${item.txn_no}`}
                              className="min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] -my-2 sm:my-0 inline-flex items-center justify-center text-muted-foreground hover:text-primary transition-colors rounded cursor-pointer"
                            >
                              {copiedTxn === item.txn_no ? (
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                            {item.order_no && item.order_no !== item.txn_no && (
                              <>
                                <span aria-hidden="true">•</span>
                                <span>
                                  Đơn: <span className="font-mono">{item.order_no}</span>
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                          {isOfficialStore ? (
                            <div className="text-right">
                              <div
                                className={`font-mono text-sm font-black tabular-nums ${
                                  isRefunded
                                    ? "text-rose-600 dark:text-rose-400"
                                    : "text-purple-700 dark:text-purple-400"
                                }`}
                              >
                                {isRefunded ? "-" : "+"}
                                {((item.raw_amount ?? item.amount) || 0).toLocaleString("vi-VN")} Pts
                              </div>
                              <div
                                className={`font-mono text-xs tabular-nums ${
                                  isRefunded
                                    ? "text-rose-600 dark:text-rose-400"
                                    : "text-amber-700 dark:text-amber-400"
                                }`}
                              >
                                ≈ {isRefunded ? "-" : ""}
                                {formatVndCurrency(vndEst)}
                              </div>
                            </div>
                          ) : (
                            <div
                              className={`font-mono text-sm font-black tabular-nums ${
                                isRefunded
                                  ? "text-rose-600 dark:text-rose-400"
                                  : isHighValue
                                    ? "text-amber-600 dark:text-amber-400"
                                    : "text-emerald-700 dark:text-emerald-400"
                              }`}
                            >
                              {isRefunded ? "-" : "+"}
                              {formatVndCurrency(item.amount)}
                            </div>
                          )}
                          <div className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 opacity-70" />
                            <span>
                              {formatPaymentTimestamp(
                                item.completed_at || item.created_at,
                                "vi",
                                "—"
                              )}
                            </span>
                            {item.duration_seconds !== null && (
                              <span className="text-xs opacity-75">({item.duration_seconds}s)</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center text-muted-foreground space-y-2">
                  <Receipt className="h-8 w-8 mx-auto opacity-30" />
                  <p className="text-xs sm:text-sm font-semibold">
                    {search || filterMethod !== "ALL" || filterChannel !== "ALL"
                      ? "Không có giao dịch nạp nào khớp với bộ lọc hiện tại"
                      : "Tài khoản này chưa có lịch sử nạp qua cổng Funtap hoặc Official Store."}
                  </p>
                </div>
              )}
            </div>
          </TableContainer>
        </div>

        {/* Tầng 3: Compact Fixed Footer Pagination */}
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
          className="px-3 py-2 sm:px-6 sm:py-3 shrink-0 bg-card"
        />
      </DialogContent>
    </Dialog>
  );
}
