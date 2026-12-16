"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Crown,
  Search,
  Globe,
  Server,
  TrendingUp,
  Sparkles,
  Flame,
  AlertTriangle,
  ReceiptText,
  Filter,
  SlidersHorizontal,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableContainer, TableSkeletonRows } from "@/components/ui/table-loader";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { ServerTag } from "./server-tag";
import { AdminPagination } from "./pagination";
import {
  getAdminWhaleAnalyticsAction,
  triggerAdminPaymentsSyncAllAction,
  getAdminPaymentsSyncStatusAction,
} from "@/actions/admin";
import type {
  AdminAccountItem,
  AdminPaymentSyncJobState,
  AdminSpenderTierThresholds,
  AdminWhaleAnalyticsResponse,
  AdminWhaleLeaderboardItem,
} from "./types";

interface TabWhaleAnalyticsProps {
  onOpenAccountPayments: (account: AdminAccountItem) => void;
  refreshSignal?: number;
}

const DEFAULT_TIER_THRESHOLDS: AdminSpenderTierThresholds = {
  mega_whale_vnd: 20_000_000,
  whale_vnd: 5_000_000,
  dolphin_vnd: 1_000_000,
  payer_min_vnd: 10_000,
};

function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(amount || 0))} ₫`;
}

function formatThresholdShort(vnd: number): string {
  if (!Number.isFinite(vnd) || vnd <= 0) return "0đ";
  if (vnd >= 1_000_000) {
    const millions = vnd / 1_000_000;
    const formatted = Number.isInteger(millions)
      ? String(millions)
      : String(Number(millions.toFixed(1)));
    return `${formatted}tr`;
  }
  if (vnd >= 1_000) {
    return `${Math.round(vnd / 1_000)}k`;
  }
  return `${vnd}đ`;
}

function getTierBadge(tier: string) {
  switch (tier) {
    case "MEGA_WHALE":
      return (
        <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/40 font-semibold text-xs">
          Mega Whale
        </Badge>
      );
    case "WHALE":
      return (
        <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40 font-semibold text-xs">
          Whale
        </Badge>
      );
    case "DOLPHIN":
      return (
        <Badge className="bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/40 font-semibold text-xs">
          Dolphin
        </Badge>
      );
    case "PAYER":
      return (
        <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 font-semibold text-xs">
          Payer
        </Badge>
      );
    default:
      return (
        <Badge
          variant="outline"
          className="border-border bg-muted text-muted-foreground text-xs"
        >
          F2P
        </Badge>
      );
  }
}

function getActivityBadge(status: string) {
  if (status === "ACTIVE_SPENDER") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
        <Flame className="h-3.5 w-3.5" />
        Đang nạp tích cực
      </span>
    );
  }
  if (status === "DORMANT_WHALE") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
        <AlertTriangle className="h-3.5 w-3.5" />
        VIP ngủ đông (&gt;30 ngày)
      </span>
    );
  }
  if (status === "NORMAL") {
    return (
      <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
        Ổn định
      </span>
    );
  }
  return <span className="text-xs text-muted-foreground">--</span>;
}

export function TabWhaleAnalytics({
  onOpenAccountPayments,
  refreshSignal,
}: TabWhaleAnalyticsProps) {
  const isMobile = useIsMobile();
  const [data, setData] = useState<AdminWhaleAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<AdminPaymentSyncJobState | null>(
    null
  );
  const [triggeringSync, setTriggeringSync] = useState(false);

  // Filters
  const [countryFilter, setCountryFilter] = useState("ALL");
  const [serverFilter, setServerFilter] = useState("ALL");
  const [tierFilter, setTierFilter] = useState("ALL");
  const [activityFilter, setActivityFilter] = useState("ALL");
  const [channelFilter, setChannelFilter] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const prevRefreshSignalRef = useRef(refreshSignal);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      setAppliedSearch((prev) => {
        if (prev !== trimmed) {
          setPage(1);
          return trimmed;
        }
        return prev;
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadAnalytics = useCallback(async () => {
    if (typeof getAdminWhaleAnalyticsAction !== "function") {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminWhaleAnalyticsAction({
        country: countryFilter !== "ALL" ? countryFilter : undefined,
        server_id: serverFilter !== "ALL" ? serverFilter : undefined,
        spender_tier: tierFilter !== "ALL" ? tierFilter : undefined,
        activity_status: activityFilter !== "ALL" ? activityFilter : undefined,
        channel: channelFilter !== "ALL" ? channelFilter : undefined,
        search: appliedSearch || undefined,
        page,
        limit,
      });

      if (res?.success && res.data) {
        const fetchedData = res.data;
        setData(fetchedData);
        if (fetchedData.summary?.sync_job) {
          setSyncState((prev) => prev ?? fetchedData.summary!.sync_job);
        }
      } else {
        setError(
          res?.error?.message || "Không thể tải dữ liệu Thống Kê Nạp."
        );
      }
    } catch {
      setError("Không thể tải dữ liệu Thống Kê Nạp.");
    } finally {
      setLoading(false);
    }
  }, [
    countryFilter,
    serverFilter,
    tierFilter,
    activityFilter,
    channelFilter,
    appliedSearch,
    page,
    limit,
  ]);

  const loadSyncStatus = useCallback(async () => {
    if (typeof getAdminPaymentsSyncStatusAction !== "function") return;
    try {
      const res = await getAdminPaymentsSyncStatusAction();
      if (res?.success && res.data) {
        setSyncState(res.data);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
    void loadSyncStatus();
  }, [loadAnalytics, loadSyncStatus]);

  useEffect(() => {
    if (
      refreshSignal !== undefined &&
      refreshSignal !== prevRefreshSignalRef.current
    ) {
      prevRefreshSignalRef.current = refreshSignal;
      void loadAnalytics();
      void loadSyncStatus();
    }
  }, [refreshSignal, loadAnalytics, loadSyncStatus]);

  const isSyncRunning = Boolean(
    syncState?.status === "RUNNING" || syncState?.isRunning
  );
  const syncStatusLabel =
    syncState?.status ??
    (syncState?.isRunning
      ? "RUNNING"
      : syncState?.finishedAt
        ? "COMPLETED"
        : "IDLE");
  const syncSuccessCount =
    syncState?.successCount ?? syncState?.succeededAccounts ?? 0;
  const syncFailedCount =
    syncState?.failedCount ?? syncState?.failedAccounts ?? 0;

  useEffect(() => {
    if (!isSyncRunning) return;
    const timer = setInterval(async () => {
      if (typeof getAdminPaymentsSyncStatusAction !== "function") return;
      try {
        const res = await getAdminPaymentsSyncStatusAction();
        if (res?.success && res.data) {
          setSyncState(res.data);
          const stillRunning = Boolean(
            res.data.status === "RUNNING" || res.data.isRunning
          );
          if (!stillRunning) {
            void loadAnalytics();
          }
        }
      } catch {
        // ignore
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [isSyncRunning, loadAnalytics]);

  const handleStartSyncAll = async () => {
    if (typeof triggerAdminPaymentsSyncAllAction !== "function") return;
    setTriggeringSync(true);
    try {
      const res = await triggerAdminPaymentsSyncAllAction();
      if (res?.success && res.data) {
        setSyncState(res.data);
      }
    } finally {
      setTriggeringSync(false);
    }
  };

  const summary = data?.summary;
  const thresholds = summary?.tier_thresholds ?? DEFAULT_TIER_THRESHOLDS;
  const rawKpis = data?.kpis;
  const kpis = {
    total_accounts: rawKpis?.total_accounts ?? summary?.total_accounts ?? 0,
    paying_accounts_count:
      rawKpis?.paying_accounts_count ?? summary?.paying_accounts_count ?? 0,
    f2p_count: rawKpis?.f2p_count ?? summary?.tier_counts?.F2P ?? 0,
    conversion_rate_pct:
      rawKpis?.conversion_rate_pct ?? summary?.paying_ratio_percent ?? 0,
    total_spent_vnd_est:
      rawKpis?.total_spent_vnd_est ?? summary?.total_revenue_vnd_est ?? 0,
    funtap_spent_vnd:
      rawKpis?.funtap_spent_vnd ?? summary?.funtap_revenue_vnd ?? 0,
    store_spent_pts:
      rawKpis?.store_spent_pts ?? summary?.store_revenue_pts ?? 0,
    store_spent_vnd_est:
      rawKpis?.store_spent_vnd_est ?? summary?.store_revenue_vnd_est ?? 0,
    spent_last_30d_vnd_est:
      rawKpis?.spent_last_30d_vnd_est ??
      (data?.items ?? []).reduce(
        (sum, item) => sum + (item.spent_last_30d_vnd_est || 0),
        0
      ),
    mega_whale_count:
      rawKpis?.mega_whale_count ?? summary?.tier_counts?.MEGA_WHALE ?? 0,
    whale_count: rawKpis?.whale_count ?? summary?.tier_counts?.WHALE ?? 0,
    dolphin_count: rawKpis?.dolphin_count ?? summary?.tier_counts?.DOLPHIN ?? 0,
    payer_count: rawKpis?.payer_count ?? summary?.tier_counts?.PAYER ?? 0,
    active_spenders_count:
      rawKpis?.active_spenders_count ?? summary?.active_spenders_count ?? 0,
    dormant_whales_count:
      rawKpis?.dormant_whales_count ?? summary?.dormant_whales_count ?? 0,
    point_to_vnd_rate:
      rawKpis?.point_to_vnd_rate ?? summary?.store_point_to_vnd_rate ?? 250,
  };
  const byServerList = data?.by_server ?? summary?.top_servers_breakdown ?? [];
  const byCountryList =
    data?.by_country ?? summary?.countries_breakdown ?? [];

  const activeAdvancedCount =
    (channelFilter !== "ALL" ? 1 : 0) +
    (activityFilter !== "ALL" ? 1 : 0) +
    (countryFilter !== "ALL" ? 1 : 0) +
    (serverFilter !== "ALL" ? 1 : 0);

  const resetAllFilters = () => {
    setTierFilter("ALL");
    setChannelFilter("ALL");
    setActivityFilter("ALL");
    setCountryFilter("ALL");
    setServerFilter("ALL");
    setSearchInput("");
    setAppliedSearch("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Header + Sync Job Control + Keep-Alive/PaymentSync Scope */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl font-heading text-foreground">
              <Crown className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
              Thống Kê Nạp Đa Kênh (Funtap VN &amp; Official Store)
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-muted-foreground">
              Tổng hợp lịch sử nạp từ cổng Funtap và cổng quốc tế store.topheroes.com (Tỷ giá quy đổi hiện tại:{" "}
              <span className="text-amber-700 dark:text-amber-300 font-semibold">
                1 Store Point = {kpis?.point_to_vnd_rate ?? 250} ₫
              </span>
              )
            </CardDescription>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              type="button"
              onClick={() => void handleStartSyncAll()}
              loading={triggeringSync || isSyncRunning}
              loadingText={
                isSyncRunning && syncState
                  ? `Đang đồng bộ (${syncState.processedAccounts}/${syncState.totalAccounts})...`
                  : "Đang khởi tạo..."
              }
              className="min-h-[44px] sm:min-h-[40px] bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold text-xs cursor-pointer"
            >
              <Sparkles className="h-4 w-4 mr-1.5" />
              Đồng bộ lịch sử nạp toàn hệ thống
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-0 space-y-3">
          {/* Keep-Alive Exempt & PaymentSync Scope Notice */}
          <div className="flex items-start gap-2.5 rounded-xl bg-muted/45 dark:bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5 leading-relaxed">
              <div>
                <strong className="text-foreground">Đặc quyền Keep-Alive Exempt:</strong>{" "}
                Nhóm <strong className="text-foreground">Dolphin+</strong> (≥
                {formatThresholdShort(thresholds.dolphin_vnd)}) &amp;{" "}
                <strong className="text-foreground">Active Payer 30d</strong> được miễn kiểm tra ghé web 7 ngày (chạy bot 24/7).
              </div>
              <div>
                <strong className="text-foreground">Phạm vi PaymentSync:</strong>{" "}
                Job đồng bộ nền chỉ quét các tài khoản đang{" "}
                <strong className="text-foreground">Active</strong> (bỏ qua tài khoản Dormant để tiết kiệm tài nguyên).
              </div>
            </div>
          </div>

          {syncState && syncStatusLabel !== "IDLE" && (
            <div className="rounded-xl border border-border bg-muted/35 px-4 py-3 text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={
                    syncStatusLabel === "RUNNING"
                      ? "border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10 text-xs"
                      : syncStatusLabel === "COMPLETED"
                        ? "border-emerald-500/40 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 text-xs"
                        : "border-rose-500/40 text-rose-700 dark:text-rose-300 bg-rose-500/10 text-xs"
                  }
                >
                  {syncStatusLabel}
                </Badge>
                <span>
                  Tiến độ:{" "}
                  <strong className="text-foreground font-mono">
                    {syncState.processedAccounts}/{syncState.totalAccounts}
                  </strong>{" "}
                  tài khoản (Thành công: {syncSuccessCount}, Lỗi:{" "}
                  {syncFailedCount})
                </span>
                {syncState.currentAccountNickname && (
                  <span className="text-amber-700 dark:text-amber-300">
                    • Đang quét: {syncState.currentAccountNickname}
                  </span>
                )}
              </div>
              {syncState.finishedAt && (
                <span className="text-muted-foreground">
                  Hoàn tất lúc:{" "}
                  {new Date(syncState.finishedAt).toLocaleString("vi-VN")}
                </span>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="border-border bg-card shadow-sm">
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground font-semibold">
              Tổng Doanh Thu Nạp (Quy Đổi)
            </div>
            <div className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1 font-mono tabular-nums">
              {formatVnd(kpis?.total_spent_vnd_est ?? 0)}
            </div>
            <div className="mt-2 text-xs text-muted-foreground space-y-0.5">
              <div>Funtap VN: {formatVnd(kpis?.funtap_spent_vnd ?? 0)}</div>
              <div>
                Official Store:{" "}
                {(kpis?.store_spent_pts ?? 0).toLocaleString("vi-VN")} Pts (≈{" "}
                {formatVnd(kpis?.store_spent_vnd_est ?? 0)})
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-sm">
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground font-semibold">
              Doanh Thu 30 Ngày Gần Nhất
            </div>
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono tabular-nums flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 shrink-0" />
              {formatVnd(kpis?.spent_last_30d_vnd_est ?? 0)}
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              Đang nạp tích cực (≤14 ngày):{" "}
              <strong className="text-emerald-700 dark:text-emerald-300">
                {kpis?.active_spenders_count ?? 0} tài khoản
              </strong>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-sm">
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground font-semibold">
              Tỷ Lệ Chuyển Đổi Người Trả Phí
            </div>
            <div className="text-xl font-black text-sky-600 dark:text-sky-400 mt-1 font-mono tabular-nums">
              {kpis?.paying_accounts_count ?? 0} / {kpis?.total_accounts ?? 0}{" "}
              <span className="text-sm font-semibold text-muted-foreground">
                ({(kpis?.conversion_rate_pct ?? 0).toFixed(1)}%)
              </span>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              Chưa nạp (F2P): {kpis?.f2p_count ?? 0} tài khoản
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-sm">
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground font-semibold">
              Phân Bổ Cá Voi &amp; Cảnh Báo Ngủ Đông
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
              <span className="rounded bg-rose-500/15 border border-rose-500/35 px-2 py-0.5 text-rose-700 dark:text-rose-300 font-semibold">
                Mega (≥{formatThresholdShort(thresholds.mega_whale_vnd)}):{" "}
                {kpis?.mega_whale_count ?? 0}
              </span>
              <span className="rounded bg-amber-500/15 border border-amber-500/35 px-2 py-0.5 text-amber-700 dark:text-amber-300 font-semibold">
                Whale (≥{formatThresholdShort(thresholds.whale_vnd)}):{" "}
                {kpis?.whale_count ?? 0}
              </span>
              <span className="rounded bg-sky-500/15 border border-sky-500/35 px-2 py-0.5 text-sky-700 dark:text-sky-300 font-semibold">
                Dolphin (≥{formatThresholdShort(thresholds.dolphin_vnd)}):{" "}
                {kpis?.dolphin_count ?? 0}
              </span>
            </div>
            <div className="mt-2 text-xs text-amber-700 dark:text-amber-300">
              VIP ngủ đông (&gt;30 ngày):{" "}
              <strong>{kpis?.dormant_whales_count ?? 0} tài khoản</strong>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Breakdown by Server & Country */}
      {data && (byServerList.length > 0 || byCountryList.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-heading font-bold text-foreground flex items-center gap-2">
                <Server className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                Top Máy Chủ Nạp Cao Nhất
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {byServerList.slice(0, 5).map((srv) => (
                <div
                  key={srv.server_id}
                  className="flex items-center justify-between rounded-xl bg-muted/45 dark:bg-muted/25 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <ServerTag serverId={srv.server_id} />
                    <span className="text-muted-foreground">
                      {srv.paying_count ?? srv.payers ?? 0}/
                      {srv.accounts_count ?? srv.accounts ?? 0} người nạp
                    </span>
                  </div>
                  <div className="font-bold text-amber-700 dark:text-amber-300 font-mono tabular-nums">
                    {formatVnd(
                      srv.total_spent_vnd_est ?? srv.revenue_vnd_est ?? 0
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-heading font-bold text-foreground flex items-center gap-2">
                <Globe className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                Phân Bổ Theo Quốc Gia (JWT Country)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {byCountryList.slice(0, 5).map((ct) => (
                <div
                  key={ct.country}
                  className="flex items-center justify-between rounded-xl bg-muted/45 dark:bg-muted/25 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className="border-border bg-background text-foreground text-xs"
                    >
                      {ct.country}
                    </Badge>
                    <span className="text-muted-foreground">
                      {ct.paying_count ?? ct.payers ?? 0}/
                      {ct.accounts_count ?? ct.accounts ?? 0} người nạp
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                      {formatVnd(
                        ct.total_spent_vnd_est ?? ct.revenue_vnd_est ?? 0
                      )}
                    </span>
                    {(ct.store_spent_pts ?? 0) > 0 && (
                      <span className="ml-2 text-xs text-muted-foreground">
                        ({(ct.store_spent_pts ?? 0).toLocaleString("vi-VN")}{" "}
                        Pts)
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Leaderboard Table & 2-Tier Toolbar */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-4 border-b border-border/60 space-y-3">
          {/* Tier 1: Full-width Title */}
          <CardTitle className="text-base sm:text-lg font-heading font-bold text-foreground flex items-center gap-2">
            <Filter className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            Bảng Xếp Hạng Người Chơi Theo Doanh Thu Nạp
          </CardTitle>

          {/* Tier 2: Search + Tier Select + Advanced Filter Popover */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    setPage(1);
                    setAppliedSearch(searchInput.trim());
                  }
                }}
                placeholder="Tìm UID hoặc Nickname..."
                className="pl-9 min-h-[44px] sm:min-h-[40px] text-base sm:text-sm bg-background border-border text-foreground"
              />
            </div>

            <select
              aria-label="Lọc theo hạng nạp"
              value={tierFilter}
              onChange={(e) => {
                setPage(1);
                setTierFilter(e.target.value);
              }}
              className="min-h-[44px] sm:min-h-[40px] rounded-md border border-border bg-background px-3 text-sm sm:text-xs text-foreground"
            >
              <option value="ALL">Tất cả hạng nạp</option>
              <option value="MEGA_WHALE">
                Mega Whale (≥{formatThresholdShort(thresholds.mega_whale_vnd)})
              </option>
              <option value="WHALE">
                Whale (≥{formatThresholdShort(thresholds.whale_vnd)})
              </option>
              <option value="DOLPHIN">
                Dolphin (≥{formatThresholdShort(thresholds.dolphin_vnd)})
              </option>
              <option value="PAYER">
                Payer (≥{formatThresholdShort(thresholds.payer_min_vnd)})
              </option>
              <option value="F2P">Chưa nạp (F2P)</option>
            </select>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-[44px] sm:min-h-[40px] text-xs font-semibold gap-1.5 cursor-pointer"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>Bộ lọc nâng cao</span>
                  {activeAdvancedCount > 0 && (
                    <Badge className="ml-0.5 bg-amber-500 text-zinc-950 font-mono text-xs px-1.5">
                      {activeAdvancedCount}
                    </Badge>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-[calc(100vw-24px)] sm:w-80 space-y-3 p-4 bg-card border-border text-foreground"
              >
                <div className="text-xs font-bold font-heading text-foreground">
                  Bộ Lọc Chuyên Sâu
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">
                    Kênh nạp
                  </label>
                  <select
                    aria-label="Lọc theo kênh nạp"
                    value={channelFilter}
                    onChange={(e) => {
                      setPage(1);
                      setChannelFilter(e.target.value);
                    }}
                    className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-border bg-background px-2.5 text-sm sm:text-xs text-foreground"
                  >
                    <option value="ALL">Tất cả kênh nạp</option>
                    <option value="FUNTAP">Có nạp Funtap VN</option>
                    <option value="OFFICIAL_STORE">Có nạp Official Store</option>
                    <option value="HYBRID">Nạp cả 2 kênh</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">
                    Trạng thái hoạt động nạp
                  </label>
                  <select
                    aria-label="Lọc theo trạng thái hoạt động"
                    value={activityFilter}
                    onChange={(e) => {
                      setPage(1);
                      setActivityFilter(e.target.value);
                    }}
                    className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-border bg-background px-2.5 text-sm sm:text-xs text-foreground"
                  >
                    <option value="ALL">Mọi trạng thái</option>
                    <option value="ACTIVE_SPENDER">
                      Đang nạp tích cực (≤14 ngày)
                    </option>
                    <option value="DORMANT_WHALE">
                      VIP ngủ đông (&gt;30 ngày)
                    </option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">
                    Quốc gia
                  </label>
                  <select
                    aria-label="Lọc theo quốc gia"
                    value={countryFilter}
                    onChange={(e) => {
                      setPage(1);
                      setCountryFilter(e.target.value);
                    }}
                    className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-border bg-background px-2.5 text-sm sm:text-xs text-foreground"
                  >
                    <option value="ALL">Mọi quốc gia</option>
                    {(data?.countries ?? []).map((c) => (
                      <option key={c} value={c}>
                        Quốc gia: {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">
                    Máy chủ
                  </label>
                  <select
                    aria-label="Lọc theo máy chủ"
                    value={serverFilter}
                    onChange={(e) => {
                      setPage(1);
                      setServerFilter(e.target.value);
                    }}
                    className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-border bg-background px-2.5 text-sm sm:text-xs text-foreground"
                  >
                    <option value="ALL">Mọi máy chủ</option>
                    {(data?.servers ?? []).map((s) => (
                      <option key={s} value={s}>
                        Server {s}
                      </option>
                    ))}
                  </select>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={resetAllFilters}
                  className="w-full min-h-[44px] sm:min-h-[38px] text-xs font-semibold gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Đặt lại bộ lọc
                </Button>
              </PopoverContent>
            </Popover>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {isMobile ? (
            <div className="divide-y divide-border/60">
              {loading && (!data || data.items.length === 0) ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  Đang tải bảng xếp hạng nạp...
                </div>
              ) : !data || data.items.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  Không tìm thấy tài khoản nào khớp bộ lọc.
                </div>
              ) : (
                data.items.map((row: AdminWhaleLeaderboardItem, idx: number) => {
                  const rank = (page - 1) * limit + idx + 1;
                  return (
                    <div key={row.id} className="py-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-muted-foreground">
                              #{rank}
                            </span>
                            <span className="font-bold text-sm text-foreground">
                              {row.nickname || "Unknown"}
                            </span>
                          </div>
                          <div className="text-xs font-mono text-muted-foreground">
                            UID: {row.uid}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <ServerTag serverId={row.server_id} />
                          <Badge
                            variant="outline"
                            className="border-border bg-muted text-xs text-foreground"
                          >
                            {row.country || "UNKNOWN"}
                          </Badge>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {getTierBadge(row.spender_tier)}
                        {getActivityBadge(row.activity_status)}
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/45 px-3 py-2 text-xs">
                        <div>
                          <div className="text-muted-foreground">
                            Tổng nạp ({row.total_payment_orders} đơn)
                          </div>
                          <div className="font-bold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                            {formatVnd(row.total_spent_vnd_est)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-muted-foreground">
                            30 ngày qua
                          </div>
                          <div className="font-semibold text-sky-700 dark:text-sky-300 font-mono tabular-nums">
                            {formatVnd(row.spent_last_30d_vnd_est)}
                          </div>
                        </div>
                        <div className="col-span-2 flex justify-between border-t border-border/50 pt-1.5 text-xs">
                          <span className="text-emerald-700 dark:text-emerald-300">
                            FT: {formatVnd(row.funtap_spent_vnd)}
                          </span>
                          <span className="text-purple-700 dark:text-purple-300">
                            Store: {row.store_spent_pts.toLocaleString("vi-VN")}{" "}
                            Pts
                          </span>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          onOpenAccountPayments({
                            id: row.id,
                            uid: row.uid,
                            nickname: row.nickname || "Unknown",
                            server_id: row.server_id,
                            country: row.country,
                            active_plan: row.active_plan,
                            ends_at: null,
                            auto_redeem: true,
                            auto_checkin: true,
                            token_status: row.token_status,
                            created_at: "",
                          })
                        }
                        className="w-full min-h-[44px] border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 text-xs font-semibold cursor-pointer"
                      >
                        <ReceiptText className="h-4 w-4 mr-1.5" />
                        Chi tiết đơn
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <TableContainer
              isOverlayLoading={
                loading && Boolean(data && data.items.length > 0)
              }
              overlayLabel="Đang tải bảng xếp hạng nạp..."
              className="rounded-xl border border-border"
            >
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow className="border-border">
                      <TableHead className="w-12 text-muted-foreground text-xs font-heading font-bold">
                        #
                      </TableHead>
                      <TableHead className="text-muted-foreground text-xs font-heading font-bold">
                        Người Chơi
                      </TableHead>
                      <TableHead className="text-muted-foreground text-xs font-heading font-bold">
                        Server / Quốc Gia
                      </TableHead>
                      <TableHead className="text-muted-foreground text-xs font-heading font-bold">
                        Hạng &amp; Hoạt Động
                      </TableHead>
                      <TableHead className="text-right text-muted-foreground text-xs font-heading font-bold">
                        Tổng Nạp Quy Đổi
                      </TableHead>
                      <TableHead className="text-right text-muted-foreground text-xs font-heading font-bold">
                        Funtap / Store
                      </TableHead>
                      <TableHead className="text-right text-muted-foreground text-xs font-heading font-bold">
                        30 Ngày Qua
                      </TableHead>
                      <TableHead className="text-right text-muted-foreground text-xs font-heading font-bold">
                        Thao Tác
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading && (!data || data.items.length === 0) ? (
                      <TableSkeletonRows
                        rows={limit > 10 ? 10 : limit}
                        columns={8}
                      />
                    ) : !data || data.items.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="py-10 text-center text-sm text-muted-foreground"
                        >
                          Không tìm thấy tài khoản nào khớp bộ lọc.
                        </TableCell>
                      </TableRow>
                    ) : (
                      data.items.map(
                        (row: AdminWhaleLeaderboardItem, idx: number) => {
                          const rank = (page - 1) * limit + idx + 1;
                          return (
                            <TableRow
                              key={row.id}
                              className="border-border/70 hover:bg-muted/40"
                            >
                              <TableCell className="font-bold font-mono text-xs text-muted-foreground tabular-nums">
                                #{rank}
                              </TableCell>
                              <TableCell>
                                <div className="font-bold text-sm text-foreground">
                                  {row.nickname || "Unknown"}
                                </div>
                                <div className="text-xs font-mono text-muted-foreground">
                                  UID: {row.uid}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1.5">
                                  <ServerTag serverId={row.server_id} />
                                  <Badge
                                    variant="outline"
                                    className="border-border bg-muted text-xs text-foreground"
                                  >
                                    {row.country || "UNKNOWN"}
                                  </Badge>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col items-start gap-1">
                                  {getTierBadge(row.spender_tier)}
                                  {getActivityBadge(row.activity_status)}
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="font-extrabold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                                  {formatVnd(row.total_spent_vnd_est)}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {row.total_payment_orders} đơn thành công
                                </div>
                              </TableCell>
                              <TableCell className="text-right text-xs font-mono tabular-nums">
                                <div className="text-emerald-700 dark:text-emerald-300">
                                  FT: {formatVnd(row.funtap_spent_vnd)}
                                </div>
                                <div className="text-purple-700 dark:text-purple-300">
                                  Store:{" "}
                                  {row.store_spent_pts.toLocaleString("vi-VN")}{" "}
                                  Pts
                                </div>
                              </TableCell>
                              <TableCell className="text-right font-semibold text-sky-700 dark:text-sky-300 font-mono tabular-nums">
                                {formatVnd(row.spent_last_30d_vnd_est)}
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    onOpenAccountPayments({
                                      id: row.id,
                                      uid: row.uid,
                                      nickname: row.nickname || "Unknown",
                                      server_id: row.server_id,
                                      country: row.country,
                                      active_plan: row.active_plan,
                                      ends_at: null,
                                      auto_redeem: true,
                                      auto_checkin: true,
                                      token_status: row.token_status,
                                      created_at: "",
                                    })
                                  }
                                  className="min-h-[36px] border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 text-xs font-semibold cursor-pointer"
                                >
                                  <ReceiptText className="h-3.5 w-3.5 mr-1" />
                                  Chi tiết đơn
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        }
                      )
                    )}
                  </TableBody>
                </Table>
              </div>
            </TableContainer>
          )}

          {data && data.total > 0 && (
            <div className="mt-4">
              <AdminPagination
                currentPage={page}
                totalPages={data.total_pages}
                totalItems={data.total}
                pageSize={limit}
                onPageChange={setPage}
                onPageSizeChange={(newSize) => {
                  setPage(1);
                  setLimit(newSize);
                }}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
