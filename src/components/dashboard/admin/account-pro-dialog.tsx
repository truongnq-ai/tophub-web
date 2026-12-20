"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  CalendarPlus,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { formatLocalizedDateTime } from "@/lib/timezone";
import {
  getAdminAccountSubscriptionsAction,
  grantAdminAccountProAction,
  grantAdminProAction,
  revokeAdminAccountProAction,
} from "@/actions/admin";
import type {
  AdminAccountItem,
  AdminAccountSubscriptionsResponse,
  AdminGrantProBulkResponse,
} from "@/types/api";
import { AccountAvatar } from "./account-avatar";
import { getDaysRemaining } from "./account-display-helpers";
import { ServerTag } from "./server-tag";

const PRESET_DAYS = [7, 30, 90, 365] as const;

interface AccountProDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: AdminAccountItem | null;
  onSuccess?: () => void;
}

function parseBulkUids(raw: string): { validUids: string[]; invalidTokens: string[] } {
  const tokens = raw
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const validSet = new Set<string>();
  const invalidTokens: string[] = [];
  for (const token of tokens) {
    if (/^\d{10,20}$/.test(token)) {
      validSet.add(token);
    } else {
      invalidTokens.push(token);
    }
  }
  return { validUids: Array.from(validSet), invalidTokens };
}

export function renderSubscriptionSourceBadge(source: string) {
  if (source === "ADMIN_GRANT") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-purple-500/35 bg-purple-500/15 px-2.5 py-0.5 text-xs font-semibold text-purple-700 dark:text-purple-300">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>Admin cấp</span>
      </span>
    );
  }
  if (source === "PAYMENT") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
        <CreditCard className="h-3.5 w-3.5" />
        <span>PayOS</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
      <Clock className="h-3.5 w-3.5" />
      <span>Dùng thử</span>
    </span>
  );
}

export function AccountProDialog({
  open,
  onOpenChange,
  account,
  onSuccess,
}: AccountProDialogProps) {
  const { toast } = useToast();
  const isSingleMode = Boolean(account);

  const [detail, setDetail] = useState<AdminAccountSubscriptionsResponse | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [bulkText, setBulkText] = useState("");
  const [durationMode, setDurationMode] = useState<"PRESET" | "CUSTOM_DATE">("PRESET");
  const [selectedDays, setSelectedDays] = useState<number>(30);
  const [customDaysInput, setCustomDaysInput] = useState<string>("30");
  const [customEndAtLocal, setCustomEndAtLocal] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [activateBot, setActivateBot] = useState<boolean>(true);
  const [enableAutoRedeem, setEnableAutoRedeem] = useState<boolean>(false);
  const [enableAutoCheckin, setEnableAutoCheckin] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [bulkResult, setBulkResult] = useState<AdminGrantProBulkResponse | null>(null);

  const [revokeOpen, setRevokeOpen] = useState(false);
  const [revokeScope, setRevokeScope] = useState<"ADMIN_GRANT_ONLY" | "ALL">("ADMIN_GRANT_ONLY");
  const [revokeReason, setRevokeReason] = useState("");
  const [isRevoking, setIsRevoking] = useState(false);

  const loadAccountDetail = useCallback(async () => {
    if (!open || !account) return;
    if (typeof getAdminAccountSubscriptionsAction !== "function") return;
    setIsLoadingDetail(true);
    setDetailError(null);
    try {
      const res = await getAdminAccountSubscriptionsAction(account.id);
      if (res.success && res.data) {
        setDetail(res.data);
        setRevokeScope(res.data.has_active_admin_grant ? "ADMIN_GRANT_ONLY" : "ALL");
      } else {
        setDetailError(res.error?.message || "Không thể tải thông tin gói PRO của tài khoản.");
      }
    } catch {
      setDetailError("Lỗi kết nối khi tải thông tin gói PRO.");
    } finally {
      setIsLoadingDetail(false);
    }
  }, [open, account]);

  useEffect(() => {
    if (!open) {
      setDetail(null);
      setDetailError(null);
      setBulkText("");
      setBulkResult(null);
      setDurationMode("PRESET");
      setSelectedDays(30);
      setCustomDaysInput("30");
      setCustomEndAtLocal("");
      setNote("");
      setActivateBot(true);
      setEnableAutoRedeem(false);
      setEnableAutoCheckin(false);
      setRevokeOpen(false);
      setRevokeReason("");
      return;
    }
    if (account) {
      void loadAccountDetail();
    }
  }, [open, account, loadAccountDetail]);

  const parsedBulk = useMemo(() => parseBulkUids(bulkText), [bulkText]);

  const effectiveActivePlan = detail?.active_plan ?? (account?.active_plan === "PRO" ? "PRO" : "FREE");
  const effectiveEndsAt = detail?.active_ends_at ?? account?.ends_at ?? null;
  const effectiveTokenStatus = detail?.account.token_status ?? account?.token_status ?? "READY";

  const previewWindow = useMemo(() => {
    const now = Date.now();
    const activeEndMs = effectiveEndsAt ? new Date(effectiveEndsAt).getTime() : 0;
    const startMs = Math.max(now, Number.isFinite(activeEndMs) ? activeEndMs : 0);

    if (durationMode === "CUSTOM_DATE") {
      if (!customEndAtLocal) return { startMs, endMs: null as number | null };
      const parsed = new Date(customEndAtLocal).getTime();
      return { startMs, endMs: Number.isFinite(parsed) ? parsed : null };
    }

    const safeDays = Math.max(1, Math.min(3650, selectedDays || 30));
    return { startMs, endMs: startMs + safeDays * 86_400_000 };
  }, [effectiveEndsAt, durationMode, selectedDays, customEndAtLocal]);

  const handleSubmitGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const payloadBase: {
      days?: number;
      ends_at?: string;
      note?: string | null;
      activate_bot: boolean;
      enable_auto_redeem: boolean;
      enable_auto_checkin: boolean;
    } = {
      note: note.trim() || null,
      activate_bot: activateBot,
      enable_auto_redeem: enableAutoRedeem,
      enable_auto_checkin: enableAutoCheckin,
    };

    if (durationMode === "CUSTOM_DATE") {
      const parsed = customEndAtLocal ? new Date(customEndAtLocal) : null;
      if (!parsed || Number.isNaN(parsed.getTime()) || parsed.getTime() <= previewWindow.startMs) {
        toast({
          variant: "destructive",
          title: "Ngày hết hạn chưa hợp lệ",
          description: "Mốc hết hạn phải lớn hơn thời điểm bắt đầu hiệu lực.",
        });
        return;
      }
      payloadBase.ends_at = parsed.toISOString();
    } else {
      const days = Number.parseInt(customDaysInput, 10);
      if (!Number.isFinite(days) || days < 1 || days > 3650) {
        toast({
          variant: "destructive",
          title: "Số ngày chưa hợp lệ",
          description: "Vui lòng nhập số ngày từ 1 đến 3650.",
        });
        return;
      }
      payloadBase.days = days;
    }

    setIsSubmitting(true);
    try {
      if (isSingleMode && account) {
        const res = await grantAdminAccountProAction(account.id, payloadBase);
        if (!res.success || !res.data) {
          toast({
            variant: "destructive",
            title: "Cấp PRO thất bại",
            description: res.error?.message || "Không thể cấp gói PRO cho tài khoản này.",
          });
          return;
        }
        toast({
          title: "Đã cấp / gia hạn PRO thành công",
          description: `${account.nickname} (${account.uid}) hiệu lực tới ${formatLocalizedDateTime(res.data.endsAt, "vi")}`,
        });
        await loadAccountDetail();
        onSuccess?.();
        onOpenChange(false);
      } else {
        if (parsedBulk.validUids.length === 0) {
          toast({
            variant: "destructive",
            title: "Chưa có UID hợp lệ",
            description: "Vui lòng nhập ít nhất 1 UID gồm 10–20 chữ số.",
          });
          return;
        }
        if (parsedBulk.validUids.length > 50) {
          toast({
            variant: "destructive",
            title: "Vượt giới hạn 50 UID/lần",
            description: `Bạn đang nhập ${parsedBulk.validUids.length} UID. Vui lòng chia nhỏ dưới 50 UID mỗi lần.`,
          });
          return;
        }
        const res = await grantAdminProAction({
          uids: parsedBulk.validUids,
          ...payloadBase,
        });
        if (!res.success || !res.data) {
          toast({
            variant: "destructive",
            title: "Cấp PRO hàng loạt thất bại",
            description: res.error?.message || "Máy chủ từ chối yêu cầu cấp PRO.",
          });
          return;
        }
        setBulkResult(res.data);
        toast({
          title: `Hoàn tất cấp PRO hàng loạt`,
          description: `Thành công: ${res.data.succeeded.length} • Thất bại: ${res.data.failed.length}`,
        });
        if (res.data.succeeded.length > 0) {
          onSuccess?.();
        }
      }
    } catch {
      toast({
        variant: "destructive",
        title: "Lỗi kết nối",
        description: "Không thể kết nối máy chủ khi cấp PRO.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!account || isRevoking) return;
    setIsRevoking(true);
    try {
      const res = await revokeAdminAccountProAction(account.id, {
        scope: revokeScope,
        reason: revokeReason.trim() || null,
      });
      if (!res.success || !res.data) {
        toast({
          variant: "destructive",
          title: "Thu hồi PRO thất bại",
          description: res.error?.message || "Không thể thu hồi gói PRO.",
        });
        return;
      }
      toast({
        title: "Đã thu hồi gói PRO",
        description:
          res.data.remainingPlan === "PRO" && res.data.remainingEndsAt
            ? `Đã thu hồi phần Admin cấp. Tài khoản vẫn còn gói PayOS tới ${formatLocalizedDateTime(res.data.remainingEndsAt, "vi")}.`
            : `Tài khoản ${account.nickname} (${account.uid}) đã trở về gói FREE.`,
      });
      setRevokeOpen(false);
      await loadAccountDetail();
      onSuccess?.();
    } catch {
      toast({
        variant: "destructive",
        title: "Lỗi kết nối",
        description: "Không thể kết nối máy chủ khi thu hồi PRO.",
      });
    } finally {
      setIsRevoking(false);
    }
  };

  const daysRemaining = getDaysRemaining(effectiveEndsAt);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100vw-24px)] max-w-xl max-h-[90dvh] overflow-y-auto overscroll-y-contain bg-card border-border/80 text-card-foreground p-4 sm:p-6">
          <DialogHeader className="space-y-1.5 text-left">
            <DialogTitle className="pr-8 flex items-center gap-2 text-lg sm:text-xl font-heading font-bold text-foreground">
              <BadgeCheck className="h-5 w-5 text-purple-600 dark:text-purple-400 shrink-0" />
              <span>
                {isSingleMode ? "Quản Lý Gói PRO Tài Khoản" : "Cấp / Gia Hạn Gói PRO"}
              </span>
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground font-sans">
              {isSingleMode
                ? "Cấp mới, gia hạn nối tiếp (ADMIN_GRANT) hoặc thu hồi gói PRO cho tài khoản này."
                : "Nhập một hoặc nhiều UID (tối đa 50 UID/lần) để đưa tài khoản lên ưu tiên PRO."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitGrant} className="space-y-4 mt-2">
            {/* Single Account Tonal Summary (Zero nested borders) */}
            {isSingleMode && account && (
              <div className="rounded-xl bg-muted/45 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <AccountAvatar
                      nickname={account.nickname}
                      isPro={effectiveActivePlan === "PRO"}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-foreground truncate">
                        {account.nickname || "Vô danh"}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {account.uid}
                        </span>
                        <ServerTag serverId={account.server_id} />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {effectiveActivePlan === "PRO" ? (
                      <Badge className="bg-gradient-to-r from-amber-500 to-amber-600 text-zinc-950 font-black text-xs uppercase">
                        PRO
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs font-semibold">
                        FREE
                      </Badge>
                    )}
                  </div>
                </div>

                {effectiveEndsAt && (
                  <div className="text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50">
                    <span>
                      Hết hạn hiện tại:{" "}
                      <span className="font-mono font-semibold text-foreground tabular-nums">
                        {formatLocalizedDateTime(effectiveEndsAt, "vi")}
                      </span>
                    </span>
                    {daysRemaining !== null && daysRemaining > 0 && (
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Còn {daysRemaining} ngày
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Token Warning if non-READY */}
            {isSingleMode && effectiveTokenStatus !== "READY" && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Token bot hiện chưa sẵn sàng ({effectiveTokenStatus}). Tài khoản vẫn được nâng
                  lên PRO nhưng người chơi cần đăng nhập lại game để bot chạy tự động.
                </span>
              </div>
            )}

            {/* Bulk UID Input */}
            {!isSingleMode && (
              <div className="space-y-2">
                <Label htmlFor="bulk-pro-uids" className="text-sm font-semibold text-foreground">
                  Danh sách UID (10–20 chữ số, ngăn cách bởi xuống dòng hoặc dấu phẩy)
                </Label>
                <Textarea
                  id="bulk-pro-uids"
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={"2446869146316\n2446868432350"}
                  rows={4}
                  className="text-base font-mono bg-background border-border"
                />
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{parsedBulk.validUids.length} UID hợp lệ</span>
                  </span>
                  {parsedBulk.invalidTokens.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 font-semibold text-rose-700 dark:text-rose-300">
                      <XCircle className="h-3.5 w-3.5" />
                      <span>{parsedBulk.invalidTokens.length} không hợp lệ</span>
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Duration Presets & Custom Picker */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-sm font-semibold text-foreground">
                  Thời hạn cấp / cộng nối tiếp
                </Label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDurationMode("PRESET")}
                    className={`min-h-[44px] sm:min-h-[36px] rounded-lg px-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                      durationMode === "PRESET"
                        ? "bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/35"
                        : "bg-muted/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Theo số ngày
                  </button>
                  <button
                    type="button"
                    onClick={() => setDurationMode("CUSTOM_DATE")}
                    className={`min-h-[44px] sm:min-h-[36px] rounded-lg px-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                      durationMode === "CUSTOM_DATE"
                        ? "bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/35"
                        : "bg-muted/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Chọn mốc ngày
                  </button>
                </div>
              </div>

              {durationMode === "PRESET" ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PRESET_DAYS.map((d) => {
                      const active = selectedDays === d && customDaysInput === String(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            setSelectedDays(d);
                            setCustomDaysInput(String(d));
                          }}
                          className={`min-h-[44px] rounded-xl border px-3 text-sm font-semibold cursor-pointer transition-colors ${
                            active
                              ? "border-purple-500/50 bg-purple-500/15 text-purple-700 dark:text-purple-300"
                              : "border-border/70 bg-background hover:bg-muted/60 text-foreground"
                          }`}
                        >
                          {d} ngày
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor="pro-custom-days"
                      className="text-xs font-medium text-muted-foreground whitespace-nowrap"
                    >
                      Số ngày tùy chỉnh:
                    </Label>
                    <Input
                      id="pro-custom-days"
                      type="number"
                      min={1}
                      max={3650}
                      value={customDaysInput}
                      onChange={(e) => {
                        setCustomDaysInput(e.target.value);
                        const parsed = Number.parseInt(e.target.value, 10);
                        if (Number.isFinite(parsed) && parsed > 0) {
                          setSelectedDays(parsed);
                        }
                      }}
                      className="h-11 text-base font-mono w-32 bg-background border-border"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="pro-custom-end-date" className="text-xs text-muted-foreground">
                    Mốc hết hạn (giờ thiết bị hiện tại)
                  </Label>
                  <Input
                    id="pro-custom-end-date"
                    type="datetime-local"
                    value={customEndAtLocal}
                    onChange={(e) => setCustomEndAtLocal(e.target.value)}
                    className="h-11 text-base font-mono bg-background border-border"
                  />
                </div>
              )}

              {/* Preview Timeline (Tonal surface) */}
              <div className="rounded-xl bg-muted/40 p-3 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-muted-foreground">Bắt đầu hiệu lực:</span>
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {formatLocalizedDateTime(new Date(previewWindow.startMs), "vi")}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-muted-foreground">Dự kiến hết hạn:</span>
                  <span className="font-mono font-bold text-purple-700 dark:text-purple-300 tabular-nums">
                    {previewWindow.endMs
                      ? formatLocalizedDateTime(new Date(previewWindow.endMs), "vi")
                      : "--"}
                  </span>
                </div>
              </div>
            </div>

            {/* Note / Reason */}
            <div className="space-y-1.5">
              <Label htmlFor="pro-grant-note" className="text-sm font-semibold text-foreground">
                Lý do / Ghi chú cấp PRO
              </Label>
              <Input
                id="pro-grant-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={255}
                placeholder="VD: Tài khoản ưu tiên team / Đền bù lỗi..."
                className="h-11 text-base bg-background border-border"
              />
            </div>

            {/* Bot Activation Toggles */}
            <div className="rounded-xl bg-muted/40 p-3 space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer min-h-[44px] sm:min-h-[28px] py-1 sm:py-0">
                <Checkbox
                  checked={activateBot}
                  onCheckedChange={(v) => setActivateBot(v === true)}
                  className="mt-0.5"
                />
                <span className="text-xs sm:text-sm text-foreground leading-snug">
                  Tự động đánh thức (<span className="font-mono">ACTIVE</span>) &amp; giữ slot Bot
                  hoạt động
                </span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex items-center gap-2 cursor-pointer min-h-[44px] sm:min-h-[28px]">
                  <Checkbox
                    checked={enableAutoRedeem}
                    onCheckedChange={(v) => setEnableAutoRedeem(v === true)}
                  />
                  <span className="text-xs text-muted-foreground">Bật sẵn Săn code</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer min-h-[44px] sm:min-h-[28px]">
                  <Checkbox
                    checked={enableAutoCheckin}
                    onCheckedChange={(v) => setEnableAutoCheckin(v === true)}
                  />
                  <span className="text-xs text-muted-foreground">Bật sẵn Điểm danh</span>
                </label>
              </div>
            </div>

            {/* Bulk Grant Result Summary */}
            {!isSingleMode && bulkResult && (
              <div className="rounded-xl bg-muted/45 p-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-3 font-bold">
                  <span className="text-emerald-700 dark:text-emerald-300">
                    Thành công: {bulkResult.succeeded.length}
                  </span>
                  <span className="text-rose-700 dark:text-rose-300">
                    Thất bại: {bulkResult.failed.length}
                  </span>
                </div>
                {bulkResult.failed.length > 0 && (
                  <ul className="space-y-1 text-rose-700 dark:text-rose-300">
                    {bulkResult.failed.map((f) => (
                      <li key={f.uid} className="font-mono">
                        {f.uid}: <span className="font-sans">{f.message}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Submit & Revoke Actions */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-border/60">
              {isSingleMode && effectiveActivePlan === "PRO" ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRevokeOpen(true)}
                  disabled={isSubmitting || isRevoking}
                  className="min-h-[44px] border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 gap-1.5 cursor-pointer"
                >
                  <Ban className="h-4 w-4" />
                  <span>Thu hồi PRO</span>
                </Button>
              ) : (
                <div />
              )}

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="min-h-[44px] cursor-pointer"
                >
                  Đóng
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[44px] bg-purple-600 hover:bg-purple-500 text-white font-semibold gap-1.5 cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isSingleMode ? (
                    <CalendarPlus className="h-4 w-4" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>{isSingleMode ? "Xác nhận cấp PRO" : "Cấp PRO hàng loạt"}</span>
                </Button>
              </div>
            </div>
          </form>

          {/* Subscription History for Single Account */}
          {isSingleMode && (
            <div className="mt-2 pt-4 border-t border-border/60 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Lịch sử gói PRO của tài khoản
              </div>
              {isLoadingDetail ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang tải lịch sử gói...</span>
                </div>
              ) : detailError ? (
                <div className="text-xs text-rose-600 dark:text-rose-400">{detailError}</div>
              ) : detail && detail.items.length > 0 ? (
                <div className="divide-y divide-border/50 rounded-xl bg-muted/30">
                  {detail.items.map((sub) => (
                    <div
                      key={sub.id}
                      className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {renderSubscriptionSourceBadge(sub.source)}
                          <Badge
                            variant={sub.is_currently_active ? "default" : "outline"}
                            className="text-xs"
                          >
                            {sub.is_currently_active ? "Đang hiệu lực" : sub.status}
                          </Badge>
                        </div>
                        {sub.note && (
                          <div className="text-foreground font-sans">{sub.note}</div>
                        )}
                      </div>
                      <div className="font-mono text-muted-foreground tabular-nums text-left sm:text-right">
                        <div>{formatLocalizedDateTime(sub.starts_at, "vi")}</div>
                        <div>→ {formatLocalizedDateTime(sub.ends_at, "vi")}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground py-1">
                  Chưa ghi nhận lịch sử gói PRO nào.
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Secondary Destructive Confirmation Dialog for Revoke */}
      <AlertDialog open={revokeOpen} onOpenChange={setRevokeOpen}>
        <AlertDialogContent className="w-[calc(100vw-24px)] max-h-[90dvh] overflow-y-auto overscroll-y-contain bg-card border-border text-card-foreground p-4 sm:p-6">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-foreground font-heading">
              <Ban className="h-5 w-5 text-rose-600 dark:text-rose-400" />
              <span>Xác nhận thu hồi gói PRO</span>
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground space-y-2">
              <span className="block">
                Tài khoản{" "}
                <strong className="text-foreground">
                  {account?.nickname} ({account?.uid})
                </strong>{" "}
                sẽ bị thu hồi quyền lợi PRO trong phạm vi bạn chọn.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-3 my-1">
            {detail?.has_active_payment && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Cảnh báo: Tài khoản đang có gói trả phí PayOS còn hiệu lực. Hãy chọn kỹ phạm vi
                  thu hồi bên dưới.
                </span>
              </div>
            )}

            {detail?.has_active_admin_grant && detail?.has_active_payment ? (
              <div className="space-y-2 text-xs">
                <label className="flex items-start gap-2.5 rounded-xl bg-muted/45 p-3 min-h-[44px] cursor-pointer">
                  <input
                    type="radio"
                    name="revoke-scope"
                    checked={revokeScope === "ADMIN_GRANT_ONLY"}
                    onChange={() => setRevokeScope("ADMIN_GRANT_ONLY")}
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="block text-foreground">
                      Chỉ thu hồi phần Admin cấp (ADMIN_GRANT)
                    </strong>
                    <span className="text-muted-foreground">
                      Giữ nguyên thời hạn gói PayOS mà người chơi đã thanh toán.
                    </span>
                  </span>
                </label>
                <label className="flex items-start gap-2.5 rounded-xl bg-muted/45 p-3 min-h-[44px] cursor-pointer">
                  <input
                    type="radio"
                    name="revoke-scope"
                    checked={revokeScope === "ALL"}
                    onChange={() => setRevokeScope("ALL")}
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="block text-rose-700 dark:text-rose-300">
                      Thu hồi toàn bộ về FREE
                    </strong>
                    <span className="text-muted-foreground">
                      Hủy cả phần Admin cấp lẫn gói PayOS đang còn hạn.
                    </span>
                  </span>
                </label>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="pro-revoke-reason" className="text-xs font-semibold text-foreground">
                Lý do thu hồi (tùy chọn)
              </Label>
              <Input
                id="pro-revoke-reason"
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                maxLength={255}
                placeholder="VD: Hoàn tiền / Hết thời gian hỗ trợ..."
                className="h-11 text-base bg-background border-border"
              />
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-[44px] cursor-pointer">Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmRevoke();
              }}
              disabled={isRevoking}
              className="min-h-[44px] bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer gap-1.5"
            >
              {isRevoking && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Xác nhận thu hồi</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
