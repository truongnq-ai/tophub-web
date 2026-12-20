"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Info,
  Flame,
  Calendar,
  Sparkles,
  AlertTriangle,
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
import { TableContainer } from "@/components/ui/table-loader";
import { useToast } from "@/hooks/use-toast";
import {
  getAdminAccountCheckinsAction,
  retryAdminAccountTodayCheckinAction,
} from "@/actions/admin";
import type {
  AdminAccountItem,
  AdminAccountCheckinHistory,
  AdminAccountCheckinDay,
} from "@/types/api";
import { AccountAvatar } from "./account-avatar";
import { ServerTag } from "./server-tag";
import { formatLocalizedTimeWithTz } from "@/lib/timezone";

interface AccountCheckinsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: AdminAccountItem | null;
}

function getDayFallbackNote(day: AdminAccountCheckinDay): string {
  if (day.is_future) return "Chưa tới";
  if (day.api_message?.trim()) return day.api_message;
  switch (day.reason_code) {
    case "NOT_ENROLLED_YET":
      return "Chưa đăng ký bot vào ngày này";
    case "SLOT_RELEASED":
      return "Đã Ngừng Bot / Nhường Slot";
    case "DORMANT":
      return "Bot ngủ đông (quá 7 ngày chưa ghé web)";
    case "AUTO_CHECKIN_OFF":
      return "Đã tắt tự động điểm danh";
    case "TOKEN_ERROR":
      return "Phiên đăng nhập game lỗi / hết hạn";
    case "MISSED_NO_LOG":
      return "Không có lượt (Ngủ đông hoặc tạm dừng)";
    default:
      return "Không có lượt";
  }
}

export function AccountCheckinsDialog({
  open,
  onOpenChange,
  account,
}: AccountCheckinsDialogProps) {
  const { toast } = useToast();
  const [history, setHistory] = useState<AdminAccountCheckinHistory | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryingToday, setRetryingToday] = useState(false);

  const loadCheckins = useCallback(async () => {
    if (!open || !account) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await getAdminAccountCheckinsAction(account.id, 2);
      if (res.success && res.data) {
        setHistory(res.data);
      } else {
        setErrorMessage(
          res.error?.message || "Không thể tải lịch sử điểm danh 2 tuần của tài khoản này."
        );
      }
    } catch {
      setErrorMessage("Lỗi kết nối khi tải lịch sử điểm danh.");
    } finally {
      setIsLoading(false);
    }
  }, [open, account]);

  useEffect(() => {
    if (!open || !account) {
      setHistory(null);
      setErrorMessage(null);
      return;
    }
    void loadCheckins();
  }, [open, account, loadCheckins]);

  const handleRetryToday = async (_todayDay: AdminAccountCheckinDay) => {
    if (!account || retryingToday) return;
    setRetryingToday(true);
    try {
      const retryRes = await retryAdminAccountTodayCheckinAction(account.id);
      if (!retryRes.success || !retryRes.data) {
        toast({
          variant: "destructive",
          title: "Không thể điểm danh hôm nay",
          description: retryRes.error?.message || "Máy chủ từ chối yêu cầu điểm danh.",
        });
        return;
      }

      const status = retryRes.data.status;
      const isOk = status === "SUCCESS" || status === "ALREADY_CHECKED";
      toast({
        variant: isOk ? "default" : "destructive",
        title:
          status === "ALREADY_CHECKED"
            ? "Tài khoản đã điểm danh trước đó"
            : status === "SUCCESS"
              ? "Điểm danh hôm nay thành công"
              : status === "INELIGIBLE"
                ? "Chưa đủ điều kiện điểm danh"
                : "Điểm danh hôm nay thất bại",
        description:
          retryRes.data.api_message ||
          `Tài khoản ${account.nickname} (${retryRes.data.game_day})`,
      });
      await loadCheckins();
    } catch {
      toast({
        variant: "destructive",
        title: "Lỗi thực thi",
        description: "Không thể kết nối máy chủ để điểm danh hôm nay",
      });
    } finally {
      setRetryingToday(false);
    }
  };

  const getStatusBadge = (day: AdminAccountCheckinDay) => {
    if (day.is_future) {
      return (
        <Badge variant="outline" className="text-xs text-muted-foreground border-dashed">
          Chưa tới
        </Badge>
      );
    }

    switch (day.status) {
      case "SUCCESS":
      case "ALREADY_CHECKED":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 gap-1 text-xs font-bold">
            <CheckCircle2 className="h-3.5 w-3.5" />
            ĐÃ ĐIỂM DANH
          </Badge>
        );
      case "FAILED":
        return (
          <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 gap-1 text-xs font-bold">
            <XCircle className="h-3.5 w-3.5" />
            THẤT BẠI
          </Badge>
        );
      case "UNCHECKED":
      default:
        return (
          <Badge className="bg-muted text-muted-foreground border border-border/60 gap-1 text-xs">
            <XCircle className="h-3.5 w-3.5 opacity-70" />
            BỎ LỠ
          </Badge>
        );
    }
  };

  const renderWeekTable = (days: AdminAccountCheckinDay[], isCurrentWeek: boolean) => {
    return (
      <div className="divide-y divide-border/40 rounded-xl border border-border/50 overflow-hidden bg-muted/10">
        {days.map((day) => {
          const isCheckSuccess =
            day.status === "SUCCESS" || day.status === "ALREADY_CHECKED";
          const canRetryToday =
            isCurrentWeek && day.is_today && !isCheckSuccess && !day.is_future;

          return (
            <div
              key={day.game_day}
              className={`p-3 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs ${
                day.is_today
                  ? "bg-amber-500/5 hover:bg-amber-500/10 border-l-2 border-l-amber-500"
                  : "hover:bg-muted/30"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <div className="w-20 shrink-0">
                  <span
                    className={`font-bold ${
                      day.is_today ? "text-amber-600 dark:text-amber-400" : "text-foreground"
                    }`}
                  >
                    {day.label}
                  </span>
                  {day.is_today && (
                    <span className="block text-xs text-amber-600 dark:text-amber-400 font-extrabold uppercase tracking-tight">
                      Hôm nay
                    </span>
                  )}
                </div>

                <div className="font-mono text-muted-foreground text-xs shrink-0">
                  {day.game_day}
                </div>

                <div className="shrink-0">{getStatusBadge(day)}</div>
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
                {day.checked_at ? (
                  <span className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 opacity-70" />
                    {formatLocalizedTimeWithTz(day.checked_at, "vi", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground italic">
                    {getDayFallbackNote(day)}
                  </span>
                )}

                {canRetryToday && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRetryToday(day)}
                    loading={retryingToday}
                    loadingText="Đang thử..."
                    disabled={retryingToday}
                    className="min-h-[44px] sm:min-h-[34px] px-3 text-xs font-bold text-amber-700 dark:text-amber-400 border-amber-500/35 hover:bg-amber-500/10 cursor-pointer"
                  >
                    Thử lại hôm nay
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-24px)] max-w-2xl max-h-[92dvh] flex flex-col gap-0 overflow-hidden p-0 rounded-2xl bg-card border border-border/80 shadow-2xl">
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
                  <CalendarCheck className="h-5 w-5 text-emerald-500 shrink-0" />
                  <span className="truncate">Lịch Sử Điểm Danh (2 Tuần)</span>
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

            {history?.stats && (
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-mono text-xs font-bold">
                  {history.stats.checked_days ?? 0}/{history.stats.total_days ?? 14} Ngày
                </Badge>
                {(history.stats.streak ?? 0) > 0 && (
                  <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 gap-1 text-xs font-bold">
                    <Flame className="h-3.5 w-3.5 fill-current" />
                    {history.stats.streak}d streak
                  </Badge>
                )}
              </div>
            )}
          </div>
        </DialogHeader>

        {/* Unified Mobile Scrollable Body / Desktop Split Scroll */}
        <div
          data-testid="checkins-scroll-body"
          className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-4 py-3 space-y-3 sm:px-6 sm:flex sm:flex-col sm:overflow-hidden"
        >
          {/* Audit Mode Information Banner */}
          <div className="sm:shrink-0 p-3 rounded-xl bg-muted/40 border-0 sm:border sm:border-border/50 flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span className="font-semibold text-foreground">
                Chế độ kiểm toán chuyên cần (Read-only):
              </span>{" "}
              Chu kỳ tính theo{" "}
              <span className="font-mono font-bold text-foreground">00:00 UTC</span> (giờ reset máy chủ game). Theo cơ chế game Top Heroes, máy chủ game không hỗ trợ điểm danh bù ngày cũ.
            </div>
          </div>

          {/* 2-Week Tables Content */}
          <TableContainer
            isOverlayLoading={isLoading && history !== null}
            overlayLabel="Đang tải lịch sử điểm danh..."
            className="border-0 sm:flex-1 sm:min-h-0 sm:flex sm:flex-col"
          >
            <div
              data-testid="checkins-list-scroll"
              className="py-1 sm:flex-1 sm:min-h-0 sm:overflow-y-auto sm:overscroll-y-contain sm:pr-1 space-y-4"
            >
              {isLoading && history === null ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-xs">Đang tải lịch sử điểm danh 2 tuần...</span>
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
                    onClick={() => void loadCheckins()}
                    className="min-h-[44px] sm:min-h-[36px] px-4 text-xs font-bold gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Thử lại</span>
                  </Button>
                </div>
              ) : history ? (
                <>
                  <div className="space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      <span className="flex items-center gap-1.5 text-foreground">
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                        Tuần Hiện Tại (Thứ 2 ➔ Chủ Nhật)
                      </span>
                      <span className="text-xs font-mono font-semibold">
                        {history.weeks.current_week[0]?.game_day} ➔{" "}
                        {history.weeks.current_week[6]?.game_day}
                      </span>
                    </div>
                    {renderWeekTable(history.weeks.current_week, true)}
                  </div>

                  <div className="space-y-2 pt-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 opacity-70" />
                        Tuần Trước (Đã Đóng Sổ)
                      </span>
                      <span className="text-xs font-mono font-semibold text-muted-foreground">
                        {history.weeks.previous_week[0]?.game_day} ➔{" "}
                        {history.weeks.previous_week[6]?.game_day}
                      </span>
                    </div>
                    {renderWeekTable(history.weeks.previous_week, false)}
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-muted-foreground space-y-2">
                  <CalendarCheck className="h-8 w-8 mx-auto opacity-30" />
                  <p className="text-xs sm:text-sm font-semibold">
                    Không tìm thấy dữ liệu điểm danh của tài khoản này
                  </p>
                </div>
              )}
            </div>
          </TableContainer>
        </div>
      </DialogContent>
    </Dialog>
  );
}
