"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  CalendarPlus,
  Clock,
  CreditCard,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableContainer, TableSkeletonRows } from "@/components/ui/table-loader";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { formatLocalizedDateTime } from "@/lib/timezone";
import { getAdminSubscriptionsAction } from "@/actions/admin";
import type {
  AdminAccountItem,
  AdminSubscriptionItem,
  AdminSubscriptionsSummary,
} from "@/types/api";
import { AccountAvatar } from "./account-avatar";
import { getDaysRemaining } from "./account-display-helpers";
import { AccountProDialog, renderSubscriptionSourceBadge } from "./account-pro-dialog";
import { AdminEmptyState } from "./empty-state";
import { AdminPagination } from "./pagination";
import { ServerTag } from "./server-tag";

type SubscriptionStatusFilter = "ALL" | "ACTIVE" | "EXPIRING_SOON" | "EXPIRED" | "CANCELED";
type SubscriptionSourceFilter = "ALL" | "ADMIN_GRANT" | "PAYMENT" | "TRIAL";

interface TabSubscriptionsProps {
  refreshSignal?: number;
  onChanged?: () => void;
}

function toAdminAccountStub(item: AdminSubscriptionItem): AdminAccountItem {
  return {
    id: item.game_account_id,
    uid: item.uid,
    nickname: item.nickname,
    server_id: item.server_id,
    country: item.country,
    active_plan: item.is_currently_active ? "PRO" : "FREE",
    active_plan_source: item.source,
    ends_at: item.is_currently_active ? item.ends_at : null,
    auto_redeem: item.auto_redeem,
    auto_checkin: item.auto_checkin,
    token_status: item.token_status,
    activity_status:
      item.activity_status === "ACTIVE" || item.activity_status === "DORMANT"
        ? item.activity_status
        : undefined,
    created_at: item.created_at,
  };
}

export function TabSubscriptions({ refreshSignal, onChanged }: TabSubscriptionsProps = {}) {
  const isMobile = useIsMobile();

  const [items, setItems] = useState<AdminSubscriptionItem[]>([]);
  const [summary, setSummary] = useState<AdminSubscriptionsSummary>({
    active_total: 0,
    admin_granted_active: 0,
    paid_active: 0,
    expiring_soon_7d: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<SubscriptionStatusFilter>("ALL");
  const [sourceFilter, setSourceFilter] = useState<SubscriptionSourceFilter>("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<AdminAccountItem | null>(null);

  const requestIdRef = useRef(0);
  const prevRefreshRef = useRef(refreshSignal);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchSubscriptions = useCallback(async () => {
    if (typeof getAdminSubscriptionsAction !== "function") return;
    const reqId = ++requestIdRef.current;
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await getAdminSubscriptionsAction({
        page,
        limit: pageSize,
        search: debouncedSearch || undefined,
        status: statusFilter,
        source: sourceFilter,
      });
      if (reqId !== requestIdRef.current) return;
      if (res.success && res.data) {
        setItems(res.data.items);
        setTotalItems(res.data.total);
        setTotalPages(res.data.total_pages);
        setSummary(res.data.summary);
      } else {
        setLoadError(res.error?.message || "Không thể tải danh sách gói PRO.");
      }
    } catch {
      if (reqId === requestIdRef.current) {
        setLoadError("Lỗi kết nối khi tải danh sách gói PRO.");
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [page, pageSize, debouncedSearch, statusFilter, sourceFilter]);

  useEffect(() => {
    void fetchSubscriptions();
  }, [fetchSubscriptions]);

  useEffect(() => {
    if (refreshSignal !== undefined && refreshSignal !== prevRefreshRef.current) {
      prevRefreshRef.current = refreshSignal;
      void fetchSubscriptions();
    }
  }, [refreshSignal, fetchSubscriptions]);

  const handleOpenBulkGrant = () => {
    setSelectedAccount(null);
    setDialogOpen(true);
  };

  const handleOpenManageAccount = (item: AdminSubscriptionItem) => {
    setSelectedAccount(toAdminAccountStub(item));
    setDialogOpen(true);
  };

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setSourceFilter("ALL");
    setPage(1);
  };

  const statusChips: Array<{ id: SubscriptionStatusFilter; label: string }> = [
    { id: "ALL", label: "Tất cả" },
    { id: "ACTIVE", label: "Đang hoạt động" },
    { id: "EXPIRING_SOON", label: "Sắp hết hạn ≤7d" },
    { id: "EXPIRED", label: "Đã hết hạn" },
    { id: "CANCELED", label: "Đã thu hồi" },
  ];

  const sourceChips: Array<{ id: SubscriptionSourceFilter; label: string }> = [
    { id: "ALL", label: "Mọi nguồn" },
    { id: "ADMIN_GRANT", label: "Admin cấp" },
    { id: "PAYMENT", label: "PayOS" },
    { id: "TRIAL", label: "Dùng thử" },
  ];

  return (
    <div className="space-y-4">
      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("ACTIVE");
            setSourceFilter("ALL");
            setPage(1);
          }}
          className="text-left rounded-2xl border border-border/70 bg-card/85 p-3.5 hover:border-purple-500/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <BadgeCheck className="h-4 w-4 text-purple-600 dark:text-purple-400" />
            <span>Đang PRO</span>
          </div>
          <div className="mt-1 text-2xl font-black font-mono tabular-nums text-foreground">
            {summary.active_total}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("ACTIVE");
            setSourceFilter("ADMIN_GRANT");
            setPage(1);
          }}
          className="text-left rounded-2xl border border-border/70 bg-card/85 p-3.5 hover:border-purple-500/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-purple-600 dark:text-purple-400" />
            <span>Admin cấp</span>
          </div>
          <div className="mt-1 text-2xl font-black font-mono tabular-nums text-purple-700 dark:text-purple-300">
            {summary.admin_granted_active}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("ACTIVE");
            setSourceFilter("PAYMENT");
            setPage(1);
          }}
          className="text-left rounded-2xl border border-border/70 bg-card/85 p-3.5 hover:border-amber-500/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <CreditCard className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>PayOS trả phí</span>
          </div>
          <div className="mt-1 text-2xl font-black font-mono tabular-nums text-amber-700 dark:text-amber-300">
            {summary.paid_active}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter("EXPIRING_SOON");
            setSourceFilter("ALL");
            setPage(1);
          }}
          className="text-left rounded-2xl border border-border/70 bg-card/85 p-3.5 hover:border-amber-500/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>Sắp hết hạn (≤7d)</span>
          </div>
          <div className="mt-1 text-2xl font-black font-mono tabular-nums text-amber-700 dark:text-amber-300">
            {summary.expiring_soon_7d}
          </div>
        </button>
      </div>

      {/* Main Surface Card */}
      <Card className="border border-border/60 bg-card/85 backdrop-blur-md rounded-2xl overflow-hidden shadow-lg">
        <CardHeader className="pb-4 border-b border-border/50 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg sm:text-xl font-bold font-heading text-card-foreground">
                Quản Lý Gói PRO &amp; Hội Viên
              </CardTitle>
              <CardDescription className="text-sm text-muted-foreground font-sans mt-0.5">
                Cấp PRO cho 1 hoặc nhiều UID, gia hạn nối tiếp và theo dõi nguồn gói ADMIN_GRANT / PayOS.
              </CardDescription>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => void fetchSubscriptions()}
                className="min-h-[44px] cursor-pointer gap-1.5 text-xs font-semibold"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Làm mới</span>
              </Button>
              <Button
                type="button"
                onClick={handleOpenBulkGrant}
                className="min-h-[44px] bg-purple-600 hover:bg-purple-500 text-white font-semibold gap-1.5 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Cấp PRO</span>
              </Button>
            </div>
          </div>

          {/* Search & MD3 Filter Chips */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm theo UID, tên nhân vật, server hoặc ghi chú..."
                className="pl-9 h-11 text-base bg-background border-border"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {statusChips.map((chip) => {
                const active = statusFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => {
                      setStatusFilter(chip.id);
                      setPage(1);
                    }}
                    aria-pressed={active}
                    className={`min-h-[44px] sm:min-h-[36px] rounded-full border px-3 text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? "bg-purple-600 text-white border-purple-600"
                        : "bg-muted/50 text-muted-foreground border-border/60 hover:text-foreground"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}

              <span className="hidden sm:inline text-border">|</span>

              {sourceChips.map((chip) => {
                const active = sourceFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => {
                      setSourceFilter(chip.id);
                      setPage(1);
                    }}
                    aria-pressed={active}
                    className={`min-h-[44px] sm:min-h-[36px] rounded-full border px-3 text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? "bg-amber-500 text-zinc-950 border-amber-500"
                        : "bg-muted/50 text-muted-foreground border-border/60 hover:text-foreground"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loadError ? (
            <div className="p-6 text-center space-y-3">
              <p className="text-sm text-rose-600 dark:text-rose-400">{loadError}</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void fetchSubscriptions()}
                className="min-h-[44px] cursor-pointer"
              >
                Thử lại
              </Button>
            </div>
          ) : (
            <TableContainer
              isOverlayLoading={isLoading && items.length > 0}
              overlayLabel="Đang tải danh sách gói PRO..."
              className="border-0 rounded-none"
            >
              {isMobile ? (
                items.length === 0 && !isLoading ? (
                  <AdminEmptyState
                    title="Chưa có bản ghi gói PRO nào"
                    description="Không có gói PRO nào khớp với điều kiện tìm kiếm hoặc bộ lọc hiện tại."
                    onClearFilters={handleResetFilters}
                    clearLabel="Đặt lại bộ lọc"
                  />
                ) : (
                  <div className="divide-y divide-border/60">
                    {items.map((item) => {
                      const daysLeft = getDaysRemaining(item.ends_at);
                      return (
                        <div key={item.id} className="p-4 space-y-3 bg-card/40">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3 min-w-0">
                              <AccountAvatar
                                nickname={item.nickname}
                                isPro={item.is_currently_active}
                                size="md"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-sm text-foreground truncate">
                                  {item.nickname || "Vô danh"}
                                </div>
                                <div className="font-mono text-xs text-muted-foreground tabular-nums">
                                  {item.uid}
                                </div>
                              </div>
                            </div>
                            <ServerTag serverId={item.server_id} />
                          </div>

                          <div className="rounded-xl bg-muted/40 p-3 space-y-2 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {renderSubscriptionSourceBadge(item.source)}
                              <Badge
                                variant={item.is_currently_active ? "default" : "outline"}
                                className="text-xs"
                              >
                                {item.is_currently_active
                                  ? daysLeft !== null && daysLeft <= 7
                                    ? `Còn ${daysLeft} ngày`
                                    : "Đang PRO"
                                  : item.status}
                              </Badge>
                            </div>
                            <div className="font-mono text-muted-foreground tabular-nums">
                              Hết hạn: {formatLocalizedDateTime(item.ends_at, "vi")}
                            </div>
                            {item.note && (
                              <div className="text-foreground font-sans">{item.note}</div>
                            )}
                          </div>

                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleOpenManageAccount(item)}
                            className="w-full min-h-[44px] gap-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <CalendarPlus className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                            <span>Quản lý / Gia hạn PRO</span>
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted/45 text-muted-foreground uppercase text-xs tracking-wide border-b border-border/50 font-heading font-bold">
                      <tr>
                        <th className="px-4 py-3 whitespace-nowrap">Nhân Vật / UID</th>
                        <th className="px-4 py-3 whitespace-nowrap">Nguồn Gói</th>
                        <th className="px-4 py-3 whitespace-nowrap">Trạng Thái &amp; Thời Hạn</th>
                        <th className="px-4 py-3 whitespace-nowrap">Người Cấp &amp; Ghi Chú</th>
                        <th className="px-4 py-3 whitespace-nowrap">Bot Token</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40 text-card-foreground">
                      {isLoading && items.length === 0 ? (
                        <TableSkeletonRows rows={pageSize > 10 ? 10 : pageSize} columns={6} />
                      ) : items.length > 0 ? (
                        items.map((item) => {
                          const daysLeft = getDaysRemaining(item.ends_at);
                          return (
                            <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                              <td className="px-4 py-3.5 align-top">
                                <div className="flex items-start gap-3">
                                  <AccountAvatar
                                    nickname={item.nickname}
                                    isPro={item.is_currently_active}
                                    size="md"
                                  />
                                  <div className="min-w-0 space-y-0.5">
                                    <div className="font-bold text-foreground text-sm truncate">
                                      {item.nickname || "Vô danh"}
                                    </div>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                        {item.uid}
                                      </span>
                                      <ServerTag serverId={item.server_id} />
                                    </div>
                                  </div>
                                </div>
                              </td>

                              <td className="px-4 py-3.5 align-top">
                                {renderSubscriptionSourceBadge(item.source)}
                              </td>

                              <td className="px-4 py-3.5 align-top space-y-1 text-xs">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {item.is_currently_active ? (
                                    <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-semibold">
                                      Đang PRO
                                    </Badge>
                                  ) : (
                                    <Badge variant="outline" className="text-xs text-muted-foreground">
                                      {item.status === "CANCELED" ? "Đã thu hồi" : "Hết hạn"}
                                    </Badge>
                                  )}
                                  {item.is_currently_active &&
                                    daysLeft !== null &&
                                    daysLeft <= 7 && (
                                      <Badge className="bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/35 text-xs">
                                        Còn {daysLeft} ngày
                                      </Badge>
                                    )}
                                </div>
                                <div className="font-mono text-muted-foreground tabular-nums">
                                  {formatLocalizedDateTime(item.starts_at, "vi")} →{" "}
                                  {formatLocalizedDateTime(item.ends_at, "vi")}
                                </div>
                              </td>

                              <td className="px-4 py-3.5 align-top text-xs space-y-1 max-w-[260px]">
                                {item.granted_by && (
                                  <div className="inline-flex items-center gap-1 text-muted-foreground font-semibold">
                                    <Users className="h-3.5 w-3.5" />
                                    <span>{item.granted_by}</span>
                                  </div>
                                )}
                                <div className="text-foreground break-words">
                                  {item.note || (
                                    <span className="text-muted-foreground italic">Không có ghi chú</span>
                                  )}
                                </div>
                              </td>

                              <td className="px-4 py-3.5 align-top text-xs">
                                <Badge
                                  variant="outline"
                                  className={
                                    item.token_status === "READY" || item.token_status === "VALID"
                                      ? "border-emerald-500/30 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10"
                                      : "border-amber-500/35 text-amber-700 dark:text-amber-300 bg-amber-500/10"
                                  }
                                >
                                  {item.token_status}
                                </Badge>
                              </td>

                              <td className="px-4 py-3.5 align-top text-right">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleOpenManageAccount(item)}
                                  className="min-h-[38px] gap-1.5 text-xs font-semibold cursor-pointer"
                                >
                                  <CalendarPlus className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                                  <span>Quản lý</span>
                                </Button>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={6} className="p-0">
                            <AdminEmptyState
                              title="Chưa có bản ghi gói PRO nào"
                              description="Không có gói PRO nào khớp với điều kiện tìm kiếm hoặc bộ lọc hiện tại."
                              onClearFilters={handleResetFilters}
                              clearLabel="Đặt lại bộ lọc"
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
            currentPage={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        </CardContent>
      </Card>

      <AccountProDialog
        open={dialogOpen}
        onOpenChange={(next) => {
          setDialogOpen(next);
          if (!next) setSelectedAccount(null);
        }}
        account={selectedAccount}
        onSuccess={() => {
          void fetchSubscriptions();
          onChanged?.();
        }}
      />
    </div>
  );
}
