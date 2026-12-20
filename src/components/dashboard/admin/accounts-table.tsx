"use client";

import React from "react";
import {
  AlertTriangle,
  BadgeCheck,
  CalendarCheck,
  Check,
  CheckCircle2,
  Copy,
  Gift,
  Loader2,
  Receipt,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { TableSkeletonRows } from "@/components/ui/table-loader";
import { formatLocalizedDate } from "@/lib/timezone";
import type { AdminAccountItem } from "@/types/api";
import { AccountAvatar } from "./account-avatar";
import { AdminTooltip } from "./admin-tooltip";
import { AdminEmptyState } from "./empty-state";
import { ServerTag } from "./server-tag";
import {
  formatCompactVnd,
  getDaysRemaining,
  getKeepAliveStatusMeta,
  getTierBadgeMeta,
  getTokenStatusMeta,
} from "./account-display-helpers";

interface AccountsTableProps {
  accounts: AdminAccountItem[];
  isTableLoading: boolean;
  pageSize: number;
  copiedUid: string | null;
  updatingId: string | null;
  onCopyUid: (uid: string) => void;
  onToggle: (
    accountId: string,
    key: "auto_redeem" | "auto_checkin",
    currentVal: boolean
  ) => Promise<void>;
  onOpenRedemptions: (acc: AdminAccountItem) => void;
  onOpenPayments: (acc: AdminAccountItem) => void;
  onOpenCheckins: (acc: AdminAccountItem) => void;
  onOpenPro?: (acc: AdminAccountItem) => void;
  onClearFilters: () => void;
}

export function AccountsTable({
  accounts,
  isTableLoading,
  pageSize,
  copiedUid,
  updatingId,
  onCopyUid,
  onToggle,
  onOpenRedemptions,
  onOpenPayments,
  onOpenCheckins,
  onOpenPro,
  onClearFilters,
}: AccountsTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/45 text-muted-foreground uppercase text-xs tracking-wide border-b border-border/50 font-heading font-bold">
          <tr>
            <th className="px-4 py-3 whitespace-nowrap">Nhân Vật / UID</th>
            <th className="px-4 py-3 whitespace-nowrap">Máy Chủ</th>
            <th className="px-4 py-3 whitespace-nowrap">Tổng Nạp / Hạng</th>
            <th className="px-4 py-3 whitespace-nowrap">Gói Cước</th>
            <th className="px-4 py-3 whitespace-nowrap">Auto Bot</th>
            <th className="px-4 py-3 whitespace-nowrap">Bot Token</th>
            <th className="px-4 py-3 whitespace-nowrap">Hoạt Động Web</th>
            <th className="px-4 py-3 text-right whitespace-nowrap">Thao Tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/40 text-card-foreground">
          {isTableLoading && accounts.length === 0 ? (
            <TableSkeletonRows rows={pageSize > 10 ? 10 : pageSize} columns={8} />
          ) : accounts.length > 0 ? (
            accounts.map((acc) => {
              const isPro = acc.active_plan === "PRO";
              const daysRemaining = getDaysRemaining(acc.ends_at);
              const tierMeta = getTierBadgeMeta(acc.spender_tier);
              const tokenMeta = getTokenStatusMeta(acc.token_status);
              const keepAliveMeta = getKeepAliveStatusMeta(acc);
              const totalSpentVnd = acc.total_spent_vnd_est ?? 0;
              const funtapSpent = acc.funtap_spent_vnd ?? 0;
              const storePts = acc.store_spent_pts ?? 0;

              return (
                <tr key={acc.id} className="hover:bg-muted/30 transition-colors group">
                  {/* 1. Character / UID / Created Date */}
                  <td className="px-4 py-3.5 align-top">
                    <div className="flex items-start gap-3">
                      <AccountAvatar nickname={acc.nickname} isPro={isPro} size="md" />
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-foreground text-sm truncate">
                          {acc.nickname || "Vô danh"}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            {acc.uid}
                          </span>
                          <button
                            type="button"
                            onClick={() => onCopyUid(acc.uid)}
                            title="Sao chép UID"
                            aria-label={`Sao chép UID ${acc.uid}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:text-primary hover:bg-muted/60 transition-colors cursor-pointer"
                          >
                            {copiedUid === acc.uid ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        <div className="text-xs text-muted-foreground font-sans">
                          Tạo:{" "}
                          <span className="font-mono tabular-nums">
                            {formatLocalizedDate(acc.created_at, "vi")}
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* 2. Server & Country */}
                  <td className="px-4 py-3.5 align-top">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <ServerTag serverId={acc.server_id} />
                      {acc.country && acc.country !== "UNKNOWN" && (
                        <span
                          title={`Quốc gia: ${acc.country}`}
                          className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-xs font-semibold text-muted-foreground"
                        >
                          {acc.country}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* 3. Spending & Spender Tier */}
                  <td className="px-4 py-3.5 align-top">
                    <button
                      type="button"
                      onClick={() => onOpenPayments(acc)}
                      title="Xem chi tiết lịch sử nạp"
                      className="text-left group/spend cursor-pointer focus:outline-none space-y-1"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`font-mono text-sm font-extrabold tabular-nums group-hover/spend:underline ${
                            totalSpentVnd > 0
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-muted-foreground"
                          }`}
                        >
                          {formatCompactVnd(totalSpentVnd)}
                        </span>
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-bold ${tierMeta.className}`}
                        >
                          {tierMeta.label}
                        </span>
                      </div>
                      {(funtapSpent > 0 || storePts > 0) && (
                        <div className="text-xs text-muted-foreground font-mono tabular-nums">
                          {funtapSpent > 0 && `FT: ${formatCompactVnd(funtapSpent)}`}
                          {funtapSpent > 0 && storePts > 0 && " • "}
                          {storePts > 0 && `Store: ${storePts.toLocaleString("vi-VN")} Pts`}
                        </div>
                      )}
                    </button>
                  </td>

                  {/* 4. Plan */}
                  <td className="px-4 py-3.5 align-top">
                    <div className="space-y-1">
                      {isPro ? (
                        <Badge className="bg-gradient-to-r from-amber-500 to-amber-600 text-zinc-950 font-black text-xs uppercase shadow-sm">
                          PRO
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-border/70 text-muted-foreground text-xs font-semibold"
                        >
                          FREE
                        </Badge>
                      )}
                      {acc.ends_at && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {daysRemaining !== null && daysRemaining <= 0 ? (
                            <Badge variant="destructive" className="text-xs px-1.5 py-0">
                              Hết hạn
                            </Badge>
                          ) : daysRemaining !== null && daysRemaining <= 7 ? (
                            <Badge className="bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-xs px-1.5 py-0">
                              Còn {daysRemaining} ngày
                            </Badge>
                          ) : null}
                          <span className="text-xs text-muted-foreground font-mono tabular-nums">
                            {formatLocalizedDate(acc.ends_at, "vi")}
                          </span>
                        </div>
                      )}
                    </div>
                  </td>

                  {/* 5. Auto Bot (2 Stacked Switches — preserves order: auto_redeem first, auto_checkin second) */}
                  <td className="px-4 py-3.5 align-top">
                    <div className="space-y-2 min-w-[145px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                          Săn code
                        </span>
                        <div className="flex items-center gap-1.5">
                          {updatingId === `${acc.id}-auto_redeem` && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                          )}
                          <Switch
                            checked={acc.auto_redeem}
                            aria-label={`Tự săn code ${acc.nickname || acc.uid}`}
                            onCheckedChange={() =>
                              onToggle(acc.id, "auto_redeem", acc.auto_redeem)
                            }
                            disabled={updatingId === `${acc.id}-auto_redeem`}
                            className={acc.auto_redeem ? "bg-emerald-500" : ""}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                          Điểm danh
                        </span>
                        <div className="flex items-center gap-1.5">
                          {updatingId === `${acc.id}-auto_checkin` && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                          )}
                          <Switch
                            checked={acc.auto_checkin}
                            aria-label={`Tự điểm danh ${acc.nickname || acc.uid}`}
                            onCheckedChange={() =>
                              onToggle(acc.id, "auto_checkin", acc.auto_checkin)
                            }
                            disabled={updatingId === `${acc.id}-auto_checkin`}
                            className={acc.auto_checkin ? "bg-emerald-500" : ""}
                          />
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* 6. Bot Token */}
                  <td className="px-4 py-3.5 align-top">
                    <AdminTooltip content={tokenMeta.tooltip}>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border cursor-help whitespace-nowrap ${tokenMeta.className}`}
                      >
                        {tokenMeta.tone === "amber" ? (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>{tokenMeta.label}</span>
                      </span>
                    </AdminTooltip>
                  </td>

                  {/* 7. Web Keep-Alive Activity */}
                  <td className="px-4 py-3.5 align-top">
                    <div className="space-y-1">
                      {keepAliveMeta.tooltip ? (
                        <AdminTooltip content={keepAliveMeta.tooltip}>
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold cursor-help whitespace-nowrap ${keepAliveMeta.badgeClassName}`}
                          >
                            {keepAliveMeta.label}
                          </span>
                        </AdminTooltip>
                      ) : (
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${keepAliveMeta.badgeClassName}`}
                        >
                          {keepAliveMeta.label}
                        </span>
                      )}
                      {keepAliveMeta.relativeLastActive && (
                        <p className="text-xs text-muted-foreground font-sans">
                          {keepAliveMeta.relativeLastActive}
                        </p>
                      )}
                      {keepAliveMeta.remainingDays && (
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                          {keepAliveMeta.remainingDays}
                        </p>
                      )}
                    </div>
                  </td>

                  {/* 8. Actions */}
                  <td className="px-4 py-3.5 align-top text-right">
                    <div className="flex items-center justify-end gap-1">
                      <AdminTooltip content="Lịch sử nhận giftcode">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-9 w-9 p-0 text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                          onClick={() => onOpenRedemptions(acc)}
                        >
                          <Gift className="h-4 w-4" />
                          <span className="sr-only">Lịch sử nhận giftcode</span>
                        </Button>
                      </AdminTooltip>

                      <AdminTooltip content="Lịch sử nạp Funtap & Official Store">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-9 w-9 p-0 text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-500/10 cursor-pointer"
                          onClick={() => onOpenPayments(acc)}
                        >
                          <Receipt className="h-4 w-4" />
                          <span className="sr-only">Lịch sử nạp Funtap</span>
                        </Button>
                      </AdminTooltip>

                      <AdminTooltip content="Lịch sử điểm danh (2 tuần)">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-9 w-9 p-0 text-muted-foreground hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-500/10 cursor-pointer"
                          onClick={() => onOpenCheckins(acc)}
                        >
                          <CalendarCheck className="h-4 w-4" />
                          <span className="sr-only">Lịch sử điểm danh</span>
                        </Button>
                      </AdminTooltip>

                      {onOpenPro && (
                        <AdminTooltip content="Quản lý gói PRO (Cấp / Gia hạn / Thu hồi)">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-9 w-9 p-0 text-muted-foreground hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-500/10 cursor-pointer"
                            onClick={() => onOpenPro(acc)}
                          >
                            <BadgeCheck className="h-4 w-4" />
                            <span className="sr-only">Quản lý gói PRO</span>
                          </Button>
                        </AdminTooltip>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={8} className="p-0">
                <AdminEmptyState
                  title="Không tìm thấy tài khoản game nào"
                  description="Không có tài khoản nào phù hợp với các tiêu chí tìm kiếm hoặc bộ lọc hiện tại."
                  onClearFilters={onClearFilters}
                  clearLabel="Đặt lại bộ lọc"
                />
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
