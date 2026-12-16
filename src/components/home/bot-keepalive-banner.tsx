"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { BatteryCharging, Crown, ShieldCheck, Zap, Sparkles } from "lucide-react";
import { GameBroadcastBellIcon } from "@/components/home/announcement-game-icons";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface BotKeepAliveBannerProps {
  variant: "guest" | "dashboard";
  activePlan?: string;
  activityStatus?: "ACTIVE" | "DORMANT";
  keepAliveExempt?: boolean;
  keepAliveExemptReason?: "PRO" | "VIP_TIER" | "ACTIVE_PAYER_30D" | null;
  keepAliveExpiresAt?: string | null;
  keepAliveDays?: number;
  enforced?: boolean;
  recharged?: boolean;
  wokenUp?: boolean;
  lazyRedeemQueued?: number;
  checkinQueued?: boolean;
  nowMsOverride?: number;
}

export function BotKeepAliveBanner({
  variant,
  activePlan = "FREE",
  activityStatus = "ACTIVE",
  keepAliveExempt = false,
  keepAliveExpiresAt = null,
  keepAliveDays = 7,
  enforced = false,
  recharged = false,
  wokenUp = false,
  lazyRedeemQueued = 0,
  checkinQueued = false,
  nowMsOverride,
}: BotKeepAliveBannerProps) {
  const t = useTranslations("Home.keepAlive");
  const [nowMs, setNowMs] = useState<number | null>(() => nowMsOverride ?? null);

  useEffect(() => {
    if (nowMsOverride !== undefined) {
      setNowMs(nowMsOverride);
      return;
    }
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [nowMsOverride]);

  if (variant === "guest") {
    return (
      <div
        data-testid="bot-keepalive-guest-banner"
        className="rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent p-4 sm:p-5 shadow-sm"
      >
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 border border-amber-500/35 text-amber-500 dark:text-amber-400">
            <GameBroadcastBellIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-heading font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                {t("guestBadge")}
              </span>
            </div>
            <h2 className="text-sm sm:text-base font-heading font-bold text-foreground leading-snug">
              {t("guestTitle")}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t("guestDesc")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isPro = activePlan === "PRO";
  const safeDays = Math.max(1, keepAliveDays || 7);
  const fullWindowMs = safeDays * 86_400_000;
  const expiresMs = keepAliveExpiresAt ? new Date(keepAliveExpiresAt).getTime() : NaN;
  const hasValidExpiry = Number.isFinite(expiresMs);

  let remainingMs = fullWindowMs;
  if (nowMs !== null && hasValidExpiry) {
    remainingMs = Math.max(0, expiresMs - nowMs);
  }

  const progressPct = isPro
    ? 100
    : nowMs !== null && hasValidExpiry
      ? Math.max(0, Math.min(100, Math.round((remainingMs / fullWindowMs) * 100)))
      : 100;

  const totalHours = Math.floor(remainingMs / 3_600_000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const minutes = Math.max(0, Math.floor((remainingMs % 3_600_000) / 60_000));

  const isDormant = !isPro && activityStatus === "DORMANT";
  const isExpiringSoon = !isPro && nowMs !== null && hasValidExpiry && remainingMs < 48 * 3_600_000;

  let countdownText = t("syncingLabel");
  if (nowMs !== null && hasValidExpiry) {
    if (remainingMs <= 0) {
      countdownText = t("dormantTitle");
    } else if (remainingMs >= 86_400_000) {
      countdownText = t("daysHoursLeft", { days, hours });
    } else {
      countdownText = t("hoursMinutesLeft", { hours, minutes });
    }
  }

  if (isPro) {
    return (
      <div
        data-testid="bot-keepalive-dashboard-banner"
        className="p-4 sm:p-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-500">
            <Crown className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-bold">
                {t("proExemptBadge")}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">{t("proExemptDesc")}</p>
          </div>
        </div>
      </div>
    );
  }

  if (keepAliveExempt) {
    return (
      <div
        data-testid="bot-keepalive-member-exempt-banner"
        className="p-4 sm:p-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-500">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-bold">
                {t("memberExemptBadge")}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">{t("memberExemptDesc")}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="bot-keepalive-dashboard-banner"
      className={cn(
        "p-4 sm:p-5 rounded-2xl border space-y-3 transition-colors",
        wokenUp
          ? "border-amber-500/50 bg-gradient-to-r from-amber-500/20 via-orange-500/10 to-amber-500/5"
          : isDormant || isExpiringSoon
            ? "border-amber-500/40 bg-amber-500/10"
            : "border-emerald-500/25 bg-emerald-500/5"
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          {wokenUp || isExpiringSoon || isDormant ? (
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-500 shrink-0">
              <GameBroadcastBellIcon className="h-4 w-4" />
            </span>
          ) : (
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-500 shrink-0">
              <BatteryCharging className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-heading font-bold text-foreground">
              {wokenUp ? t("wokenUpTitle") : isDormant ? t("dormantTitle") : t("dashboardTitle")}
            </p>
            <p className="text-xs text-muted-foreground font-mono">
              {countdownText}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {recharged && !wokenUp && (
            <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-bold gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              {t("rechargedBadge")}
            </Badge>
          )}
          <Badge
            variant="outline"
            className="text-xs font-medium border-border/70 text-muted-foreground"
          >
            {enforced ? t("enforcedBadge") : t("softLaunchBadge")}
          </Badge>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted/70">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            wokenUp || isExpiringSoon
              ? "bg-gradient-to-r from-amber-500 to-orange-400"
              : "bg-gradient-to-r from-emerald-500 to-teal-400"
          )}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {wokenUp ? (
        <p className="text-sm text-amber-700 dark:text-amber-300 flex items-center gap-1.5 font-medium">
          <Zap className="h-4 w-4 shrink-0" />
          <span>
            {checkinQueued
              ? t("wokenUpWithCheckin", { count: lazyRedeemQueued })
              : t("wokenUpDesc", { count: lazyRedeemQueued })}
          </span>
        </p>
      ) : (
        <p className="text-xs sm:text-sm text-muted-foreground">
          {isDormant
            ? t("dormantDesc")
            : isExpiringSoon
              ? t("expiringSoonHint")
              : t("autoRechargeNote")}
        </p>
      )}
    </div>
  );
}
