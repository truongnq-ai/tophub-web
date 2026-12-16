"use client";

import React from "react";
import { Check, Copy, Eye, Loader2, Pencil, RefreshCw, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatLocalizedDate } from "@/lib/timezone";
import { AdminEmptyState } from "./empty-state";
import {
  getGiftcodeProgressMeta,
  renderGiftcodeStatusBadge,
} from "./giftcodes-table";
import type { AdminGiftCode } from "./types";

interface GiftcodesMobileListProps {
  codes: AdminGiftCode[];
  isLoading: boolean;
  copiedCode: string | null;
  checkingCodeId: string | null;
  onCopyCode: (code: string) => void;
  onOpenEdit: (item: AdminGiftCode) => void;
  onOpenReceivers: (item: AdminGiftCode) => void;
  onCheckCode: (item: AdminGiftCode) => void;
  onClearFilters: () => void;
}

export function GiftcodesMobileList({
  codes,
  isLoading,
  copiedCode,
  checkingCodeId,
  onCopyCode,
  onOpenEdit,
  onOpenReceivers,
  onCheckCode,
  onClearFilters,
}: GiftcodesMobileListProps) {
  if (isLoading && codes.length === 0) {
    return (
      <div className="divide-y divide-border/60">
        {[1, 2, 3].map((i) => (
          <div key={i} className="p-4 space-y-3 animate-pulse">
            <div className="flex items-center justify-between">
              <div className="h-6 w-28 rounded bg-muted" />
              <div className="h-6 w-20 rounded bg-muted" />
            </div>
            <div className="h-16 rounded-xl bg-muted/60" />
            <div className="h-11 rounded-lg bg-muted/50" />
          </div>
        ))}
      </div>
    );
  }

  if (codes.length === 0) {
    return (
      <AdminEmptyState
        title="Không tìm thấy mã Giftcode nào"
        description="Không có mã nào phù hợp với từ khóa hoặc bộ lọc trạng thái."
        onClearFilters={onClearFilters}
      />
    );
  }

  return (
    <div className="divide-y divide-border/60">
      {codes.map((item) => {
        const progress = getGiftcodeProgressMeta(item);
        const isValid = item.status === "VALID";

        return (
          <div key={item.id} className="p-4 space-y-3 bg-card/40">
            {/* Row 1: Code + Copy + Status */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-mono font-bold text-sm px-2.5 py-1 rounded-md border ${
                      isValid
                        ? "text-purple-700 dark:text-purple-300 bg-purple-500/10 border-purple-500/30"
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
                    className="min-h-[44px] min-w-[44px] -my-2 inline-flex items-center justify-center text-muted-foreground hover:text-primary cursor-pointer"
                  >
                    {copiedCode === item.code ? (
                      <Check className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <div className="text-xs text-muted-foreground font-sans">
                  Phát hiện: {formatLocalizedDate(item.discovered_at, "vi")}
                </div>
              </div>

              <div className="shrink-0">{renderGiftcodeStatusBadge(item.status)}</div>
            </div>

            {/* Row 2: Tonal Surface Metadata & Progress */}
            <div className="rounded-xl bg-muted/40 p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Badge
                  variant="outline"
                  className="border-border/60 bg-background/70 text-muted-foreground text-xs font-medium"
                >
                  {item.source}
                </Badge>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  HSD: {item.valid_to ? formatLocalizedDate(item.valid_to, "vi") : "Không giới hạn"}
                </span>
              </div>

              {item.rewards && (
                <div className="text-xs sm:text-sm text-foreground font-sans line-clamp-2">
                  {item.rewards}
                </div>
              )}

              <button
                type="button"
                onClick={() => onOpenReceivers(item)}
                title={progress.tooltip}
                className="w-full space-y-1.5 text-left pt-1 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{progress.label}</span>
                  </span>
                  <span className="font-bold text-primary">{progress.pct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${progress.barClass}`}
                    style={{ width: `${progress.pct}%` }}
                  />
                </div>
              </button>
            </div>

            {/* Row 3: Touch-friendly Actions >= 44px */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenEdit(item)}
                title="Chỉnh sửa mã Giftcode"
                className="min-h-[44px] flex-1 text-xs font-semibold text-amber-700 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/10 gap-1.5 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Sửa</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenReceivers(item)}
                title="Xem danh sách tài khoản đã nhận"
                className="min-h-[44px] flex-1 text-xs font-semibold text-primary border-primary/30 hover:bg-primary/10 gap-1.5 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Người nhận</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => onCheckCode(item)}
                disabled={checkingCodeId === item.id}
                title="Kiểm tra trạng thái trên game"
                aria-label={`Kiểm tra mã ${item.code} trên game`}
                className="min-h-[44px] min-w-[44px] px-3 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {checkingCodeId === item.id ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
