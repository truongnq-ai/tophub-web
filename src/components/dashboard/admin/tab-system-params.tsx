"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  SlidersHorizontal,
  Plus,
  Pencil,
  Trash2,
  Search,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Lock,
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
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
  getAdminSystemParamsAction,
  createAdminSystemParamAction,
  updateAdminSystemParamAction,
  deleteAdminSystemParamAction,
} from "@/actions/admin";
import type { AdminSystemParamItem } from "./types";

interface TabSystemParamsProps {
  onParamsCountChange?: (count: number) => void;
  refreshSignal?: number;
}

const CORE_FLAG_META = [
  {
    code: "BOT_KEEPALIVE_ENFORCED",
    title: "Siết Keep-Alive 7 ngày",
    onDesc:
      "Đang siết (Enforced): tài khoản Free quá 7 ngày không ghé web sẽ tạm dừng auto để dành proxy cho acc Active.",
    offDesc:
      "Đang đo đạc (Soft Launch): chỉ ghi nhận thời gian ghé web, chưa tạm dừng acc ngủ đông.",
  },
  {
    code: "ANTI_CLONE_ENFORCED",
    title: "Siết Anti-Clone Phase 3",
    onDesc:
      "Đang siết (Enforced): giới hạn tối đa 2 UID miễn phí mỗi trình duyệt & chặn đăng ký hàng loạt theo IP 7 ngày.",
    offDesc:
      "Đang đo đạc (Soft Launch): theo dõi telemetry chống clone, chưa chặn tạo UID mới.",
  },
] as const;

type CoreFlagCode = (typeof CORE_FLAG_META)[number]["code"];

interface PendingCoreToggle {
  item: AdminSystemParamItem;
  title: string;
  nextChecked: boolean;
}

export function isProtectedSystemParamCode(code: string): boolean {
  return /^(BOT_KEEPALIVE_|ANTI_CLONE_|TIER_)/.test(code.trim().toUpperCase());
}

function isParamEnabled(item: AdminSystemParamItem | undefined): boolean {
  return (
    Boolean(item) &&
    item?.status === "ACTIVE" &&
    item.value.trim().toLowerCase() === "true"
  );
}

export function TabSystemParams({
  onParamsCountChange,
  refreshSignal,
}: TabSystemParamsProps = {}) {
  const isMobile = useIsMobile();
  const [items, setItems] = useState<AdminSystemParamItem[]>([]);
  const [coreFlagMap, setCoreFlagMap] = useState<
    Partial<Record<CoreFlagCode, AdminSystemParamItem>>
  >({});
  const [groups, setGroups] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [groupFilter, setGroupFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  // Quick control confirmation modal
  const [pendingCoreToggle, setPendingCoreToggle] =
    useState<PendingCoreToggle | null>(null);
  const [togglingCore, setTogglingCore] = useState(false);

  // Create / Edit modal state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminSystemParamItem | null>(
    null
  );
  const [formGroup, setFormGroup] = useState("PAYMENT_SYNC");
  const [formCode, setFormCode] = useState("");
  const [formValue, setFormValue] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formStatus, setFormStatus] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete confirmation modal state
  const [deletingItem, setDeletingItem] = useState<AdminSystemParamItem | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const prevRefreshSignalRef = useRef(refreshSignal);

  const loadParams = useCallback(async () => {
    if (typeof getAdminSystemParamsAction !== "function") {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminSystemParamsAction({
        group: groupFilter !== "ALL" ? groupFilter : undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        search: search.trim() || undefined,
      });
      if (res?.success && res.data) {
        const fetched = res.data.items ?? [];
        setItems(fetched);
        setGroups(res.data.groups ?? []);
        onParamsCountChange?.(fetched.length);
        setCoreFlagMap((prev) => {
          const next = { ...prev };
          for (const meta of CORE_FLAG_META) {
            const match = fetched.find((it) => it.code === meta.code);
            if (match) next[meta.code] = match;
          }
          return next;
        });
      } else {
        setError(
          res?.error?.message || "Không thể tải danh sách Tham Số Hệ Thống."
        );
      }
    } catch {
      setError("Không thể tải danh sách Tham Số Hệ Thống.");
    } finally {
      setLoading(false);
    }
  }, [groupFilter, statusFilter, search, onParamsCountChange]);

  useEffect(() => {
    void loadParams();
  }, [loadParams]);

  useEffect(() => {
    if (
      refreshSignal !== undefined &&
      refreshSignal !== prevRefreshSignalRef.current
    ) {
      prevRefreshSignalRef.current = refreshSignal;
      void loadParams();
    }
  }, [refreshSignal, loadParams]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormGroup("PAYMENT_SYNC");
    setFormCode("");
    setFormValue("");
    setFormDescription("");
    setFormStatus("ACTIVE");
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditModal = (item: AdminSystemParamItem) => {
    setEditingItem(item);
    setFormGroup(item.group);
    setFormCode(item.code);
    setFormValue(item.value);
    setFormDescription(item.description || "");
    setFormStatus(item.status);
    setFormError(null);
    setDialogOpen(true);
  };

  const isEditingProtected = Boolean(
    editingItem && isProtectedSystemParamCode(editingItem.code)
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    const payload = isEditingProtected && editingItem
      ? {
          value: formValue.trim(),
          description: formDescription.trim() || null,
        }
      : {
          group: formGroup.trim().toUpperCase(),
          code: formCode.trim().toUpperCase(),
          value: formValue.trim(),
          description: formDescription.trim() || null,
          status: formStatus,
        };

    try {
      const res = editingItem
        ? await updateAdminSystemParamAction(editingItem.id, payload)
        : await createAdminSystemParamAction({
            group: formGroup.trim().toUpperCase(),
            code: formCode.trim().toUpperCase(),
            value: formValue.trim(),
            description: formDescription.trim() || null,
            status: formStatus,
          });

      if (!res?.success) {
        setFormError(res?.error?.message || "Không thể lưu tham số hệ thống.");
        return;
      }

      setDialogOpen(false);
      await loadParams();
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: AdminSystemParamItem) => {
    if (isProtectedSystemParamCode(item.code)) return;
    setError(null);
    const nextStatus = item.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const res = await updateAdminSystemParamAction(item.id, {
      status: nextStatus,
    });
    if (res?.success) {
      await loadParams();
    } else {
      setError(
        res?.error?.message || "Không thể cập nhật trạng thái tham số hệ thống."
      );
    }
  };

  const handleConfirmCoreToggle = async () => {
    if (!pendingCoreToggle) return;
    setTogglingCore(true);
    setError(null);
    const nextVal = pendingCoreToggle.nextChecked ? "true" : "false";
    try {
      const res = await updateAdminSystemParamAction(pendingCoreToggle.item.id, {
        value: nextVal,
        status: "ACTIVE",
      });
      if (!res?.success) {
        setError(
          res?.error?.message || "Không thể thay đổi chế độ vận hành hệ thống."
        );
        return;
      }
      const code = pendingCoreToggle.item.code as CoreFlagCode;
      setCoreFlagMap((prev) => ({
        ...prev,
        [code]: {
          ...pendingCoreToggle.item,
          value: nextVal,
          status: "ACTIVE",
        },
      }));
      setPendingCoreToggle(null);
      await loadParams();
    } finally {
      setTogglingCore(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem || isProtectedSystemParamCode(deletingItem.code)) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await deleteAdminSystemParamAction(deletingItem.id);
      if (res?.success) {
        setDeletingItem(null);
        await loadParams();
      } else {
        setError(res?.error?.message || "Không thể xóa tham số hệ thống.");
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick Operations Control Block */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg font-heading text-foreground">
            <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
            Cấu Hình Vận Hành Nhanh (Keep-Alive &amp; Anti-Clone)
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm text-muted-foreground">
            Bật/tắt các công tắc sinh tử của hệ thống qua hộp thoại xác nhận an toàn. Tham số lõi được khóa xóa nhanh để tránh sự cố vận hành.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {CORE_FLAG_META.map((meta) => {
            const param = coreFlagMap[meta.code];
            const checked = isParamEnabled(param);
            return (
              <div
                key={meta.code}
                className="flex items-start justify-between gap-4 rounded-xl bg-muted/45 dark:bg-muted/25 p-4"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold font-heading text-foreground">
                      {meta.title}
                    </span>
                    <Badge
                      variant="outline"
                      className={
                        !param
                          ? "border-border bg-muted text-muted-foreground text-xs"
                          : checked
                            ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
                            : "border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold"
                      }
                    >
                      {!param
                        ? "Chưa cấu hình"
                        : checked
                          ? "Enforced (Đang siết)"
                          : "Soft Launch (Đo đạc)"}
                    </Badge>
                  </div>
                  <div className="text-xs font-mono text-muted-foreground">
                    {meta.code}
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {checked ? meta.onDesc : meta.offDesc}
                  </p>
                </div>

                <div className="shrink-0 pt-0.5 min-h-[44px] flex items-center">
                  <Switch
                    aria-label={`Bật/tắt ${meta.code}`}
                    checked={checked}
                    disabled={!param || loading}
                    className={checked ? "!bg-emerald-500" : ""}
                    onCheckedChange={(nextChecked) => {
                      if (!param) return;
                      setPendingCoreToggle({
                        item: param,
                        title: meta.title,
                        nextChecked,
                      });
                    }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Main System Params Table / Mobile List */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border/60">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl font-heading text-foreground">
              <SlidersHorizontal className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
              Tham Số Hệ Thống (MySQL + Redis Write-Through Cache)
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-muted-foreground">
              Mọi thay đổi được lưu vào MySQL và đồng bộ tức thời sang Redis Hash{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-amber-700 dark:text-amber-300">
                tophub:system_params
              </code>{" "}
              mà không cần khởi động lại Bot.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              onClick={openCreateModal}
              className="min-h-[44px] sm:min-h-[40px] bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold text-xs cursor-pointer"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Thêm tham số
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <div className="relative w-full sm:w-64">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã code, nhóm, mô tả..."
                className="pl-9 min-h-[44px] sm:min-h-[40px] text-base sm:text-sm bg-background border-border text-foreground"
              />
            </div>

            <select
              aria-label="Lọc theo nhóm tham số"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="min-h-[44px] sm:min-h-[40px] rounded-md border border-border bg-background px-3 text-sm sm:text-xs text-foreground"
            >
              <option value="ALL">Tất cả nhóm (Group)</option>
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo trạng thái tham số"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[44px] sm:min-h-[40px] rounded-md border border-border bg-background px-3 text-sm sm:text-xs text-foreground"
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="ACTIVE">ACTIVE (Đang kích hoạt)</option>
              <option value="INACTIVE">INACTIVE (Tạm tắt)</option>
            </select>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-medium text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          {isMobile ? (
            <div className="divide-y divide-border/60">
              {loading && items.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  Đang tải cấu hình tham số...
                </div>
              ) : items.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  Chưa có tham số nào khớp bộ lọc.
                </div>
              ) : (
                items.map((item) => {
                  const isProtected = isProtectedSystemParamCode(item.code);
                  return (
                    <div key={item.id} className="py-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant="outline"
                              className="border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono text-xs"
                            >
                              {item.group}
                            </Badge>
                            {isProtected && (
                              <Badge
                                variant="outline"
                                className="border-border bg-muted text-muted-foreground text-xs gap-1"
                              >
                                <Lock className="h-3 w-3" />
                                Lõi
                              </Badge>
                            )}
                          </div>
                          <div className="font-mono text-sm font-bold text-foreground break-all">
                            {item.code}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isProtected}
                          onClick={() => void handleToggleStatus(item)}
                          title={
                            isProtected
                              ? "Tham số lõi — dùng Chỉnh sửa hoặc Công tắc vận hành nhanh"
                              : "Bật/tắt trạng thái"
                          }
                          className="min-h-[44px] inline-flex items-center shrink-0 disabled:opacity-75 disabled:cursor-not-allowed"
                        >
                          {item.status === "ACTIVE" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              ACTIVE
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-muted border border-border px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                              <XCircle className="h-3.5 w-3.5" />
                              INACTIVE
                            </span>
                          )}
                        </button>
                      </div>

                      <div className="rounded-lg bg-muted/45 px-3 py-2">
                        <div className="text-xs text-muted-foreground">
                          Giá trị hiện tại
                        </div>
                        <code className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300 break-all">
                          {item.value}
                        </code>
                      </div>

                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {item.description || "--"}
                      </p>

                      <div className="flex items-center gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => openEditModal(item)}
                          title="Chỉnh sửa tham số"
                          className="flex-1 min-h-[44px] text-xs font-semibold cursor-pointer"
                        >
                          <Pencil className="h-4 w-4 mr-1.5" />
                          Chỉnh sửa
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isProtected}
                          onClick={() => setDeletingItem(item)}
                          title={
                            isProtected
                              ? "Tham số lõi hệ thống — không thể xóa"
                              : "Xóa tham số"
                          }
                          className="min-h-[44px] min-w-[44px] text-rose-600 dark:text-rose-400 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <TableContainer
              isOverlayLoading={loading && items.length > 0}
              overlayLabel="Đang tải cấu hình tham số..."
              className="rounded-xl border border-border"
            >
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow className="border-border">
                      <TableHead className="text-muted-foreground text-xs font-heading font-bold">
                        Nhóm (Group)
                      </TableHead>
                      <TableHead className="text-muted-foreground text-xs font-heading font-bold">
                        Mã Tham Số (Code)
                      </TableHead>
                      <TableHead className="text-muted-foreground text-xs font-heading font-bold">
                        Giá Trị (Value)
                      </TableHead>
                      <TableHead className="text-muted-foreground text-xs font-heading font-bold">
                        Ý Nghĩa / Mô Tả
                      </TableHead>
                      <TableHead className="text-muted-foreground text-xs font-heading font-bold">
                        Trạng Thái
                      </TableHead>
                      <TableHead className="text-right text-muted-foreground text-xs font-heading font-bold">
                        Thao Tác
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading && items.length === 0 ? (
                      <TableSkeletonRows rows={5} columns={6} />
                    ) : items.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="py-8 text-center text-sm text-muted-foreground"
                        >
                          Chưa có tham số nào khớp bộ lọc.
                        </TableCell>
                      </TableRow>
                    ) : (
                      items.map((item) => {
                        const isProtected = isProtectedSystemParamCode(
                          item.code
                        );
                        return (
                          <TableRow
                            key={item.id}
                            className="border-border/70 hover:bg-muted/40"
                          >
                            <TableCell>
                              <Badge
                                variant="outline"
                                className="border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono text-xs"
                              >
                                {item.group}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-xs font-bold text-foreground">
                              <div className="inline-flex items-center gap-1.5">
                                <span>{item.code}</span>
                                {isProtected && (
                                  <Lock
                                    className="h-3.5 w-3.5 text-muted-foreground"
                                    aria-label="Tham số lõi được bảo vệ"
                                  />
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <code className="rounded bg-muted border border-border px-2 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                                {item.value}
                              </code>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground max-w-md">
                              {item.description || "--"}
                            </TableCell>
                            <TableCell>
                              <button
                                type="button"
                                disabled={isProtected}
                                onClick={() => void handleToggleStatus(item)}
                                title={
                                  isProtected
                                    ? "Tham số lõi — dùng Chỉnh sửa hoặc Công tắc vận hành nhanh"
                                    : "Nhấn để bật/tắt trạng thái"
                                }
                                className="inline-flex items-center gap-1 text-xs cursor-pointer disabled:opacity-80 disabled:cursor-not-allowed"
                              >
                                {item.status === "ACTIVE" ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    ACTIVE
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-muted border border-border px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                                    <XCircle className="h-3.5 w-3.5" />
                                    INACTIVE
                                  </span>
                                )}
                              </button>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => openEditModal(item)}
                                  title="Chỉnh sửa tham số"
                                  className="h-9 w-9 text-muted-foreground hover:text-amber-600 dark:hover:text-amber-300 cursor-pointer"
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  disabled={isProtected}
                                  onClick={() => setDeletingItem(item)}
                                  title={
                                    isProtected
                                      ? "Tham số lõi hệ thống — không thể xóa"
                                      : "Xóa tham số"
                                  }
                                  className="h-9 w-9 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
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

      {/* Create / Edit Param Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[calc(100vw-24px)] max-h-[92dvh] overflow-y-auto overscroll-y-contain bg-card border-border text-foreground sm:max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle className="pr-8 text-foreground font-heading">
              {editingItem
                ? "Cập Nhật Tham Số Hệ Thống"
                : "Thêm Tham Số Hệ Thống Mới"}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-xs">
              Cấu hình sẽ được lưu vào MySQL và đồng bộ ngay sang Redis.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            {formError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                {formError}
              </div>
            )}

            {isEditingProtected && (
              <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-300">
                Tham số lõi hệ thống: Nhóm, Mã và Trạng thái được khóa để bảo toàn vận hành. Bạn vẫn có thể điều chỉnh Giá trị và Mô tả.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="param-group" className="text-xs text-foreground">
                  Nhóm (Group)
                </Label>
                <Input
                  id="param-group"
                  value={formGroup}
                  disabled={isEditingProtected}
                  onChange={(e) => setFormGroup(e.target.value.toUpperCase())}
                  placeholder="VD: PAYMENT_SYNC"
                  required
                  className="min-h-[44px] sm:min-h-[40px] bg-background border-border font-mono text-base sm:text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="param-status" className="text-xs text-foreground">
                  Trạng thái
                </Label>
                <select
                  id="param-status"
                  value={formStatus}
                  disabled={isEditingProtected}
                  onChange={(e) =>
                    setFormStatus(e.target.value as "ACTIVE" | "INACTIVE")
                  }
                  className="w-full min-h-[44px] sm:min-h-[40px] rounded-md border border-border bg-background px-3 text-base sm:text-xs text-foreground disabled:opacity-60"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="param-code" className="text-xs text-foreground">
                Mã tham số (Code)
              </Label>
              <Input
                id="param-code"
                value={formCode}
                disabled={isEditingProtected}
                onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                placeholder="VD: STORE_POINT_TO_VND_RATE"
                required
                className="min-h-[44px] sm:min-h-[40px] bg-background border-border font-mono text-base sm:text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="param-value" className="text-xs text-foreground">
                Giá trị (Value)
              </Label>
              <Input
                id="param-value"
                value={formValue}
                onChange={(e) => setFormValue(e.target.value)}
                placeholder="VD: 250"
                required
                className="min-h-[44px] sm:min-h-[40px] bg-background border-border font-mono text-base sm:text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="param-desc" className="text-xs text-foreground">
                Ý nghĩa / Mô tả
              </Label>
              <Input
                id="param-desc"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Mô tả ý nghĩa và đơn vị của tham số..."
                className="min-h-[44px] sm:min-h-[40px] bg-background border-border text-base sm:text-xs"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="min-h-[44px] sm:min-h-[40px]"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                loading={submitting}
                loadingText="Đang lưu..."
                className="min-h-[44px] sm:min-h-[40px] bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold"
              >
                Lưu tham số
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Core Operational Flag Confirmation Dialog */}
      <Dialog
        open={Boolean(pendingCoreToggle)}
        onOpenChange={(open) => {
          if (!open) setPendingCoreToggle(null);
        }}
      >
        <DialogContent className="w-[calc(100vw-24px)] max-h-[92dvh] overflow-y-auto overscroll-y-contain bg-card border-border text-foreground sm:max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle className="pr-8 text-foreground font-heading">
              Xác nhận đổi chế độ vận hành
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-xs leading-relaxed">
              Bạn chuẩn bị chuyển{" "}
              <strong className="font-mono text-amber-700 dark:text-amber-300">
                {pendingCoreToggle?.item.code}
              </strong>{" "}
              ({pendingCoreToggle?.title}) sang trạng thái{" "}
              <strong>
                {pendingCoreToggle?.nextChecked ? "BẬT (true — Enforced)" : "TẮT (false — Soft Launch)"}
              </strong>
              . Thay đổi sẽ có hiệu lực ngay qua Redis Hash mà không cần restart Bot.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingCoreToggle(null)}
              className="min-h-[44px] sm:min-h-[40px]"
            >
              Hủy
            </Button>
            <Button
              type="button"
              loading={togglingCore}
              loadingText="Đang áp dụng..."
              onClick={() => void handleConfirmCoreToggle()}
              className="min-h-[44px] sm:min-h-[40px] bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold"
            >
              Xác nhận áp dụng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingItem)}
        onOpenChange={(open) => {
          if (!open) setDeletingItem(null);
        }}
      >
        <DialogContent className="w-[calc(100vw-24px)] max-h-[92dvh] overflow-y-auto overscroll-y-contain bg-card border-border text-foreground sm:max-w-sm">
          <DialogHeader className="text-left">
            <DialogTitle className="pr-8 text-foreground font-heading">
              Xác nhận xóa tham số
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-xs">
              Bạn có chắc chắn muốn xóa tham số{" "}
              <strong className="text-amber-700 dark:text-amber-300 font-mono">
                [{deletingItem?.group}] {deletingItem?.code}
              </strong>{" "}
              khỏi MySQL và Redis không?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingItem(null)}
              className="min-h-[44px] sm:min-h-[40px]"
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={deleting}
              loadingText="Đang xóa..."
              onClick={() => void handleConfirmDelete()}
              className="min-h-[44px] sm:min-h-[40px] font-bold"
            >
              Xác nhận xóa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
