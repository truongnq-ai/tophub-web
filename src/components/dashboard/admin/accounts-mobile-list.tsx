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
import { formatLocalizedDate } from "@/lib/timezone";
import type { AdminAccountItem } from "@/types/api";
import { AccountAvatar } from "./account-avatar";
import { AdminEmptyState } from "./empty-state";
import { ServerTag } from "./server-tag";
import {
  formatCompactVnd,
  getKeepAliveStatusMeta,
  getTierBadgeMeta,
  getTokenStatusMeta,
} from "./account-display-helpers";

interface AccountsMobileListProps {
  accounts: AdminAccountItem[];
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

export function AccountsMobileList({
  accounts,
  copiedUid,
  updatingId,
  onCopyUid,
  onToggle,
  onOpenRedemptions,
  onOpenPayments,
  onOpenCheckins,
  onOpenPro,
  onClearFilters,
}: AccountsMobileListProps) {
  if (accounts.length === 0) {
    return (
      <AdminEmptyState
        title="Không tìm thấy tài khoản game nào"
        description="Không có tài khoản nào phù hợp với các tiêu chí tìm kiếm hoặc bộ lọc hiện tại."
        onClearFilters={onClearFilters}
        clearLabel="Đặt lại bộ lọc"
      />
    );
  }

  return (
    <div className="divide-y divide-border/60">
      {accounts.map((acc) => {
        const isPro = acc.active_plan === "PRO";
        const tierMeta = getTierBadgeMeta(acc.spender_tier);
        const tokenMeta = getTokenStatusMeta(acc.token_status);
        const keepAliveMeta = getKeepAliveStatusMeta(acc);
        const totalSpentVnd = acc.total_spent_vnd_est ?? 0;

        return (
          <div key={acc.id} className="p-4 space-y-3 bg-card/40">
            {/* Row 1: Identity + Plan */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <AccountAvatar nickname={acc.nickname} isPro={isPro} size="md" />
                <div className="min-w-0">
                  <div className="text-base font-bold text-foreground truncate">
                    {acc.nickname || "Vô danh"}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {acc.uid}
                    </span>
                    <button
                      type="button"
                      onClick={() => onCopyUid(acc.uid)}
                      aria-label={`Sao chép UID ${acc.uid}`}
                      className="min-h-[44px] min-w-[44px] -my-2 inline-flex items-center justify-center text-muted-foreground hover:text-primary cursor-pointer"
                    >
                      {copiedUid === acc.uid ? (
                        <Check className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <ServerTag serverId={acc.server_id} />
                {isPro ? (
                  <Badge className="bg-amber-500 text-zinc-950 font-black text-xs">PRO</Badge>
                ) : (
                  <Badge variant="outline" className="text-xs text-muted-foreground">
                    FREE
                  </Badge>
                )}
              </div>
            </div>

            {/* Row 2: Tonal Surface Metrics */}
            <div className="rounded-xl bg-muted/40 p-3 grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <div className="text-muted-foreground">Tổng nạp & Hạng</div>
                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                  <span className="font-mono font-bold text-foreground tabular-nums">
                    {formatCompactVnd(totalSpentVnd)}
                  </span>
                  <span
                    className={`inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-bold ${tierMeta.className}`}
                  >
                    {tierMeta.label}
                  </span>
                </div>
              </div>

              <div>
                <div className="text-muted-foreground">Bot Token & Keep-Alive</div>
                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs font-semibold ${tokenMeta.className}`}
                  >
                    {tokenMeta.tone === "amber" ? (
                      <AlertTriangle className="h-3 w-3" />
                    ) : (
                      <CheckCircle2 className="h-3 w-3" />
                    )}
                    {tokenMeta.label}
                  </span>
                  <span
                    className={`inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold ${keepAliveMeta.badgeClassName}`}
                  >
                    {keepAliveMeta.label}
                  </span>
                </div>
              </div>

              <div className="col-span-2 flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/40">
                <span>
                  Web: {keepAliveMeta.relativeLastActive || "Chưa ghi nhận"}
                  {keepAliveMeta.remainingDays ? ` • ${keepAliveMeta.remainingDays}` : ""}
                </span>
                <span className="font-mono tabular-nums">
                  {formatLocalizedDate(acc.created_at, "vi")}
                </span>
              </div>
            </div>

            {/* Row 3: Auto Switches */}
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between rounded-xl bg-muted/30 px-3 min-h-[44px]">
                <span className="text-sm font-medium text-foreground">Săn code</span>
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

              <div className="flex items-center justify-between rounded-xl bg-muted/30 px-3 min-h-[44px]">
                <span className="text-sm font-medium text-foreground">Điểm danh</span>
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

            {/* Row 4: Action Buttons (>= 44px touch targets) */}
            <div className={onOpenPro ? "grid grid-cols-2 gap-2" : "grid grid-cols-3 gap-2"}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px] gap-1.5 text-xs font-semibold cursor-pointer"
                onClick={() => onOpenRedemptions(acc)}
              >
                <Gift className="h-4 w-4 text-emerald-500" />
                <span>Giftcode</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px] gap-1.5 text-xs font-semibold cursor-pointer"
                onClick={() => onOpenPayments(acc)}
              >
                <Receipt className="h-4 w-4 text-amber-500" />
                <span>Lịch sử nạp</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px] gap-1.5 text-xs font-semibold cursor-pointer"
                onClick={() => onOpenCheckins(acc)}
              >
                <CalendarCheck className="h-4 w-4 text-blue-500" />
                <span>Điểm danh</span>
              </Button>
              {onOpenPro && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[44px] gap-1.5 text-xs font-semibold cursor-pointer text-purple-600 dark:text-purple-400 border-purple-500/30 hover:bg-purple-500/10"
                  onClick={() => onOpenPro(acc)}
                >
                  <BadgeCheck className="h-4 w-4 text-purple-500" />
                  <span>Gói PRO</span>
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
