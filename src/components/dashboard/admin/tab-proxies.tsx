"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Network,
  Plus,
  Trash2,
  Activity,
  RotateCcw,
  CalendarClock,
  Gauge,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableContainer, TableSkeletonRows } from "@/components/ui/table-loader";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  getAdminProxiesAction,
  createAdminProxiesAction,
  updateAdminProxyAction,
  deleteAdminProxyAction,
  testAdminProxyAction,
  updateAdminProxySettingsAction,
  replayAdminFailedRecordsAction,
} from "@/actions/admin";
import type {
  AdminProxyItem,
  AdminProxiesListResponse,
  AdminProxyCreateResult,
  AdminRecoveryReplayResult,
} from "@/types/api";
import {
  buildPresetExpiryInput,
  formatProxyExpiryDateTime,
  getProxyExpiryCountdown,
  parseProxyExpiryInput,
} from "./proxy-expiry-utils";

const STATUS_STYLE: Record<string, string> = {
  HEALTHY:
    "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35",
  COOLDOWN:
    "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35",
  EXPIRED:
    "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35",
  BLOCKED:
    "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35",
  ERROR:
    "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35",
  DISABLED: "bg-muted text-muted-foreground border-border",
  UNKNOWN: "bg-muted text-muted-foreground border-border",
};

const EXPIRY_COUNTDOWN_STYLE: Record<string, string> = {
  SAFE: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35",
  WARNING:
    "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35",
  DANGER:
    "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40 animate-pulse",
};

const TABLE_HEADERS = [
  "Proxy",
  "Trạng thái",
  "Ngày hết hạn",
  "Độ trễ",
  "OK / Lỗi",
  "Bật",
  "",
] as const;

interface TabProxiesProps {
  onSummaryChange?: (s: { healthy: number; total: number }) => void;
  activeKeepAliveCount?: number;
  refreshSignal?: number;
}

export function TabProxies({
  onSummaryChange,
  activeKeepAliveCount,
  refreshSignal,
}: TabProxiesProps = {}) {
  const isMobile = useIsMobile();
  const [data, setData] = useState<AdminProxiesListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Add dialog state
  const [addOpen, setAddOpen] = useState(false);
  const [raw, setRaw] = useState("");
  const [label, setLabel] = useState("");
  const [expiryInput, setExpiryInput] = useState("");
  const [expiryError, setExpiryError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [createResult, setCreateResult] =
    useState<AdminProxyCreateResult | null>(null);

  // Edit expiry dialog state
  const [editingExpiryProxy, setEditingExpiryProxy] =
    useState<AdminProxyItem | null>(null);
  const [editExpiryInput, setEditExpiryInput] = useState("");
  const [editExpiryApplyAll, setEditExpiryApplyAll] = useState(false);
  const [editExpiryError, setEditExpiryError] = useState<string | null>(null);
  const [savingExpiry, setSavingExpiry] = useState(false);

  const [deleting, setDeleting] = useState<AdminProxyItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [intervalInput, setIntervalInput] = useState("8000");
  const [replayPreview, setReplayPreview] =
    useState<AdminRecoveryReplayResult | null>(null);
  const [replayDone, setReplayDone] =
    useState<AdminRecoveryReplayResult | null>(null);
  const [isReplaying, setIsReplaying] = useState(false);
  const isRefreshingCooldownRef = useRef(false);
  const triggeredCooldownKeysRef = useRef<Set<string>>(new Set());
  const prevRefreshSignalRef = useRef(refreshSignal);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminProxiesAction();
      if (res?.success && res.data) {
        setData(res.data);
        setIntervalInput(String(res.data.settings.min_interval_ms));
        onSummaryChange?.({
          healthy: res.data.pool.healthy,
          total: res.data.pool.total,
        });
      } else {
        setError(res?.error?.message || "Không thể tải danh sách proxy.");
      }
    } catch {
      setError("Không thể tải danh sách proxy.");
    } finally {
      setLoading(false);
    }
  }, [onSummaryChange]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (
      refreshSignal !== undefined &&
      refreshSignal !== prevRefreshSignalRef.current
    ) {
      prevRefreshSignalRef.current = refreshSignal;
      void load();
    }
  }, [refreshSignal, load]);

  useEffect(() => {
    const items = data?.items ?? [];
    const activeCooldownKeys = new Set(
      items
        .filter((p) => p.runtime_status === "COOLDOWN" && p.cooldown_until)
        .map((p) => `${p.id}:${p.cooldown_until}`)
    );
    for (const key of triggeredCooldownKeysRef.current) {
      if (!activeCooldownKeys.has(key)) {
        triggeredCooldownKeysRef.current.delete(key);
      }
    }

    if (isRefreshingCooldownRef.current) return;

    const expiredCooldownProxy = items.find((p) => {
      if (p.runtime_status !== "COOLDOWN" || !p.cooldown_until) return false;
      const expiryMs = new Date(p.cooldown_until).getTime();
      if (Number.isNaN(expiryMs) || nowMs < expiryMs) return false;
      return !triggeredCooldownKeysRef.current.has(
        `${p.id}:${p.cooldown_until}`
      );
    });

    if (!expiredCooldownProxy || !expiredCooldownProxy.cooldown_until) return;

    triggeredCooldownKeysRef.current.add(
      `${expiredCooldownProxy.id}:${expiredCooldownProxy.cooldown_until}`
    );
    isRefreshingCooldownRef.current = true;
    void load().finally(() => {
      isRefreshingCooldownRef.current = false;
    });
  }, [nowMs, data, load]);

  const toggle = async (p: AdminProxyItem) => {
    const r = await updateAdminProxyAction(p.id, { enabled: !p.enabled });
    if (r?.success) await load();
  };

  const runTest = async (p: AdminProxyItem) => {
    setTestingId(p.id);
    try {
      await testAdminProxyAction(p.id);
      await load();
    } finally {
      setTestingId(null);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpiryError(null);
    let expiresAtIso: string | undefined;
    if (expiryInput.trim()) {
      const parsed = parseProxyExpiryInput(expiryInput);
      if (!parsed) {
        setExpiryError(
          "Định dạng ngày hết hạn không hợp lệ (VD: 2026-11-06 09:57 hoặc 09:57:00 6/11/2026)."
        );
        return;
      }
      expiresAtIso = parsed.iso;
    }

    setSaving(true);
    try {
      const r = await createAdminProxiesAction({
        raw,
        label: label.trim() || undefined,
        expires_at: expiresAtIso,
      });
      if (r?.success && r.data) {
        setCreateResult(r.data);
        if (r.data.skipped.length === 0) {
          setAddOpen(false);
          setRaw("");
          setExpiryInput("");
        }
        await load();
      } else {
        setError(r?.error?.message || "Không thể thêm proxy.");
      }
    } finally {
      setSaving(false);
    }
  };

  const openEditExpiry = (p: AdminProxyItem) => {
    setEditingExpiryProxy(p);
    setEditExpiryInput(formatProxyExpiryDateTime(p.expires_at) ?? "");
    setEditExpiryApplyAll(false);
    setEditExpiryError(null);
  };

  const saveEditExpiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpiryProxy) return;
    setEditExpiryError(null);

    let nextExpiresAt: string | null = null;
    if (editExpiryInput.trim()) {
      const parsed = parseProxyExpiryInput(editExpiryInput);
      if (!parsed) {
        setEditExpiryError(
          "Định dạng ngày hết hạn không hợp lệ (VD: 2026-11-06 09:57 hoặc 09:57:00 6/11/2026)."
        );
        return;
      }
      nextExpiresAt = parsed.iso;
    }

    setSavingExpiry(true);
    try {
      const targets =
        editExpiryApplyAll && data?.items.length
          ? data.items
          : [editingExpiryProxy];
      await Promise.all(
        targets.map((item) =>
          updateAdminProxyAction(item.id, { expires_at: nextExpiresAt })
        )
      );
      setEditingExpiryProxy(null);
      await load();
    } finally {
      setSavingExpiry(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      const r = await deleteAdminProxyAction(deleting.id);
      if (r?.success) {
        setDeleting(null);
        await load();
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const saveSettings = async (patch: {
    allow_direct_fallback?: boolean;
    min_interval_ms?: number;
  }) => {
    const r = await updateAdminProxySettingsAction(patch);
    if (r?.success) await load();
  };

  const previewReplay = async () => {
    const r = await replayAdminFailedRecordsAction({ dry_run: true });
    if (r?.success && r.data) setReplayPreview(r.data);
  };

  const runReplay = async () => {
    setIsReplaying(true);
    try {
      const r = await replayAdminFailedRecordsAction({ dry_run: false });
      if (r?.success && r.data) {
        setReplayDone(r.data);
        setReplayPreview(null);
      }
    } finally {
      setIsReplaying(false);
    }
  };

  const pool = data?.pool;
  const healthyCount = pool?.healthy ?? 0;
  const hasActiveCount = typeof activeKeepAliveCount === "number";
  const loadPerProxy =
    hasActiveCount && healthyCount > 0
      ? Math.round(activeKeepAliveCount / healthyCount)
      : null;

  const loadMeta =
    !pool
      ? {
          label: "Đang đo",
          badgeClass: "bg-muted text-muted-foreground border-border",
        }
      : healthyCount === 0
        ? {
            label: "Quá tải (0 proxy khỏe)",
            badgeClass:
              "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35",
          }
        : !hasActiveCount || loadPerProxy === null
          ? {
              label: "Chờ dữ liệu Active 7d",
              badgeClass: "bg-muted text-muted-foreground border-border",
            }
          : loadPerProxy <= 75
            ? {
                label: "An toàn",
                badgeClass:
                  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35",
              }
            : loadPerProxy <= 80
              ? {
                  label: "Cận ngưỡng",
                  badgeClass:
                    "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35",
                }
              : {
                  label: "Quá tải",
                  badgeClass:
                    "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35",
                };

  return (
    <div className="space-y-6">
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border/60">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl font-heading text-foreground">
              <Network className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
              Proxy Pool gọi API game
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-muted-foreground">
              {pool
                ? `${pool.healthy}/${pool.total} khả dụng • ${pool.cooling} đang tạm nghỉ • ${pool.disabled} đã tắt${
                    pool.expired ? ` • ${pool.expired} đã hết hạn` : ""
                  }`
                : "Đang tải..."}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              onClick={() => {
                setCreateResult(null);
                setExpiryError(null);
                setAddOpen(true);
              }}
              className="min-h-[44px] sm:min-h-[40px] bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold text-xs cursor-pointer"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Thêm proxy
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          {/* Active 7d Load Estimation Card */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-muted/45 dark:bg-muted/25 p-3.5">
            <div className="flex items-start gap-3 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Gauge className="h-5 w-5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold font-heading text-foreground">
                    Ước lượng tải Active 7d
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${loadMeta.badgeClass}`}
                  >
                    {loadMeta.label}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {hasActiveCount && pool ? (
                    <>
                      <strong className="font-mono text-foreground">
                        {activeKeepAliveCount}
                      </strong>{" "}
                      acc Active 7d /{" "}
                      <strong className="font-mono text-foreground">
                        {healthyCount}
                      </strong>{" "}
                      proxy khỏe ≈{" "}
                      <strong className="font-mono text-foreground">
                        {loadPerProxy !== null
                          ? `${loadPerProxy} lượt/proxy/ngày`
                          : "—"}
                      </strong>{" "}
                      (ngưỡng an toàn 75–80 lượt/proxy/ngày)
                    </>
                  ) : (
                    "Đang chờ dữ liệu Active 7d • Ngưỡng an toàn khuyến nghị: 75–80 lượt/proxy/ngày."
                  )}
                </div>
              </div>
            </div>
          </div>

          {pool && pool.healthy === 0 && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
              Không có proxy khả dụng — mọi lượt đổi mã/điểm danh đang được hoãn
              {data?.settings.allow_direct_fallback
                ? " (đang dùng IP gốc VPS)"
                : ""}
              .
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-end gap-4 rounded-xl border border-border bg-muted/25 p-3.5">
            <div className="flex items-center gap-2.5 min-h-[44px]">
              <Switch
                id="allow-direct"
                aria-label="Cho phép IP gốc VPS khi hết proxy"
                checked={Boolean(data?.settings.allow_direct_fallback)}
                className={
                  data?.settings.allow_direct_fallback ? "!bg-emerald-500" : ""
                }
                onCheckedChange={(v) =>
                  void saveSettings({ allow_direct_fallback: v })
                }
              />
              <Label htmlFor="allow-direct" className="text-xs text-foreground">
                Cho phép IP gốc VPS khi hết proxy
              </Label>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="min-interval" className="text-xs text-foreground">
                Giãn cách mỗi proxy (ms, 2000–60000)
              </Label>
              <div className="flex gap-2">
                <Input
                  id="min-interval"
                  type="number"
                  min={2000}
                  max={60000}
                  value={intervalInput}
                  onChange={(e) => setIntervalInput(e.target.value)}
                  className="min-h-[44px] sm:min-h-[40px] w-32 bg-background border-border text-base sm:text-xs font-mono"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-[44px] sm:min-h-[40px] text-xs cursor-pointer"
                  onClick={() =>
                    void saveSettings({
                      min_interval_ms: Number(intervalInput),
                    })
                  }
                >
                  Lưu
                </Button>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="sm:ml-auto min-h-[44px] sm:min-h-[40px] border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-semibold cursor-pointer"
              onClick={() => void previewReplay()}
            >
              <RotateCcw className="h-4 w-4 mr-1.5" />
              Kích hoạt lại lượt lỗi
            </Button>
          </div>

          {replayDone && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
              Đã xếp {replayDone.redemptions.enqueued} lượt đổi mã vào hàng đợi
              {replayDone.checkins.triggered
                ? ` và kích hoạt điểm danh lại ${replayDone.checkins.failed} tài khoản (${replayDone.checkins.game_day})`
                : ""}
              .
            </div>
          )}

          {isMobile ? (
            <div className="divide-y divide-border/60">
              {loading && (!data || data.items.length === 0) ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  Đang tải danh sách proxy...
                </div>
              ) : (data?.items.length ?? 0) === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  Chưa có proxy nào.
                </div>
              ) : (
                data!.items.map((p) => {
                  const name = `${p.host}:${p.port}`;
                  const expiry = getProxyExpiryCountdown(p.expires_at, nowMs);
                  const effectiveStatus =
                    p.enabled && expiry.level === "EXPIRED"
                      ? "EXPIRED"
                      : p.runtime_status;
                  const tooltipInfo = `Tài khoản: ${
                    p.username ? `${p.username}:••••` : "—"
                  } • IP thoát: ${p.last_exit_ip ?? "—"}`;

                  return (
                    <div key={p.id} className="py-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0" title={tooltipInfo}>
                          <div className="font-mono text-sm font-bold text-foreground break-all">
                            {name}
                          </div>
                          {p.label ? (
                            <div className="text-xs text-muted-foreground">
                              {p.label}
                            </div>
                          ) : null}
                        </div>
                        <span
                          className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            STATUS_STYLE[effectiveStatus] ??
                            STATUS_STYLE.UNKNOWN
                          }`}
                        >
                          {effectiveStatus}
                        </span>
                      </div>

                      {p.cooldown_until && (
                        <div className="text-xs text-amber-700 dark:text-amber-300">
                          Tạm nghỉ tới{" "}
                          {new Date(p.cooldown_until).toLocaleTimeString(
                            "vi-VN"
                          )}
                        </div>
                      )}
                      {p.last_error && (
                        <div className="text-xs text-rose-700 dark:text-rose-300 break-words">
                          {p.last_error}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/45 px-3 py-2 text-xs">
                        <button
                          type="button"
                          title="Cập nhật ngày hết hạn"
                          onClick={() => openEditExpiry(p)}
                          className="min-h-[44px] flex flex-col justify-center text-left"
                        >
                          {expiry.formattedDate ? (
                            <>
                              <span
                                data-testid={`proxy-expiry-date-${p.id}`}
                                className={`font-mono text-xs tabular-nums ${
                                  expiry.level === "EXPIRED"
                                    ? "font-semibold text-rose-600 dark:text-rose-400"
                                    : "text-foreground"
                                }`}
                              >
                                {expiry.formattedDate}
                              </span>
                              {expiry.countdownText && (
                                <span
                                  data-testid={`proxy-countdown-${p.id}`}
                                  className={`mt-1 inline-flex w-fit items-center rounded-md border px-1.5 py-0.5 text-xs font-medium tabular-nums ${
                                    EXPIRY_COUNTDOWN_STYLE[expiry.level] ?? ""
                                  }`}
                                >
                                  {expiry.countdownText}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <CalendarClock className="h-3.5 w-3.5" />
                              Đặt hạn dùng
                            </span>
                          )}
                        </button>

                        <div className="text-right space-y-0.5 text-muted-foreground tabular-nums">
                          <div>
                            {p.last_latency_ms != null
                              ? `${p.last_latency_ms} ms`
                              : "—"}
                          </div>
                          <div>
                            OK/Lỗi: {p.success_count} / {p.failure_count}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-2 min-h-[44px]">
                          <Switch
                            aria-label={`Bật/tắt proxy ${name}`}
                            checked={p.enabled}
                            className={p.enabled ? "!bg-emerald-500" : ""}
                            onCheckedChange={() => void toggle(p)}
                          />
                          <span className="text-xs text-muted-foreground">
                            {p.enabled ? "Đang bật" : "Đã tắt"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            title="Kiểm tra proxy"
                            disabled={testingId === p.id}
                            onClick={() => void runTest(p)}
                            className="min-h-[44px] min-w-[44px] text-xs cursor-pointer"
                          >
                            <Activity
                              className={`h-4 w-4 ${
                                testingId === p.id ? "animate-pulse" : ""
                              }`}
                            />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            title="Xoá proxy"
                            onClick={() => setDeleting(p)}
                            className="min-h-[44px] min-w-[44px] text-rose-600 dark:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <TableContainer
              isOverlayLoading={
                loading && Boolean(data && data.items.length > 0)
              }
              overlayLabel="Đang tải danh sách proxy..."
              className="rounded-xl border border-border"
            >
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow className="border-border">
                      {TABLE_HEADERS.map((h) => (
                        <TableHead
                          key={h}
                          className="text-muted-foreground text-xs font-heading font-bold"
                        >
                          {h}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading && (!data || data.items.length === 0) ? (
                      <TableSkeletonRows rows={5} columns={7} />
                    ) : (data?.items.length ?? 0) === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="py-8 text-center text-sm text-muted-foreground"
                        >
                          Chưa có proxy nào.
                        </TableCell>
                      </TableRow>
                    ) : (
                      data!.items.map((p) => {
                        const name = `${p.host}:${p.port}`;
                        const expiry = getProxyExpiryCountdown(
                          p.expires_at,
                          nowMs
                        );
                        const effectiveStatus =
                          p.enabled && expiry.level === "EXPIRED"
                            ? "EXPIRED"
                            : p.runtime_status;
                        const tooltipInfo = `Tài khoản: ${
                          p.username ? `${p.username}:••••` : "—"
                        } • IP thoát: ${p.last_exit_ip ?? "—"}`;

                        return (
                          <TableRow
                            key={p.id}
                            className="border-border/70 hover:bg-muted/40"
                          >
                            <TableCell
                              className="font-mono text-xs font-semibold text-foreground"
                              title={tooltipInfo}
                            >
                              {name}
                              {p.label ? (
                                <div className="text-xs font-sans font-normal text-muted-foreground">
                                  {p.label}
                                </div>
                              ) : null}
                            </TableCell>
                            <TableCell>
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                  STATUS_STYLE[effectiveStatus] ??
                                  STATUS_STYLE.UNKNOWN
                                }`}
                              >
                                {effectiveStatus}
                              </span>
                              {p.cooldown_until && (
                                <div className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                                  tới{" "}
                                  {new Date(
                                    p.cooldown_until
                                  ).toLocaleTimeString("vi-VN")}
                                </div>
                              )}
                              {p.last_error && (
                                <div
                                  className="text-xs text-rose-700 dark:text-rose-300 mt-0.5 max-w-[200px] truncate"
                                  title={p.last_error}
                                >
                                  {p.last_error}
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <button
                                type="button"
                                title="Cập nhật ngày hết hạn"
                                onClick={() => openEditExpiry(p)}
                                className="group text-left focus:outline-none cursor-pointer"
                              >
                                {expiry.formattedDate ? (
                                  <div className="space-y-1">
                                    <div
                                      data-testid={`proxy-expiry-date-${p.id}`}
                                      className={`font-mono text-xs tabular-nums group-hover:underline ${
                                        expiry.level === "EXPIRED"
                                          ? "font-semibold text-rose-600 dark:text-rose-400"
                                          : "text-foreground"
                                      }`}
                                    >
                                      {expiry.formattedDate}
                                    </div>
                                    {expiry.countdownText && (
                                      <div>
                                        <span
                                          data-testid={`proxy-countdown-${p.id}`}
                                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums ${
                                            EXPIRY_COUNTDOWN_STYLE[
                                              expiry.level
                                            ] ?? ""
                                          }`}
                                        >
                                          {expiry.countdownText}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-amber-600 dark:hover:text-amber-300">
                                    <CalendarClock className="h-3.5 w-3.5" />
                                    Đặt hạn dùng
                                  </span>
                                )}
                              </button>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground tabular-nums">
                              {p.last_latency_ms != null
                                ? `${p.last_latency_ms} ms`
                                : "—"}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground tabular-nums">
                              {p.success_count} / {p.failure_count}
                            </TableCell>
                            <TableCell>
                              <Switch
                                aria-label={`Bật/tắt proxy ${name}`}
                                checked={p.enabled}
                                className={p.enabled ? "!bg-emerald-500" : ""}
                                onCheckedChange={() => void toggle(p)}
                              />
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="inline-flex gap-1.5">
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  title="Kiểm tra proxy"
                                  disabled={testingId === p.id}
                                  onClick={() => void runTest(p)}
                                  className="h-9 w-9 text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer"
                                >
                                  <Activity
                                    className={`h-4 w-4 ${
                                      testingId === p.id ? "animate-pulse" : ""
                                    }`}
                                  />
                                </Button>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  title="Xoá proxy"
                                  onClick={() => setDeleting(p)}
                                  className="h-9 w-9 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Dialog Thêm Proxy */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="w-[calc(100vw-24px)] max-h-[92dvh] overflow-y-auto overscroll-y-contain bg-card border-border text-foreground sm:max-w-lg">
          <DialogHeader className="text-left">
            <DialogTitle className="pr-8 text-foreground font-heading">
              Thêm proxy
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-xs">
              Mỗi dòng một proxy: <code>host:port:user:pass</code> hoặc{" "}
              <code>http://user:pass@host:port</code>. Chỉ hỗ trợ HTTP proxy.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="proxy-raw" className="text-xs text-foreground">
                Danh sách proxy
              </Label>
              <Textarea
                id="proxy-raw"
                rows={5}
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                required
                autoComplete="off"
                spellCheck={false}
                className="bg-background border-border font-mono text-base sm:text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="proxy-label" className="text-xs text-foreground">
                  Nhãn (tuỳ chọn)
                </Label>
                <Input
                  id="proxy-label"
                  placeholder="VD: US-ProxyPool"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  maxLength={100}
                  className="min-h-[44px] sm:min-h-[40px] bg-background border-border text-base sm:text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="proxy-expiry"
                  className="text-xs text-foreground"
                >
                  Ngày hết hạn
                </Label>
                <Input
                  id="proxy-expiry"
                  type="text"
                  placeholder="yyyy-MM-dd HH:mm hoặc 09:57:00 6/11/2026"
                  value={expiryInput}
                  onChange={(e) => {
                    setExpiryInput(e.target.value);
                    setExpiryError(null);
                  }}
                  onBlur={() => {
                    const parsed = parseProxyExpiryInput(expiryInput);
                    if (parsed) setExpiryInput(parsed.display);
                  }}
                  className="min-h-[44px] sm:min-h-[40px] bg-background border-border font-mono text-base sm:text-xs"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground mr-1">
                Chọn nhanh hạn dùng:
              </span>
              {[3, 7, 30].map((d) => (
                <Button
                  key={d}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setExpiryInput(buildPresetExpiryInput(d));
                    setExpiryError(null);
                  }}
                  className="min-h-[44px] sm:min-h-[36px] px-2.5 text-xs cursor-pointer"
                >
                  +{d} ngày
                </Button>
              ))}
            </div>
            {expiryError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                {expiryError}
              </div>
            )}
            {createResult && (
              <div className="rounded-lg border border-border p-2.5 text-xs space-y-1">
                <div className="text-emerald-700 dark:text-emerald-300">
                  Đã thêm {createResult.created.length} proxy.
                </div>
                {createResult.skipped.map((s) => (
                  <div
                    key={`${s.line}-${s.raw}`}
                    className="text-rose-700 dark:text-rose-300"
                  >
                    Dòng {s.line}: {s.raw} — {s.reason}
                  </div>
                ))}
              </div>
            )}
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
                className="min-h-[44px] sm:min-h-[40px]"
              >
                Đóng
              </Button>
              <Button
                type="submit"
                loading={saving}
                loadingText="Đang lưu proxy..."
                className="min-h-[44px] sm:min-h-[40px] bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold"
              >
                Lưu proxy
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Cập nhật / Gia hạn Ngày hết hạn */}
      <Dialog
        open={Boolean(editingExpiryProxy)}
        onOpenChange={(o) => {
          if (!o) setEditingExpiryProxy(null);
        }}
      >
        <DialogContent className="w-[calc(100vw-24px)] max-h-[92dvh] overflow-y-auto overscroll-y-contain bg-card border-border text-foreground sm:max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle className="pr-8 text-foreground font-heading">
              Cập nhật ngày hết hạn
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-xs">
              Proxy{" "}
              <strong className="text-amber-700 dark:text-amber-300 font-mono">
                {editingExpiryProxy?.host}:{editingExpiryProxy?.port}
              </strong>
              . Có thể nhập theo định dạng <code>yyyy-MM-dd HH:mm</code> hoặc dán
              trực tiếp chuỗi <code>09:57:00 6/11/2026</code> từ trang mua proxy.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveEditExpiry} className="space-y-3">
            <div className="space-y-1.5">
              <Label
                htmlFor="edit-proxy-expiry"
                className="text-xs text-foreground"
              >
                Ngày hết hạn mới
              </Label>
              <Input
                id="edit-proxy-expiry"
                type="text"
                placeholder="yyyy-MM-dd HH:mm hoặc 09:57:00 6/11/2026"
                value={editExpiryInput}
                onChange={(e) => {
                  setEditExpiryInput(e.target.value);
                  setEditExpiryError(null);
                }}
                onBlur={() => {
                  const parsed = parseProxyExpiryInput(editExpiryInput);
                  if (parsed) setEditExpiryInput(parsed.display);
                }}
                className="min-h-[44px] sm:min-h-[40px] bg-background border-border font-mono text-base sm:text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground mr-1">
                Gia hạn nhanh:
              </span>
              {[3, 7, 30].map((d) => (
                <Button
                  key={d}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditExpiryInput(buildPresetExpiryInput(d));
                    setEditExpiryError(null);
                  }}
                  className="min-h-[44px] sm:min-h-[36px] px-2.5 text-xs cursor-pointer"
                >
                  +{d} ngày
                </Button>
              ))}
            </div>
            {(data?.items.length ?? 0) > 1 && (
              <div className="flex items-center gap-2 pt-1 min-h-[44px]">
                <Switch
                  id="apply-all-expiry"
                  checked={editExpiryApplyAll}
                  onCheckedChange={setEditExpiryApplyAll}
                />
                <Label
                  htmlFor="apply-all-expiry"
                  className="text-xs text-foreground"
                >
                  Áp dụng cùng hạn dùng này cho toàn bộ {data?.items.length}{" "}
                  proxy trong danh sách
                </Label>
              </div>
            )}
            {editExpiryError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                {editExpiryError}
              </div>
            )}
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingExpiryProxy(null)}
                className="min-h-[44px] sm:min-h-[40px]"
              >
                Huỷ
              </Button>
              <Button
                type="submit"
                loading={savingExpiry}
                loadingText="Đang lưu..."
                className="min-h-[44px] sm:min-h-[40px] bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold"
              >
                Lưu hạn dùng
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(o) => {
          if (!o) setDeleting(null);
        }}
      >
        <DialogContent className="w-[calc(100vw-24px)] max-h-[92dvh] overflow-y-auto overscroll-y-contain bg-card border-border text-foreground sm:max-w-sm">
          <DialogHeader className="text-left">
            <DialogTitle className="pr-8 text-foreground font-heading">
              Xác nhận xoá proxy
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-xs">
              Xoá{" "}
              <strong className="text-amber-700 dark:text-amber-300 font-mono">
                {deleting?.host}:{deleting?.port}
              </strong>
              ? Các tài khoản đang gán proxy này sẽ tự chuyển sang proxy khác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleting(null)}
              className="min-h-[44px] sm:min-h-[40px]"
            >
              Huỷ
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={isDeleting}
              loadingText="Đang xoá..."
              onClick={() => void confirmDelete()}
              className="min-h-[44px] sm:min-h-[40px] font-bold"
            >
              Xác nhận xoá
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(replayPreview)}
        onOpenChange={(o) => {
          if (!o) setReplayPreview(null);
        }}
      >
        <DialogContent className="w-[calc(100vw-24px)] max-h-[92dvh] overflow-y-auto overscroll-y-contain bg-card border-border text-foreground sm:max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle className="pr-8 text-foreground font-heading">
              Kích hoạt lại lượt lỗi
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-xs">
              Sẽ chạy lại {replayPreview?.redemptions.matched ?? 0} lượt đổi mã,
              điểm danh lại {replayPreview?.checkins.failed ?? 0} tài khoản lỗi
              ngày {replayPreview?.checkins.game_day} và khôi phục{" "}
              {replayPreview?.accounts.restorable ?? 0} tài khoản bị đánh dấu
              hết hạn nhầm.
            </DialogDescription>
          </DialogHeader>
          <div className="text-xs text-muted-foreground space-y-0.5">
            {Object.entries(replayPreview?.redemptions.by_code ?? {}).map(
              ([code, n]) => (
                <div key={code} className="font-mono">
                  {code}: {n}
                </div>
              )
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setReplayPreview(null)}
              className="min-h-[44px] sm:min-h-[40px]"
            >
              Huỷ
            </Button>
            <Button
              type="button"
              loading={isReplaying}
              loadingText="Đang chạy lại..."
              onClick={() => void runReplay()}
              className="min-h-[44px] sm:min-h-[40px] bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold"
            >
              Xác nhận chạy lại
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
