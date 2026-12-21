"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  ShieldCheck,
  Zap,
  LogOut,
  Bot,
  Gift,
  Database,
  RefreshCw,
  Network,
  AlertTriangle,
  Clock,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  adminLogoutAction,
  updateAdminAccountAction,
  getAdminHealthAction,
  getAdminAccountsAction,
  getAdminGiftcodesAction,
  getAdminRedemptionsAction,
  getAdminCheckinsAction,
  getAdminProxiesAction,
  getAdminAnnouncementsAction,
} from "@/actions/admin";
import type {
  AdminAccountItem,
  AdminAccountsSummary,
  SystemHealthStatus,
} from "@/types/api";
import { extractPaginatedResult } from "./admin/types";
import { AdminSidebar, type AdminTabId } from "./admin/admin-sidebar";
import { TabAccounts } from "./admin/tab-accounts";
import { TabSubscriptions } from "./admin/tab-subscriptions";
import { TabWhaleAnalytics } from "./admin/tab-whale-analytics";
import { TabGiftcodes } from "./admin/tab-giftcodes";
import { TabRedemptions } from "./admin/tab-redemptions";
import { TabCheckins } from "./admin/tab-checkins";
import { TabGuides } from "./admin/tab-guides";
import { TabComments } from "./admin/tab-comments";
import { TabSystemParams } from "./admin/tab-system-params";
import { TabProxies } from "./admin/tab-proxies";
import { TabAnnouncements } from "./admin/tab-announcements";
import { AccountPaymentsDialog } from "./admin/account-payments-dialog";

interface AdminManagerProps {
  initialAccounts: AdminAccountItem[];
  initialAccountsSummary?: AdminAccountsSummary;
  initialLoadError?: string | null;
  locale: string;
}

function formatTimeHHmm(date: Date | null): string | null {
  if (!date || Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminManager({
  initialAccounts,
  initialAccountsSummary,
  initialLoadError = null,
  locale,
}: AdminManagerProps) {
  const router = useRouter();
  const [accounts, setAccounts] = useState<AdminAccountItem[]>(initialAccounts);
  const [accountsSummary, setAccountsSummary] = useState<AdminAccountsSummary | undefined>(
    initialAccountsSummary
  );
  const [loadError, setLoadError] = useState<string | null>(initialLoadError);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTabId>("accounts");
  const [giftCodesCount, setGiftCodesCount] = useState(0);
  const [activeCodesCount, setActiveCodesCount] = useState(0);
  const [redemptionsCount, setRedemptionsCount] = useState(0);
  const [failedRedemptionsCount, setFailedRedemptionsCount] = useState(0);
  const [checkinsCount, setCheckinsCount] = useState(0);
  const [systemParamsCount, setSystemParamsCount] = useState<number | undefined>(undefined);
  const [proxySummary, setProxySummary] = useState<{ healthy: number; total: number } | undefined>(
    undefined
  );
  const [announcementsSummary, setAnnouncementsSummary] = useState<
    { active: number; total: number } | undefined
  >(undefined);
  const [healthStatus, setHealthStatus] = useState<SystemHealthStatus | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const [isRefreshingStats, setIsRefreshingStats] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);

  // Filter states for Accounts CRM
  const [accCountryFilter, setAccCountryFilter] = useState<string>("ALL");
  const [accSpenderTierFilter, setAccSpenderTierFilter] = useState<string>("ALL");

  // Shared Payments Dialog state (used by both TabAccounts & TabWhaleAnalytics)
  const [selectedAccountForPayments, setSelectedAccountForPayments] =
    useState<AdminAccountItem | null>(null);
  const [isPaymentsOpen, setIsPaymentsOpen] = useState(false);

  const handleOpenAccountPayments = (account: AdminAccountItem) => {
    setSelectedAccountForPayments(account);
    setIsPaymentsOpen(true);
  };

  const loadStats = React.useCallback(async () => {
    try {
      setIsRefreshingStats(true);
      const [healthRes, accRes, gcRes, redRes, chkRes, proxyRes, annRes] =
        await Promise.allSettled([
          typeof getAdminHealthAction === "function"
            ? getAdminHealthAction()
            : Promise.resolve({ success: false } as const),
          typeof getAdminAccountsAction === "function"
            ? getAdminAccountsAction({ page: 1, limit: 1 })
            : Promise.resolve({ success: false } as const),
          typeof getAdminGiftcodesAction === "function"
            ? getAdminGiftcodesAction({ page: 1, limit: 1 })
            : Promise.resolve({ success: false } as const),
          typeof getAdminRedemptionsAction === "function"
            ? getAdminRedemptionsAction({ page: 1, limit: 1 })
            : Promise.resolve({ success: false } as const),
          typeof getAdminCheckinsAction === "function"
            ? getAdminCheckinsAction({ page: 1, limit: 1 })
            : Promise.resolve({ success: false } as const),
          typeof getAdminProxiesAction === "function"
            ? getAdminProxiesAction()
            : Promise.resolve({ success: false } as const),
          (async () => {
            try {
              return typeof getAdminAnnouncementsAction === "function"
                ? await getAdminAnnouncementsAction()
                : ({ success: false } as const);
            } catch {
              return { success: false } as const;
            }
          })(),
        ]);

      if (healthRes.status === "fulfilled" && healthRes.value?.success && healthRes.value.data) {
        setHealthStatus(healthRes.value.data);
      } else if (typeof getAdminHealthAction === "function") {
        setHealthStatus({ status: "error", db: false, bot: false });
      }

      if (accRes.status === "fulfilled" && accRes.value?.success && accRes.value.data) {
        setLoadError(null);
        const normAcc = extractPaginatedResult(accRes.value.data, 1, 1);
        if (normAcc.summary) {
          setAccountsSummary(normAcc.summary);
        } else if (normAcc.items.length > 0) {
          setAccountsSummary({
            total_accounts: normAcc.total,
            pro_count: normAcc.items.filter((a) => a.active_plan === "PRO").length,
            active_bots_count: normAcc.items.filter((a) => a.auto_redeem || a.auto_checkin).length,
            servers: Array.from(new Set(normAcc.items.map((a) => a.server_id).filter(Boolean))),
          });
        }
      }

      if (gcRes.status === "fulfilled" && gcRes.value?.success && gcRes.value.data) {
        const normGc = extractPaginatedResult(gcRes.value.data, 1, 1);
        setGiftCodesCount(normGc.summary?.total_codes ?? normGc.total);
        setActiveCodesCount(
          normGc.summary?.active_codes_count ??
            normGc.items.filter((c) => c.status === "VALID").length
        );
      }

      if (redRes.status === "fulfilled" && redRes.value?.success && redRes.value.data) {
        const normRed = extractPaginatedResult(redRes.value.data, 1, 1);
        setRedemptionsCount(normRed.summary?.total_redemptions ?? normRed.total);
        setFailedRedemptionsCount(
          normRed.summary?.failed_count ??
            normRed.items.filter((r) => r.status === "FAILED").length
        );
      }

      if (chkRes.status === "fulfilled" && chkRes.value?.success && chkRes.value.data) {
        const normChk = extractPaginatedResult(chkRes.value.data, 1, 1);
        setCheckinsCount(normChk.summary?.total_checkins ?? normChk.total);
      }

      if (proxyRes.status === "fulfilled" && proxyRes.value?.success && proxyRes.value.data) {
        setProxySummary({
          healthy: proxyRes.value.data.pool.healthy,
          total: proxyRes.value.data.pool.total,
        });
      }

      if (annRes.status === "fulfilled" && annRes.value?.success && annRes.value.data) {
        setAnnouncementsSummary({
          active: annRes.value.data.summary.active,
          total: annRes.value.data.summary.total,
        });
      }

      setLastUpdatedAt(new Date());
    } catch {
      // Fallback
    } finally {
      setIsRefreshingStats(false);
    }
  }, []);

  React.useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const handleUnifiedRefresh = async () => {
    setRefreshSignal((n) => n + 1);
    await loadStats();
  };

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await adminLogoutAction();
      router.push(`/${locale}/admin/login`);
      router.refresh();
    } catch {
      setIsLoggingOut(false);
    }
  };

  const handleToggle = async (
    accountId: string,
    key: "auto_redeem" | "auto_checkin",
    currentVal: boolean
  ) => {
    const newVal = !currentVal;
    setAccounts((prev) =>
      prev.map((acc) => (acc.id === accountId ? { ...acc, [key]: newVal } : acc))
    );

    try {
      setUpdatingId(`${accountId}-${key}`);
      const res = await updateAdminAccountAction(accountId, { [key]: newVal });
      if (!res.success) {
        setAccounts((prev) =>
          prev.map((acc) => (acc.id === accountId ? { ...acc, [key]: currentVal } : acc))
        );
      }
    } catch {
      setAccounts((prev) =>
        prev.map((acc) => (acc.id === accountId ? { ...acc, [key]: currentVal } : acc))
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const totalAccountsCount = accountsSummary?.total_accounts ?? accounts.length;
  const proCount =
    accountsSummary?.pro_count ?? accounts.filter((a) => a.active_plan === "PRO").length;
  const freeCount = Math.max(0, totalAccountsCount - proCount);
  const proPercent =
    totalAccountsCount > 0 ? Math.round((proCount / totalAccountsCount) * 100) : 0;

  // Card 1: Token health breakdown when available
  const hasValidTokenSummary = typeof accountsSummary?.valid_token_count === "number";
  const validTokenCount = accountsSummary?.valid_token_count ?? 0;
  const expiredTokenCount = Math.max(0, totalAccountsCount - validTokenCount);
  const validTokenPercent =
    totalAccountsCount > 0 ? Math.round((validTokenCount / totalAccountsCount) * 100) : 0;

  // Card 2: 24/7 Privileged accounts (PRO + Keep-Alive Exempt VIP/Active Payer)
  const hasExemptSummary = typeof accountsSummary?.exempt_count === "number";
  const exemptCount = accountsSummary?.exempt_count ?? 0;
  const privileged247Count = hasExemptSummary ? proCount + exemptCount : proCount;
  const privileged247Percent =
    totalAccountsCount > 0 ? Math.round((privileged247Count / totalAccountsCount) * 100) : 0;

  // Card 3: Active Bot Pool (Active 7d keepalive count vs fallback active_bots_count)
  const activeBotsCount =
    accountsSummary?.active_bots_count ??
    accounts.filter((a) => a.auto_redeem || a.auto_checkin).length;
  const hasKeepAliveSummary = typeof accountsSummary?.active_keepalive_count === "number";
  const activeBotPoolCount = hasKeepAliveSummary
    ? accountsSummary!.active_keepalive_count!
    : activeBotsCount;
  const dormantCount =
    accountsSummary?.dormant_count ?? Math.max(0, totalAccountsCount - activeBotPoolCount);
  const activePoolPercent =
    totalAccountsCount > 0 ? Math.round((activeBotPoolCount / totalAccountsCount) * 100) : 0;

  const botLive = healthStatus ? healthStatus.bot : true;
  const dbOk = healthStatus ? healthStatus.db : true;
  const proxyHealthy = proxySummary?.healthy;
  const proxyTotal = proxySummary?.total;
  const proxyToneClass =
    proxySummary === undefined
      ? "text-muted-foreground"
      : proxyHealthy === 0
        ? "text-rose-600 dark:text-rose-400"
        : proxyHealthy !== undefined && proxyTotal !== undefined && proxyHealthy < proxyTotal
          ? "text-amber-600 dark:text-amber-400"
          : "text-emerald-600 dark:text-emerald-400";

  const updatedTimeStr = formatTimeHHmm(lastUpdatedAt);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Top Banner & Control Center HUD */}
      <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4 p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-purple-500/10 via-indigo-500/5 to-purple-500/10 dark:from-purple-950/40 dark:via-indigo-950/30 dark:to-purple-950/40 border border-purple-500/20 dark:border-purple-500/30 backdrop-blur-xl shadow-lg relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-3.5 relative z-10">
          <div className="h-12 w-12 rounded-xl bg-purple-500/15 dark:bg-purple-600/25 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-500/30 shadow-inner shrink-0">
            <ShieldCheck className="h-6 w-6 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-foreground font-heading tracking-tight">
                TopHub Control Center
              </h1>
              <Badge className="bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/40 text-xs font-bold uppercase tracking-wider">
                ADMIN HUD
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Hệ thống quản trị tài khoản game, kho giftcode, thống kê nạp đa kênh và cấu hình bot.
            </p>
          </div>
        </div>

        {/* Live System Health Pulse & Actions */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full xl:w-auto justify-between xl:justify-end relative z-10">
          {/* Real-time Status HUD Pill */}
          <div className="flex flex-wrap items-center gap-2.5 px-3 py-2 rounded-xl bg-background/70 border border-border/70 text-xs shadow-xs min-h-[44px] sm:min-h-[40px]">
            <div
              className="flex items-center gap-1.5"
              title={botLive ? "Bot Engine Worker Active" : "Bot Engine Worker Offline"}
            >
              <span className="relative flex h-2.5 w-2.5">
                {botLive && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                    botLive ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                />
              </span>
              <span
                className={`font-semibold ${
                  botLive ? "text-foreground" : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {botLive ? "Bot Engine: Live" : "Bot Engine: Offline"}
              </span>
            </div>

            <span className="text-border">|</span>

            <div
              className={`flex items-center gap-1 font-semibold ${
                dbOk ? "text-foreground" : "text-rose-600 dark:text-rose-400"
              }`}
              title="Database Connection"
            >
              <Database
                className={`h-3.5 w-3.5 ${dbOk ? "text-emerald-500" : "text-rose-500"}`}
              />
              <span>{dbOk ? "DB OK" : "DB Lỗi"}</span>
            </div>

            <span className="text-border">|</span>

            <button
              type="button"
              onClick={() => setActiveTab("proxies")}
              title="Mở trang quản lý Proxy Pool"
              className={`inline-flex items-center gap-1.5 font-semibold hover:underline cursor-pointer ${proxyToneClass}`}
            >
              <Network className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                Proxy: {proxySummary ? `${proxySummary.healthy}/${proxySummary.total}` : "--"}
              </span>
            </button>

            {updatedTimeStr && (
              <>
                <span className="hidden sm:inline text-border">|</span>
                <span className="hidden sm:inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>Cập nhật {updatedTimeStr}</span>
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleUnifiedRefresh}
              disabled={isRefreshingStats}
              className="border-border/70 text-foreground hover:bg-muted min-h-[44px] sm:min-h-[40px] px-3 text-xs font-semibold gap-1.5 cursor-pointer"
              title="Làm mới toàn bộ số liệu và danh sách"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshingStats ? "animate-spin text-primary" : ""}`}
              />
              <span>Làm mới</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              loading={isLoggingOut}
              loadingText="Đang đăng xuất..."
              className="border-border/70 text-muted-foreground hover:text-destructive hover:bg-destructive/10 hover:border-destructive/30 font-bold gap-2 text-xs min-h-[44px] sm:min-h-[40px] px-3 shadow-sm cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Đăng Xuất Admin</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Explicit Connection Error Banner (No Silent Mock Fallback) */}
      {loadError && accounts.length === 0 && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleUnifiedRefresh}
            className="min-h-[40px] border-rose-500/40 hover:bg-rose-500/15 text-xs font-semibold cursor-pointer"
          >
            Thử lại
          </Button>
        </div>
      )}

      {/* Modern Metrics Row (4 Actionable Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {/* Metric 1: Total Accounts & Token Health */}
        <Card className="border border-border/70 hover:border-blue-500/40 bg-card/85 backdrop-blur-md shadow-sm hover:shadow-md transition-all rounded-xl relative overflow-hidden group">
          <div className="absolute -right-6 -bottom-6 w-20 h-20 bg-blue-500/10 rounded-full blur-xl group-hover:bg-blue-500/20 transition-all pointer-events-none" />
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-500/20 shrink-0">
                <Users className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs text-muted-foreground font-semibold truncate">
                  Tổng Tài Khoản
                </div>
                <div className="text-2xl font-black text-foreground font-mono tabular-nums leading-tight">
                  {totalAccountsCount}
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                {hasValidTokenSummary ? (
                  <>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      <span className="font-mono tabular-nums">{validTokenCount}</span> Token OK
                    </span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                      <span className="font-mono tabular-nums">{expiredTokenCount}</span> Hết hạn
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      <span className="font-mono tabular-nums">{freeCount}</span> Free
                    </span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      <span className="font-mono tabular-nums">{proCount}</span> PRO
                    </span>
                  </>
                )}
              </div>
              <div className="h-1.5 w-full bg-muted/70 rounded-full overflow-hidden flex">
                <div
                  className="bg-blue-500 h-full transition-all duration-500"
                  style={{
                    width: `${hasValidTokenSummary ? validTokenPercent : 100 - proPercent}%`,
                  }}
                />
                {!hasValidTokenSummary && (
                  <div
                    className="bg-amber-500 h-full transition-all duration-500"
                    style={{ width: `${proPercent}%` }}
                  />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Metric 2: 24/7 Privileged Accounts (PRO + Exempt VIP / Active Payer) */}
        <Card className="border border-border/70 hover:border-amber-500/40 bg-card/85 backdrop-blur-md shadow-sm hover:shadow-md transition-all rounded-xl relative overflow-hidden group">
          <div className="absolute -right-6 -bottom-6 w-20 h-20 bg-amber-500/10 rounded-full blur-xl group-hover:bg-amber-500/20 transition-all pointer-events-none" />
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20 shrink-0">
                <Zap className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs text-muted-foreground font-semibold truncate">
                  Đặc Quyền 24/7
                </div>
                <div className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono tabular-nums leading-tight">
                  {privileged247Count}
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                {hasExemptSummary ? (
                  <>
                    <span>
                      <span className="font-mono tabular-nums font-semibold text-foreground">
                        {proCount}
                      </span>{" "}
                      PRO
                    </span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                      <span className="font-mono tabular-nums">{exemptCount}</span> Hội viên
                    </span>
                  </>
                ) : (
                  <>
                    <span>Tỷ lệ thành viên</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      <span className="font-mono tabular-nums">{proPercent}%</span> VIP
                    </span>
                  </>
                )}
              </div>
              <div className="h-1.5 w-full bg-muted/70 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-amber-500 to-amber-600 h-full transition-all duration-500 rounded-full"
                  style={{ width: `${hasExemptSummary ? privileged247Percent : proPercent}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Metric 3: Active Bot Pool (Active 7d) */}
        <Card className="border border-border/70 hover:border-emerald-500/40 bg-card/85 backdrop-blur-md shadow-sm hover:shadow-md transition-all rounded-xl relative overflow-hidden group">
          <div className="absolute -right-6 -bottom-6 w-20 h-20 bg-emerald-500/10 rounded-full blur-xl group-hover:bg-emerald-500/20 transition-all pointer-events-none" />
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20 shrink-0">
                <Bot className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs text-muted-foreground font-semibold truncate">
                  Bot Hoạt Động (7d)
                </div>
                <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono tabular-nums leading-tight">
                  {activeBotPoolCount}
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                {hasKeepAliveSummary ? (
                  <>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      <span className="font-mono tabular-nums">{activePoolPercent}%</span> chạy hàng
                      ngày
                    </span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                      <span className="font-mono tabular-nums">{dormantCount}</span> ngủ đông
                    </span>
                  </>
                ) : (
                  <>
                    <span>Tự động hóa</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      <span className="font-mono tabular-nums">{activePoolPercent}%</span> active
                    </span>
                  </>
                )}
              </div>
              <div className="h-1.5 w-full bg-muted/70 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-emerald-600 h-full transition-all duration-500 rounded-full"
                  style={{ width: `${activePoolPercent}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Metric 4: Active Giftcodes */}
        <Card
          onClick={() => setActiveTab("giftcodes")}
          className="border border-border/70 hover:border-purple-500/40 bg-card/85 backdrop-blur-md shadow-sm hover:shadow-md transition-all rounded-xl relative overflow-hidden group cursor-pointer"
        >
          <div className="absolute -right-6 -bottom-6 w-20 h-20 bg-purple-500/10 rounded-full blur-xl group-hover:bg-purple-500/20 transition-all pointer-events-none" />
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-500/20 shrink-0">
                <Gift className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs text-muted-foreground font-semibold truncate">
                  Giftcode Khả Dụng
                </div>
                <div className="text-2xl font-black text-purple-600 dark:text-purple-400 font-mono tabular-nums leading-tight">
                  {activeCodesCount}
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Kho mã khả dụng</span>
                <span className="font-bold text-purple-600 dark:text-purple-400">
                  <span className="font-mono tabular-nums">{giftCodesCount}</span> tổng
                </span>
              </div>
              <div className="h-1.5 w-full bg-muted/70 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-purple-500 to-indigo-600 h-full transition-all duration-500 rounded-full"
                  style={{
                    width: `${
                      giftCodesCount > 0 ? Math.round((activeCodesCount / giftCodesCount) * 100) : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 2-Column Layout: Sticky Left Sidebar + Flexible Main Panel */}
      <div className="flex flex-col lg:flex-row lg:items-start gap-6">
        <AdminSidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          badges={{
            accountsCount: totalAccountsCount,
            activeProCount: proCount,
            activeGiftcodesCount: giftCodesCount,
            redemptionsCount: redemptionsCount,
            failedRedemptionsCount: failedRedemptionsCount,
            checkinsCount: checkinsCount,
            systemParamsCount: systemParamsCount,
            proxiesHealthy: proxySummary?.healthy,
            proxiesTotal: proxySummary?.total,
            announcementsActiveCount: announcementsSummary?.active,
            announcementsTotalCount: announcementsSummary?.total,
          }}
        />

        <div
          id={`admin-tabpanel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`admin-tab-${activeTab}`}
          className="flex-1 min-w-0 space-y-6"
        >
          {activeTab === "accounts" && (
            <TabAccounts
              accounts={accounts}
              initialSummary={accountsSummary}
              onToggle={handleToggle}
              updatingId={updatingId}
              refreshSignal={refreshSignal}
              onSummaryChange={setAccountsSummary}
              accCountryFilter={accCountryFilter}
              setAccCountryFilter={setAccCountryFilter}
              accSpenderTierFilter={accSpenderTierFilter}
              setAccSpenderTierFilter={setAccSpenderTierFilter}
              onOpenAccountPayments={handleOpenAccountPayments}
              onProChanged={() => {
                void handleUnifiedRefresh();
              }}
            />
          )}

          {activeTab === "subscriptions" && (
            <TabSubscriptions
              refreshSignal={refreshSignal}
              onChanged={() => {
                void handleUnifiedRefresh();
              }}
            />
          )}

          {activeTab === "whale-analytics" && (
            <TabWhaleAnalytics
              onOpenAccountPayments={handleOpenAccountPayments}
              refreshSignal={refreshSignal}
            />
          )}

          {activeTab === "giftcodes" && <TabGiftcodes refreshSignal={refreshSignal} />}

          {activeTab === "redemptions" && <TabRedemptions refreshSignal={refreshSignal} />}

          {activeTab === "checkins" && <TabCheckins refreshSignal={refreshSignal} />}

          {activeTab === "guides" && (
            <TabGuides onStatsChange={loadStats} refreshSignal={refreshSignal} />
          )}

          {activeTab === "comments" && (
            <TabComments onStatsChange={loadStats} refreshSignal={refreshSignal} />
          )}

          {activeTab === "system-params" && (
            <TabSystemParams
              onParamsCountChange={setSystemParamsCount}
              refreshSignal={refreshSignal}
            />
          )}

          {activeTab === "proxies" && (
            <TabProxies
              onSummaryChange={setProxySummary}
              activeKeepAliveCount={accountsSummary?.active_keepalive_count}
              refreshSignal={refreshSignal}
            />
          )}

          {activeTab === "announcements" && (
            <TabAnnouncements
              onSummaryChange={setAnnouncementsSummary}
              refreshSignal={refreshSignal}
            />
          )}
        </div>
      </div>

      {/* Shared Dual-Channel Payment History Dialog */}
      <AccountPaymentsDialog
        account={selectedAccountForPayments}
        open={isPaymentsOpen}
        onOpenChange={(open) => {
          setIsPaymentsOpen(open);
          if (!open) setSelectedAccountForPayments(null);
        }}
      />
    </div>
  );
}
