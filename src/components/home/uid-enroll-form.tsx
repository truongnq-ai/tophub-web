"use client";

import React, { useState } from "react";
import {
  Shield,
  Search,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Rocket,
  UserPlus,
  Trash2,
  Gift,
  Copy,
  Check,
  ChevronDown,
  PauseCircle,
  ShieldCheck,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  previewPlayerAction,
  enrollPlayerAction,
  releaseSlotAction,
} from "@/actions/players";
import { useUidSession, type SavedAccount } from "@/hooks/use-uid-session";
import { sanitizeReturnUrl, navigateToReturnUrl } from "@/lib/return-url";
import { formatServerCode } from "@/lib/utils";
import type { PlayerPreviewResponse, SlotQuotaSummary } from "@/types/api";
import { BotKeepAliveBanner } from "@/components/home/bot-keepalive-banner";

interface UidEnrollFormProps {
  initialActiveCodes?: Array<{ code: string; status: string }>;
  returnUrl?: string | null;
  onReturnUrlRedirect?: (url: string) => void;
}

export function UidEnrollForm({
  initialActiveCodes,
  returnUrl,
  onReturnUrlRedirect,
}: UidEnrollFormProps) {
  const t = useTranslations("Home");
  const tCommon = useTranslations("Common");
  const { savedAccounts, selectAccount, saveAccount, removeSavedAccount, markSlotReleased } = useUidSession();

  const [uidInput, setUidInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [previewData, setPreviewData] = useState<PlayerPreviewResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [serverQuota, setServerQuota] = useState<SlotQuotaSummary | null>(null);
  const [limitReachedError, setLimitReachedError] = useState(false);
  const [ipLimitError, setIpLimitError] = useState(false);
  const [releaseTarget, setReleaseTarget] = useState<SavedAccount | null>(null);
  const [releasing, setReleasing] = useState(false);
  const [releaseFeedback, setReleaseFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [resolvedReturnUrl, setResolvedReturnUrl] = useState<string | null>(() =>
    sanitizeReturnUrl(returnUrl)
  );

  const activeSavedUids = savedAccounts
    .filter((a) => a.slot_active !== false)
    .map((a) => a.uid);
  const localFreeSlotsUsed = savedAccounts.filter(
    (a) => a.slot_active !== false && a.active_plan !== "PRO"
  ).length;
  const slotsUsed = serverQuota?.slots_used ?? localFreeSlotsUsed;
  const maxSlots = serverQuota?.max_slots ?? 2;
  const swapCooldownDays = serverQuota?.swap_cooldown_days ?? 7;
  const isAtOrOverQuota = slotsUsed >= maxSlots;
  const isNewUidLimitBlocked = Boolean(serverQuota?.is_limit_reached) || limitReachedError;

  React.useEffect(() => {
    if (returnUrl !== undefined) {
      setResolvedReturnUrl(sanitizeReturnUrl(returnUrl));
      return;
    }
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      setResolvedReturnUrl(sanitizeReturnUrl(params.get("returnUrl")));
    }
  }, [returnUrl]);

  const triggerReturnRedirectIfNeeded = () => {
    if (!resolvedReturnUrl) return;
    if (onReturnUrlRedirect) {
      onReturnUrlRedirect(resolvedReturnUrl);
    } else {
      navigateToReturnUrl(resolvedReturnUrl);
    }
  };

  const handleSelectSavedAccount = async (account: SavedAccount) => {
    await selectAccount(account);
    triggerReturnRedirectIfNeeded();
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleCheck = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = uidInput.trim().replace(/\D/g, "");
    if (!clean || clean.length < 10) {
      setErrorMsg(t("form.validationError"));
      setPreviewData(null);
      return;
    }

    try {
      setChecking(true);
      setErrorMsg(null);
      setLimitReachedError(false);
      setIpLimitError(false);
      const res =
        activeSavedUids.length > 0
          ? await previewPlayerAction(clean, activeSavedUids)
          : await previewPlayerAction(clean);
      if (res.success && res.data) {
        setPreviewData(res.data);
        if (res.data.slot_quota) {
          setServerQuota(res.data.slot_quota);
        }
      } else {
        setPreviewData(null);
        setErrorMsg(
          res.error?.code === "PLAYER_NOT_FOUND" || res.error?.message?.includes("Không tìm thấy")
            ? t("form.notFoundError")
            : res.error?.message || t("form.notFoundError")
        );
      }
    } catch {
      setPreviewData(null);
      setErrorMsg(t("form.networkError"));
    } finally {
      setChecking(false);
    }
  };

  const handleProceed = async () => {
    if (!previewData) return;

    if (previewData.is_enrolled) {
      const account: SavedAccount = {
        uid: previewData.uid,
        nickname: previewData.nickname,
        server_id: previewData.server_id,
        added_at: Date.now(),
      };
      await saveAccount(account);
      triggerReturnRedirectIfNeeded();
    } else {
      try {
        setEnrolling(true);
        setErrorMsg(null);
        setLimitReachedError(false);
        setIpLimitError(false);
        const res =
          activeSavedUids.length > 0
            ? await enrollPlayerAction(previewData.uid, activeSavedUids)
            : await enrollPlayerAction(previewData.uid);
        if (res.success && res.data) {
          if (res.data.slot_quota) {
            setServerQuota(res.data.slot_quota);
          }
          const account: SavedAccount = {
            uid: res.data.uid,
            nickname: res.data.nickname,
            server_id: res.data.server_id,
            added_at: Date.now(),
            slot_active: res.data.slot_active ?? true,
          };
          await saveAccount(account);
          triggerReturnRedirectIfNeeded();
        } else if (res.error?.code === "FREE_UID_LIMIT_REACHED") {
          setLimitReachedError(true);
        } else if (res.error?.code === "IP_ENROLL_LIMIT_REACHED") {
          setIpLimitError(true);
        } else {
          setErrorMsg(res.error?.message || t("form.enrollFailed"));
        }
      } catch {
        setErrorMsg(t("form.enrollNetworkError"));
      } finally {
        setEnrolling(false);
      }
    }
  };

  const handleConfirmReleaseSlot = async () => {
    if (!releaseTarget || releasing) return;
    try {
      setReleasing(true);
      setReleaseFeedback(null);
      const res = await releaseSlotAction(
        releaseTarget.uid,
        savedAccounts.map((a) => a.uid)
      );
      if (res.success) {
        await markSlotReleased?.(releaseTarget.uid);
        setLimitReachedError(false);
        setServerQuota((prev) =>
          prev
            ? {
                ...prev,
                slots_used: Math.max(0, prev.slots_used - 1),
                is_limit_reached: prev.enforced && Math.max(0, prev.slots_used - 1) >= prev.max_slots,
                cooldown_active: true,
                cooldown_ends_at: res.data?.cooldown_ends_at ?? null,
              }
            : null
        );
        setReleaseFeedback({
          type: "success",
          text: t("antiClone.releaseSuccess", { nickname: releaseTarget.nickname }),
        });
        setReleaseTarget(null);
      } else {
        setReleaseFeedback({
          type: "error",
          text:
            res.error?.code === "SLOT_SWAP_COOLDOWN"
              ? t("antiClone.releaseCooldownError", { days: swapCooldownDays })
              : res.error?.message || t("form.enrollFailed"),
        });
        setReleaseTarget(null);
      }
    } catch {
      setReleaseFeedback({
        type: "error",
        text: t("form.enrollNetworkError"),
      });
      setReleaseTarget(null);
    } finally {
      setReleasing(false);
    }
  };

  const activeCodesList = initialActiveCodes ?? [];

  return (
    <div className="space-y-12 max-w-3xl mx-auto py-4 sm:py-6">
      {/* Hero Title */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-1.5 text-xs sm:text-sm font-heading font-extrabold text-amber-600 dark:text-amber-400 shadow-sm shadow-amber-500/10">
          <Shield className="h-4 w-4 fill-current text-amber-500" />
          <span>{t("hero.badge")}</span>
        </div>

        <h1 className="text-2xl sm:text-5xl font-heading font-black tracking-tight text-foreground leading-[1.2]">
          {t("hero.title")}
        </h1>

        <p className="text-muted-foreground text-base max-w-xl mx-auto leading-relaxed">
          {t("hero.description")}
        </p>
      </div>

      {/* Guest 7-Day Keep-Alive Notice above Game UID Console */}
      <BotKeepAliveBanner variant="guest" />

      {/* Main Console Input Form */}
      <div className="card-rpg p-4 sm:p-7 rounded-2xl sm:rounded-3xl space-y-5">
        <form onSubmit={handleCheck} className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground font-heading">
            {t("form.uidLabel")}
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-amber-500" />
              <Input
                type="text"
                placeholder={t("form.uidPlaceholder")}
                value={uidInput}
                disabled={checking}
                onChange={(e) => {
                  setUidInput(e.target.value.replace(/\D/g, ""));
                  setPreviewData(null);
                  setErrorMsg(null);
                  setLimitReachedError(false);
                  setIpLimitError(false);
                }}
                className="pl-10 h-12 rounded-xl bg-background/80 font-mono text-base tracking-wider placeholder:font-sans placeholder:tracking-normal placeholder:font-normal border-input focus-visible:ring-amber-500/30 focus-visible:border-amber-500"
                maxLength={20}
              />
            </div>
            <Button
              type="submit"
              loading={checking}
              loadingText={t("form.checking")}
              disabled={checking || uidInput.trim().length < 10}
              className="btn-tactile-gold h-12 px-7 rounded-xl font-bold shrink-0 min-h-[44px] flex items-center justify-center gap-2"
            >
              <Search className="h-4 w-4" />
              <span>{t("form.checkBtn")}</span>
            </Button>
          </div>
        </form>

        {/* Transparent Free 2-UID Slot Status Bar */}
        <div
          data-testid="free-slot-status-bar"
          className={`flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed border ${
            isAtOrOverQuota
              ? "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300"
              : "bg-muted/40 border-border/60 text-muted-foreground"
          }`}
        >
          <ShieldCheck className={`h-4 w-4 shrink-0 mt-0.5 ${isAtOrOverQuota ? "text-amber-500" : "text-emerald-500"}`} />
          <span>
            {isAtOrOverQuota
              ? t("antiClone.slotCounterFull", { used: slotsUsed, max: maxSlots })
              : t("antiClone.slotCounterNormal", { used: slotsUsed, max: maxSlots })}
          </span>
        </div>

        {/* Friendly Amber Limit Box (shown when 3rd brand-new UID is blocked) */}
        {((previewData && !previewData.is_enrolled && isNewUidLimitBlocked) || limitReachedError) && (
          <div
            data-testid="anti-clone-limit-banner"
            className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-900 dark:text-amber-200 space-y-1.5 text-sm animate-in fade-in-50"
          >
            <div className="flex items-center gap-2 font-heading font-bold text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{t("antiClone.limitReachedTitle")}</span>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-amber-800/90 dark:text-amber-200/90">
              {t("antiClone.limitReachedDesc", { days: swapCooldownDays })}
            </p>
          </div>
        )}

        {/* IP 7d soft cap warning */}
        {ipLimitError && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-800 dark:text-amber-300 flex items-center gap-2.5 text-sm animate-in fade-in-50">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{t("antiClone.ipLimitReachedDesc")}</span>
          </div>
        )}

        {/* Release slot feedback */}
        {releaseFeedback && (
          <div
            className={`p-3.5 rounded-xl flex items-center gap-2.5 text-sm animate-in fade-in-50 ${
              releaseFeedback.type === "success"
                ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                : "bg-amber-500/10 border border-amber-500/40 text-amber-800 dark:text-amber-300"
            }`}
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{releaseFeedback.text}</span>
          </div>
        )}

        {/* Error Feedback */}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-destructive/10 sm:border sm:border-destructive/30 text-destructive flex items-center gap-2.5 text-sm animate-in fade-in-50">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Preview Card (Tonal Sub-Surface on Mobile — No nested border on <640px) */}
        {previewData && (
          <div className="surface-tonal sm:border-amber-500/40 bg-amber-500/10 dark:bg-slate-900/70 space-y-4 animate-in fade-in-50 duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 text-slate-950 flex items-center justify-center font-bold text-xl font-heading shadow-md shadow-amber-500/20 border border-amber-300/30 shrink-0">
                  {previewData.nickname ? previewData.nickname.charAt(0).toUpperCase() : "U"}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading font-black text-lg text-foreground">
                      {previewData.nickname}
                    </span>
                    {previewData.is_enrolled ? (
                      <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-bold">
                        {t("form.enrolledBadge")}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10 text-xs font-bold">
                        {t("form.notEnrolledBadge")}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono mt-0.5">
                    <span>UID: {previewData.uid}</span>
                    <span>•</span>
                    <span>Server: {formatServerCode(previewData.server_id)}</span>
                  </div>
                </div>
              </div>

              {/* Action Button (hidden/disabled for new UID when 2-UID limit blocked) */}
              {previewData.is_enrolled || !isNewUidLimitBlocked ? (
                <Button
                  onClick={handleProceed}
                  loading={enrolling}
                  loadingText={t("form.enrolling")}
                  disabled={enrolling}
                  className={`h-11 px-6 rounded-xl font-bold min-h-[44px] shrink-0 text-white ${
                    previewData.is_enrolled
                      ? "btn-tactile-emerald"
                      : "btn-tactile-gold"
                  }`}
                >
                  {previewData.is_enrolled ? (
                    <>
                      <Rocket className="h-4 w-4 mr-2" />
                      <span>{t("form.manageBtn")}</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4 mr-2" />
                      <span>{t("form.enrollBtn")}</span>
                    </>
                  )}
                </Button>
              ) : null}
            </div>
          </div>
        )}
      </div>

      {/* Quick Switcher: Accounts saved on this device */}
      {savedAccounts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-bold uppercase tracking-wider px-1 font-heading">
            <span>{t("savedAccounts.title")} ({savedAccounts.length})</span>
            <span className="text-xs font-normal normal-case text-muted-foreground/80">{t("savedAccounts.subtext")}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {savedAccounts.map((account) => {
              const isPaused = account.slot_active === false;
              const isPro = account.active_plan === "PRO";
              return (
                <Card
                  key={account.uid}
                  className="border border-border/80 bg-card/70 hover:bg-card hover:border-amber-500/40 transition-all rounded-2xl p-3.5 flex flex-col gap-3 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div
                      onClick={() => handleSelectSavedAccount(account)}
                      className="flex items-center gap-3 cursor-pointer overflow-hidden flex-1 min-h-[44px]"
                    >
                      <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-500 flex items-center justify-center font-bold text-sm shrink-0">
                        {account.nickname ? account.nickname.charAt(0).toUpperCase() : "U"}
                      </div>
                      <div className="overflow-hidden">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-foreground truncate">{account.nickname}</p>
                          {isPaused && (
                            <Badge variant="outline" className="text-xs font-medium text-muted-foreground shrink-0">
                              {t("antiClone.releasedBadge")}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground font-mono truncate">
                          {formatServerCode(account.server_id)} • UID: {account.uid}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleSelectSavedAccount(account);
                        }}
                        className="h-11 min-h-[44px] px-3.5 rounded-xl text-xs font-bold bg-amber-500/20 hover:bg-amber-500 text-amber-600 dark:text-amber-400 hover:text-slate-950 transition-colors"
                      >
                        {t("savedAccounts.manageBtn")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          void removeSavedAccount(account.uid);
                        }}
                        title={t("savedAccounts.removeTitle")}
                        className="h-11 w-11 min-h-[44px] min-w-[44px] text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {!isPaused && !isPro && (
                    <div className="flex items-center justify-end border-t border-border/50 pt-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReleaseTarget(account);
                        }}
                        className="h-11 min-h-[44px] px-3 rounded-xl text-xs font-medium text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-500/10"
                      >
                        <PauseCircle className="h-4 w-4 mr-1.5" />
                        <span>{t("antiClone.releaseBtn")}</span>
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Release Slot 7-Day Cooldown Confirmation Modal */}
      <AlertDialog
        open={Boolean(releaseTarget)}
        onOpenChange={(open) => {
          if (!open && !releasing) setReleaseTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("antiClone.releaseConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {releaseTarget
                ? t("antiClone.releaseConfirmDesc", {
                    nickname: releaseTarget.nickname,
                    days: swapCooldownDays,
                  })
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-[44px]" disabled={releasing}>
              {tCommon("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmReleaseSlot();
              }}
              disabled={releasing}
              className="min-h-[44px] bg-amber-600 hover:bg-amber-700 text-white"
            >
              {releasing ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : null}
              <span>{t("antiClone.releaseConfirmBtn")}</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Active Giftcodes Badges */}
      <section className="pt-4 border-t border-border/70 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 font-heading">
            <Gift className="h-4 w-4 text-amber-500" />
            {t("activeCodes.title")} · {activeCodesList.length}
          </h2>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-sans font-semibold flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            {t("activeCodes.scanning")}
          </span>
        </div>

        {activeCodesList.length > 0 ? (
          <div className="flex flex-wrap gap-2.5">
            {activeCodesList.map((item) => (
              <button
                key={item.code}
                onClick={() => handleCopyCode(item.code)}
                className="group inline-flex items-center gap-2 rounded-xl border border-border/80 dark:border-amber-500/20 bg-muted/40 hover:bg-amber-500/10 hover:border-amber-500/50 px-3.5 py-2 min-h-[44px] font-mono text-sm text-foreground transition-all duration-150"
              >
                <span className="font-bold tracking-wide">{item.code}</span>
                {copiedCode === item.code ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Copy className="h-4 w-4 text-muted-foreground group-hover:text-amber-500 transition-colors" />
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border/80 p-4 text-center text-sm text-muted-foreground bg-muted/20">
            {t("activeCodes.empty")}
          </div>
        )}
      </section>

      {/* Community Activity Counters */}
      <section className="pt-6 border-t border-border/70">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4 font-heading">
          {t("stats.title")}
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="card-rpg p-4 sm:p-5 rounded-2xl space-y-1">
            <p className="text-xs text-muted-foreground">{t("stats.codesClaimed")}</p>
            <p className="font-heading text-3xl sm:text-4xl font-black text-amber-500 dark:text-amber-400 tracking-tight">11,480+</p>
            <p className="text-xs text-muted-foreground">{t("stats.codesClaimedSub")}</p>
          </div>
          <div className="card-rpg p-4 sm:p-5 rounded-2xl space-y-1">
            <p className="text-xs text-muted-foreground">{t("stats.activeAccounts")}</p>
            <p className="font-heading text-3xl sm:text-4xl font-black text-amber-500 dark:text-amber-400 tracking-tight">850+</p>
            <p className="text-xs text-muted-foreground">{t("stats.activeAccountsSub")}</p>
          </div>
        </div>
      </section>

      {/* FAQ Accordion Section */}
      <section className="pt-6 border-t border-border/70 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 font-heading">
          {t("faq.title")}
        </h2>
        <div className="space-y-2.5">
          <details className="group rounded-2xl border border-border/80 dark:border-amber-500/15 bg-card/50 hover:border-amber-500/30 p-4 transition-all [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer items-center justify-between min-h-[44px] text-base font-bold text-foreground">
              <span>{t("faq.q1")}</span>
              <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180 shrink-0 ml-2" />
            </summary>
            <p className="mt-3 text-base text-muted-foreground leading-relaxed">
              {t("faq.a1")}
            </p>
          </details>

          <details className="group rounded-2xl border border-border/80 dark:border-amber-500/15 bg-card/50 hover:border-amber-500/30 p-4 transition-all [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer items-center justify-between min-h-[44px] text-base font-bold text-foreground">
              <span>{t("faq.q2")}</span>
              <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180 shrink-0 ml-2" />
            </summary>
            <p className="mt-3 text-base text-muted-foreground leading-relaxed">
              {t("faq.a2")}
            </p>
          </details>

          <details className="group rounded-2xl border border-border/80 dark:border-amber-500/15 bg-card/50 hover:border-amber-500/30 p-4 transition-all [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer items-center justify-between min-h-[44px] text-base font-bold text-foreground">
              <span>{t("faq.q3")}</span>
              <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180 shrink-0 ml-2" />
            </summary>
            <p className="mt-3 text-base text-muted-foreground leading-relaxed">
              {t("faq.a3")}
            </p>
          </details>
        </div>
      </section>
    </div>
  );
}
