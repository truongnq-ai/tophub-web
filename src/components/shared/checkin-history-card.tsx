"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Info,
  RefreshCw,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getUtcOffsetLabel } from "@/lib/timezone";
import type {
  AdminAccountCheckinDay,
  CheckinReasonCode,
  PlayerCheckinHistory,
} from "@/types/api";

interface CheckinHistoryCardProps {
  history: PlayerCheckinHistory;
  isTodayQueued?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

function formatShortDate(gameDay: string): string {
  const parts = gameDay.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}`;
  }
  return gameDay;
}

function getReasonKey(code?: CheckinReasonCode): string {
  switch (code) {
    case "BOT_SUCCESS":
      return "reasonBotSuccess";
    case "SELF_CHECKED":
      return "reasonSelfChecked";
    case "UPSTREAM_FAILED":
      return "reasonUpstreamFailed";
    case "ACCOUNT_INELIGIBLE":
      return "reasonAccountIneligible";
    case "QUEUED":
      return "reasonQueued";
    case "UPCOMING":
      return "reasonUpcoming";
    case "NOT_ENROLLED_YET":
      return "reasonNotEnrolledYet";
    case "SLOT_RELEASED":
      return "reasonSlotReleased";
    case "DORMANT":
      return "reasonDormant";
    case "AUTO_CHECKIN_OFF":
      return "reasonAutoCheckinOff";
    case "TOKEN_ERROR":
      return "reasonTokenError";
    case "MISSED_NO_LOG":
    default:
      return "reasonMissedNoLog";
  }
}

/**
 * Compact 2-week attendance history card shared by the home UID dashboard and /check lookup page.
 */
export function CheckinHistoryCard({
  history,
  isTodayQueued = false,
  onRefresh,
  isRefreshing = false,
}: CheckinHistoryCardProps) {
  const t = useTranslations("CheckinHistory");
  const format = useFormatter();

  const currentWeek = history.weeks.current_week;
  const previousWeek = history.weeks.previous_week;

  const isEarlyWeek = useMemo(
    () => currentWeek.some((d) => d.is_today && d.day_of_week <= 2),
    [currentWeek]
  );

  const defaultSelectedDay = useMemo(() => {
    const today = currentWeek.find((d) => d.is_today);
    return today?.game_day ?? currentWeek[currentWeek.length - 1]?.game_day ?? null;
  }, [currentWeek]);

  const [showPreviousWeek, setShowPreviousWeek] = useState<boolean>(isEarlyWeek);
  const [selectedGameDay, setSelectedGameDay] = useState<string | null>(defaultSelectedDay);

  const allDays = useMemo(
    () => [...previousWeek, ...currentWeek],
    [previousWeek, currentWeek]
  );

  const selectedDay = useMemo(
    () =>
      allDays.find((d) => d.game_day === selectedGameDay) ??
      currentWeek.find((d) => d.is_today) ??
      null,
    [allDays, selectedGameDay, currentWeek]
  );

  const previousCheckedCount = useMemo(
    () =>
      previousWeek.filter((d) => d.status === "SUCCESS" || d.status === "ALREADY_CHECKED")
        .length,
    [previousWeek]
  );

  const getStatusLabel = (day: AdminAccountCheckinDay): string => {
    if (day.is_today && day.status === "UNCHECKED" && isTodayQueued) {
      return t("statusQueuedToday");
    }
    if (day.is_future) return t("statusUpcoming");
    switch (day.status) {
      case "SUCCESS":
        return t("statusChecked");
      case "ALREADY_CHECKED":
        return t("statusSelfChecked");
      case "FAILED":
        return t("statusFailed");
      case "INELIGIBLE":
        return t("statusIneligible");
      case "PENDING":
        return t("statusPending");
      default:
        return t("statusMissed");
    }
  };

  const renderDayCell = (day: AdminAccountCheckinDay) => {
    const isSuccess = day.status === "SUCCESS" || day.status === "ALREADY_CHECKED";
    const isFailed = day.status === "FAILED";
    const isQueued =
      day.status === "PENDING" ||
      (day.is_today && day.status === "UNCHECKED" && isTodayQueued);
    const isIneligible = day.status === "INELIGIBLE";
    const isSelected = selectedDay?.game_day === day.game_day;
    const shortWeekday = t(`dayShort${day.day_of_week}` as Parameters<typeof t>[0]);

    return (
      <button
        key={day.game_day}
        type="button"
        onClick={() => setSelectedGameDay(day.game_day)}
        aria-label={`${day.label} ${day.game_day}`}
        aria-pressed={isSelected}
        className={cn(
          "min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-2 text-xs transition-all cursor-pointer",
          isSelected
            ? "ring-2 ring-amber-500/60 border-amber-500 bg-amber-500/10"
            : day.is_today
              ? "border-amber-500/50 bg-amber-500/5 hover:bg-amber-500/10"
              : day.is_future
                ? "border-dashed border-border/50 bg-muted/20 opacity-65 hover:opacity-90"
                : isSuccess
                  ? "border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/15"
                  : isFailed
                    ? "border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/15"
                    : "border-border/60 bg-muted/30 hover:bg-muted/50"
        )}
      >
        <span
          className={cn(
            "font-bold leading-none",
            day.is_today ? "text-amber-600 dark:text-amber-400" : "text-foreground"
          )}
        >
          {shortWeekday}
        </span>
        <span className="font-mono text-xs text-muted-foreground leading-none tabular-nums">
          {formatShortDate(day.game_day)}
        </span>
        <span className="mt-0.5 flex items-center justify-center">
          {isSuccess ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          ) : isQueued ? (
            <Clock className="h-4 w-4 text-amber-500" />
          ) : isFailed ? (
            <XCircle className="h-4 w-4 text-rose-500" />
          ) : isIneligible ? (
            <AlertCircle className="h-4 w-4 text-amber-500" />
          ) : day.is_future ? (
            <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
          ) : (
            <XCircle className="h-4 w-4 text-muted-foreground/70" />
          )}
        </span>
      </button>
    );
  };

  return (
    <Card
      data-testid="player-checkin-history-card"
      className="card-rpg rounded-2xl sm:rounded-3xl"
    >
      <CardHeader className="p-4 sm:p-6 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2 font-heading">
              <CalendarCheck className="h-5 w-5 text-emerald-500 shrink-0" />
              <span>{t("title")}</span>
            </CardTitle>
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-mono text-xs font-bold tabular-nums">
              {t("daysCount", {
                checked: history.stats.checked_days,
                total: history.stats.total_days,
              })}
            </Badge>
            {history.stats.streak > 0 && (
              <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 gap-1 text-xs font-bold">
                <Flame className="h-3.5 w-3.5 fill-current" />
                <span>{t("streakBadge", { days: history.stats.streak })}</span>
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{t("subtitleUtc")}</p>
        </div>

        {onRefresh && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="h-11 min-h-[44px] px-3 text-xs text-muted-foreground hover:text-foreground rounded-xl self-start sm:self-center shrink-0"
          >
            <RefreshCw className={`h-4 w-4 mr-1.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>{t("refreshBtn")}</span>
          </Button>
        )}
      </CardHeader>

      <CardContent className="p-4 sm:p-6 pt-0 space-y-4">
        {/* Current Week Strip */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-foreground">
            <span>{t("currentWeekTitle")}</span>
            <span className="font-mono text-xs text-muted-foreground">
              {currentWeek[0]?.game_day} ➔ {currentWeek[6]?.game_day}
            </span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
            {currentWeek.map((day) => renderDayCell(day))}
          </div>
        </div>

        {/* Previous Week Toggle & Strip */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setShowPreviousWeek((prev) => !prev)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-border/60 bg-muted/25 hover:bg-muted/45 flex items-center justify-between text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <span>
              {showPreviousWeek
                ? t("hidePreviousWeek")
                : t("showPreviousWeek", { checked: previousCheckedCount })}
            </span>
            {showPreviousWeek ? (
              <ChevronUp className="h-4 w-4 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0" />
            )}
          </button>

          {showPreviousWeek && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                <span>{t("previousWeekTitle")}</span>
                <span className="font-mono text-xs">
                  {previousWeek[0]?.game_day} ➔ {previousWeek[6]?.game_day}
                </span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {previousWeek.map((day) => renderDayCell(day))}
              </div>
            </div>
          )}
        </div>

        {/* Selected Day Inspection Panel */}
        {selectedDay && (
          <div className="rounded-xl border border-border/60 bg-muted/30 p-3 text-xs space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-foreground">
                <Info className="h-4 w-4 text-amber-500 shrink-0" />
                <span>{selectedDay.label}</span>
                <span className="font-mono text-muted-foreground">{selectedDay.game_day}</span>
                {selectedDay.is_today && (
                  <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-xs">
                    {t("todayTag")}
                  </Badge>
                )}
              </div>
              <span className="font-bold text-foreground">{getStatusLabel(selectedDay)}</span>
            </div>

            {selectedDay.checked_at ? (
              <div className="text-muted-foreground font-mono flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {t("checkedAtLabel")}:{" "}
                  {format.dateTime(new Date(selectedDay.checked_at), {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  ({getUtcOffsetLabel(-new Date(selectedDay.checked_at).getTimezoneOffset())})
                </span>
              </div>
            ) : (
              <p className="text-muted-foreground">
                {selectedDay.api_message?.trim()
                  ? selectedDay.api_message
                  : t(getReasonKey(selectedDay.reason_code) as Parameters<typeof t>[0])}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
