"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { CalendarDays, CheckCircle2, Loader2, AlertTriangle, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAdminWeeklyTimelineAction } from "@/actions/admin";
import type { AdminWeeklyTimelineItem } from "@/types/api";

interface WeeklyCheckinTimelineProps {
  selectedDay: string | null;
  onSelectDay: (day: string | null) => void;
  refreshSignal?: number;
}

type LegacyTimelineShape = AdminWeeklyTimelineItem & {
  day_name?: string;
  count?: number;
};

export function WeeklyCheckinTimeline({
  selectedDay,
  onSelectDay,
  refreshSignal,
}: WeeklyCheckinTimelineProps) {
  const [timelineNodes, setTimelineNodes] = useState<AdminWeeklyTimelineItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const prevRefreshSignalRef = useRef(refreshSignal);
  const requestIdRef = useRef(0);

  const loadTimeline = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await getAdminWeeklyTimelineAction();
      if (reqId !== requestIdRef.current) return;
      if (res.success && res.data) {
        setTimelineNodes(res.data);
      } else {
        setErrorMessage(
          res.error?.message || "Không thể tải thống kê điểm danh 7 ngày."
        );
      }
    } catch {
      if (reqId === requestIdRef.current) {
        setErrorMessage("Lỗi kết nối khi tải timeline điểm danh.");
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadTimeline();
  }, [loadTimeline]);

  useEffect(() => {
    if (refreshSignal !== undefined && refreshSignal !== prevRefreshSignalRef.current) {
      prevRefreshSignalRef.current = refreshSignal;
      void loadTimeline();
    }
  }, [refreshSignal, loadTimeline]);

  const formatDateLabel = (gameDay: string) => {
    const parts = gameDay.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}`;
    }
    return gameDay;
  };

  const handleNodeClick = (day: AdminWeeklyTimelineItem) => {
    if (selectedDay === day.game_day) {
      onSelectDay(null);
    } else {
      onSelectDay(day.game_day);
    }
  };

  return (
    <div className="rounded-2xl border border-border/60 bg-card/60 p-3.5 sm:p-4 backdrop-blur-sm space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-amber-500 shrink-0" />
          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-foreground font-heading flex flex-wrap items-center gap-1.5">
            <span>Tiến Độ Điểm Danh Tuần Hiện Tại</span>
            <span className="text-xs text-muted-foreground font-mono font-normal">
              (00:00 UTC)
            </span>
          </h3>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {selectedDay ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground text-xs">Đang lọc:</span>
              <Badge className="bg-primary/15 text-primary border border-primary/30 text-xs font-mono font-bold">
                {selectedDay}
              </Badge>
              <button
                type="button"
                onClick={() => onSelectDay(null)}
                className="min-h-[36px] sm:min-h-[28px] px-2 text-xs text-muted-foreground hover:text-foreground underline transition-colors cursor-pointer"
              >
                Xem tất cả
              </button>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground italic font-sans">
              Click mốc ngày để lọc nhanh danh sách
            </span>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-muted-foreground text-xs">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span>Đang tải thống kê timeline 7 ngày...</span>
        </div>
      ) : errorMessage ? (
        <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadTimeline()}
            className="min-h-[44px] sm:min-h-[34px] px-3 text-xs font-bold border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-500/15 gap-1.5 shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Thử lại</span>
          </Button>
        </div>
      ) : timelineNodes.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {timelineNodes.map((node) => {
            const legacyNode = node as LegacyTimelineShape;
            const dayLabel = legacyNode.label || legacyNode.day_name || "—";
            const successCount =
              typeof legacyNode.success_count === "number"
                ? legacyNode.success_count
                : (legacyNode.count ?? 0);
            const totalEligible =
              typeof legacyNode.total_eligible === "number" ? legacyNode.total_eligible : 0;
            const pct =
              totalEligible > 0
                ? Math.min(100, Math.max(0, Math.round((successCount / totalEligible) * 100)))
                : null;

            const isSelected = selectedDay === node.game_day;
            const isToday = Boolean(node.is_today);
            const isFuture = Boolean(node.is_future);

            return (
              <button
                key={node.game_day}
                type="button"
                onClick={() => handleNodeClick(node)}
                aria-label={`Mốc điểm danh ${dayLabel} (${node.game_day})`}
                className={`group relative flex flex-col items-center justify-between p-3 rounded-xl border text-center transition-all duration-150 cursor-pointer min-h-[104px] ${
                  isSelected
                    ? "bg-primary/15 border-primary shadow-sm shadow-primary/20 ring-1 ring-primary/40"
                    : isToday
                      ? "bg-amber-500/10 border-amber-500/50 hover:border-amber-500 hover:bg-amber-500/15"
                      : isFuture
                        ? "bg-muted/20 border-dashed border-border/60 opacity-70 hover:opacity-90"
                        : "bg-card/80 hover:bg-muted/40 border-border/70 hover:border-border"
                }`}
              >
                {isToday && (
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
                  </span>
                )}

                <div className="space-y-0.5 w-full">
                  <div className="flex items-center justify-center gap-1">
                    <span
                      className={`text-xs font-bold ${
                        isSelected
                          ? "text-primary font-black"
                          : isToday
                            ? "text-amber-600 dark:text-amber-400 font-black"
                            : "text-foreground"
                      }`}
                    >
                      {dayLabel}
                    </span>
                  </div>

                  <div className="text-xs font-mono text-muted-foreground tabular-nums">
                    {formatDateLabel(node.game_day)}
                  </div>
                </div>

                <div className="py-1.5">
                  {isFuture ? (
                    <span className="text-xs font-sans text-muted-foreground italic">
                      Chưa tới
                    </span>
                  ) : (
                    <div className="space-y-0.5">
                      <div
                        className={`font-mono text-base font-black flex items-center justify-center gap-1 tabular-nums ${
                          successCount > 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{successCount}</span>
                      </div>
                      <div className="text-xs text-muted-foreground font-sans">
                        lượt
                      </div>
                    </div>
                  )}
                </div>

                <div className="w-full pt-1.5 border-t border-border/40">
                  {isToday ? (
                    <span className="inline-block text-xs font-extrabold uppercase text-amber-600 dark:text-amber-400 tracking-tight">
                      Hôm nay
                    </span>
                  ) : isSelected ? (
                    <span className="inline-block text-xs font-bold text-primary">
                      Đang chọn
                    </span>
                  ) : (
                    <span className="inline-block text-xs text-muted-foreground font-mono tabular-nums">
                      {pct !== null ? `${pct}%` : "—"}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="py-4 text-center text-xs text-muted-foreground">
          Chưa có dữ liệu thống kê tuần này
        </div>
      )}
    </div>
  );
}
