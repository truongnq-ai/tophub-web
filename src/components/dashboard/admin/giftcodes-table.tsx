"use client";

import React from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  Loader2,
  Pencil,
  RefreshCw,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableSkeletonRows } from "@/components/ui/table-loader";
import { formatLocalizedDate } from "@/lib/timezone";
import { AdminEmptyState } from "./empty-state";
import type { AdminGiftCode } from "./types";

export interface GiftcodeProgressMeta {
  denominator: number;
  isUsingActivePool: boolean;
  isLegacyOverflow: boolean;
  label: string;
  pct: number;
  barClass: string;
  tooltip: string;
}

export function getGiftcodeProgressMeta(item: AdminGiftCode): GiftcodeProgressMeta {
  const hasActiveEligible = typeof item.active_eligible_count === "number";
  const denominator = hasActiveEligible
    ? item.active_eligible_count!
    : item.total_accounts || 0;
  const isLegacyOverflow =
    hasActiveEligible && denominator >= 0 && item.redeemed_count > denominator;

  const rawPct =
    denominator > 0
      ? Math.round((item.redeemed_count / denominator) * 100)
      : item.redeemed_count > 0
        ? 100
        : 0;
  const pct = Math.min(100, Math.max(0, rawPct));

  const label = isLegacyOverflow
    ? `Đã đổi ${item.redeemed_count} (${denominator} Active)`
    : `${item.redeemed_count}/${denominator}`;

  const barClass =
    pct === 100 ? "bg-emerald-500" : pct > 50 ? "bg-primary" : "bg-amber-500";

  const tooltip = isLegacyOverflow
    ? `Mã cũ đã đổi ${item.redeemed_count} lượt (vượt tập Active 7d hiện tại ${denominator} tài khoản) — hiển thị 100%`
    : hasActiveEligible
      ? `Đã đổi ${item.redeemed_count}/${denominator} tài khoản Active 7d đủ điều kiện`
      : `Xem danh sách tài khoản đã nhận mã ${item.code}`;

  return {
    denominator,
    isUsingActivePool: hasActiveEligible,
    isLegacyOverflow,
    label,
    pct,
    barClass,
    tooltip,
  };
}

export function renderGiftcodeStatusBadge(status: AdminGiftCode["status"]) {
  if (status === "VALID") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300 font-semibold bg-emerald-500/15 px-2.5 py-0.5 rounded-md border border-emerald-500/30">
        <CheckCircle2 className="h-3.5 w-3.5" />
        VALID
      </span>
    );
  }
  if (status === "PENDING_VALIDATION") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300 font-semibold bg-amber-500/15 px-2.5 py-0.5 rounded-md border border-amber-500/30">
        <Clock className="h-3.5 w-3.5" />
        CHỜ DUYỆT
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-semibold bg-muted px-2.5 py-0.5 rounded-md border border-border">
      <AlertTriangle className="h-3.5 w-3.5" />
      HẾT HẠN
    </span>
  );
}

interface GiftcodesTableProps {
  codes: AdminGiftCode[];
  isLoading: boolean;
  pageSize: number;
  copiedCode: string | null;
  checkingCodeId: string | null;
  onCopyCode: (code: string) => void;
  onOpenEdit: (item: AdminGiftCode) => void;
  onOpenReceivers: (item: AdminGiftCode) => void;
  onCheckCode: (item: AdminGiftCode) => void;
  onClearFilters: () => void;
}

export function GiftcodesTable({
  codes,
  isLoading,
  pageSize,
  copiedCode,
  checkingCodeId,
  onCopyCode,
  onOpenEdit,
  onOpenReceivers,
  onCheckCode,
  onClearFilters,
}: GiftcodesTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/40 text-muted-foreground uppercase text-xs tracking-wider border-b border-border/50 font-heading font-bold whitespace-nowrap">
          <tr>
            <th className="px-4 py-3">Mã Giftcode</th>
            <th className="px-4 py-3">Nguồn</th>
            <th className="px-4 py-3">Trạng Thái</th>
            <th className="px-4 py-3">Phần Thưởng</th>
            <th className="px-4 py-3">Hạn Dùng</th>
            <th className="px-4 py-3">Tiến Độ Đổi Mã</th>
            <th className="px-4 py-3 text-right">Thao Tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/40 text-card-foreground">
          {isLoading && codes.length === 0 ? (
            <TableSkeletonRows rows={pageSize > 10 ? 10 : pageSize} columns={7} />
          ) : codes.length > 0 ? (
            codes.map((item) => {
              const progress = getGiftcodeProgressMeta(item);
              const isValid = item.status === "VALID";

              return (
                <tr key={item.id} className="hover:bg-muted/30 transition-colors group">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono font-bold text-sm px-2.5 py-1 rounded-md border transition-all ${
                          isValid
                            ? "text-purple-700 dark:text-purple-300 bg-purple-500/10 border-purple-500/30 group-hover:border-purple-500/60 shadow-xs"
                            : "text-foreground bg-muted/60 border-border/60"
                        }`}
                      >
                        {item.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCopyCode(item.code)}
                        title="Sao chép mã"
                        aria-label={`Sao chép mã ${item.code}`}
                        className="text-muted-foreground hover:text-primary transition-colors p-1.5 rounded cursor-pointer"
                      >
                        {copiedCode === item.code ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 font-sans">
                      Phát hiện: {formatLocalizedDate(item.discovered_at, "vi")}
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <Badge
                      variant="outline"
                      className="border-border/60 bg-background/60 text-muted-foreground text-xs font-medium"
                    >
                      {item.source}
                    </Badge>
                  </td>

                  <td className="px-4 py-3.5">{renderGiftcodeStatusBadge(item.status)}</td>

                  <td className="px-4 py-3.5 text-muted-foreground max-w-xs truncate text-xs sm:text-sm font-sans">
                    {item.rewards || "—"}
                  </td>

                  <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground tabular-nums">
                    {item.valid_to ? formatLocalizedDate(item.valid_to, "vi") : "Không giới hạn"}
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="space-y-1.5 min-w-[150px] max-w-[200px]">
                      <button
                        type="button"
                        onClick={() => onOpenReceivers(item)}
                        className="w-full flex items-center justify-between gap-2 text-xs font-mono hover:text-primary transition-colors group/rec text-left py-0.5 rounded cursor-pointer tabular-nums"
                        title={progress.tooltip}
                      >
                        <span className="font-semibold text-foreground group-hover/rec:text-primary flex items-center gap-1 truncate">
                          <Users className="h-3.5 w-3.5 text-muted-foreground group-hover/rec:text-primary shrink-0" />
                          <span>{progress.label}</span>
                        </span>
                        <span className="text-muted-foreground group-hover/rec:text-primary font-semibold shrink-0">
                          {progress.pct}%
                        </span>
                      </button>
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${progress.barClass}`}
                          style={{ width: `${progress.pct}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onOpenEdit(item)}
                        className="h-9 px-2.5 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 gap-1 cursor-pointer"
                        title="Chỉnh sửa mã Giftcode"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Sửa</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onOpenReceivers(item)}
                        className="h-9 px-2.5 text-xs font-semibold text-primary hover:text-primary hover:bg-primary/10 gap-1 cursor-pointer"
                        title="Xem danh sách tài khoản đã nhận"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Người nhận</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onCheckCode(item)}
                        disabled={checkingCodeId === item.id}
                        className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                        title="Kiểm tra trạng thái trên game"
                      >
                        {checkingCodeId === item.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={7} className="p-0">
                <AdminEmptyState
                  title="Không tìm thấy mã Giftcode nào"
                  description="Không có mã nào phù hợp với từ khóa hoặc bộ lọc trạng thái."
                  onClearFilters={onClearFilters}
                />
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
