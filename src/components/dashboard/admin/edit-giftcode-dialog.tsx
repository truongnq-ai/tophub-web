"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { updateAdminGiftcodeAction } from "@/actions/admin";
import type { AdminGiftCode } from "./types";
import { Pencil, Zap, Lock } from "lucide-react";

interface EditGiftcodeDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  giftCode: AdminGiftCode | null;
  onSuccess: (updated: AdminGiftCode) => void;
}

export function EditGiftcodeDialog({
  isOpen,
  onOpenChange,
  giftCode,
  onSuccess,
}: EditGiftcodeDialogProps) {
  const { toast } = useToast();

  const [code, setCode] = useState("");
  const [source, setSource] = useState("Discord Bot");
  const [status, setStatus] = useState<"VALID" | "EXPIRED" | "PENDING_VALIDATION">("VALID");
  const [validTo, setValidTo] = useState("");
  const [rewards, setRewards] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [triggerAutoRedeem, setTriggerAutoRedeem] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (giftCode && isOpen) {
      setCode(giftCode.code);
      setSource(giftCode.source || "Discord Bot");
      setStatus(giftCode.status);
      setValidTo(giftCode.valid_to ? giftCode.valid_to.split("T")[0] : "");
      setRewards(giftCode.rewards || "");
      setIsPublic(giftCode.is_public ?? true);
      setTriggerAutoRedeem(false);
    }
  }, [giftCode, isOpen]);

  if (!giftCode) return null;

  const isCodeLocked = (giftCode.redeemed_count ?? 0) > 0;

  const handleSetPresetExpiry = (days: number | "endOfMonth" | "forever") => {
    if (days === "forever") {
      setValidTo("");
      return;
    }
    const d = new Date();
    if (days === "endOfMonth") {
      d.setMonth(d.getMonth() + 1, 0);
    } else {
      d.setDate(d.getDate() + days);
    }
    setValidTo(d.toISOString().split("T")[0]);
  };

  const handleStatusChange = (newStatus: "VALID" | "EXPIRED" | "PENDING_VALIDATION") => {
    setStatus(newStatus);
    if (newStatus === "VALID" && giftCode.status !== "VALID") {
      setTriggerAutoRedeem(true);
    } else if (newStatus === "EXPIRED") {
      setTriggerAutoRedeem(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const codeClean = code.trim().replace(/[^a-zA-Z0-9_-]/g, "");
    if (!codeClean) {
      toast({
        variant: "destructive",
        title: "Thiếu thông tin",
        description: "Vui lòng nhập mã Giftcode hợp lệ",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await updateAdminGiftcodeAction(giftCode.id, {
        code: !isCodeLocked ? codeClean : undefined,
        source: source.trim(),
        status,
        valid_to: validTo ? new Date(validTo).toISOString() : null,
        rewards: rewards.trim() || undefined,
        is_public: isPublic,
        trigger_auto_redeem: triggerAutoRedeem && status === "VALID",
      });

      if (res.success && res.data) {
        toast({
          title: "Cập nhật Giftcode thành công",
          description: `Mã ${res.data.code} đã được lưu thành công.${
            triggerAutoRedeem && status === "VALID"
              ? " Đã kích hoạt nạp bù cho các tài khoản."
              : ""
          }`,
        });
        onSuccess(res.data);
        onOpenChange(false);
      } else {
        toast({
          variant: "destructive",
          title: "Không thể cập nhật Giftcode",
          description:
            res.error?.message ||
            "Không thể kết nối đến máy chủ quản trị hoặc dữ liệu không hợp lệ.",
        });
      }
    } catch {
      toast({
        variant: "destructive",
        title: "Lỗi kết nối",
        description: "Không thể kết nối đến máy chủ quản trị để cập nhật mã",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-24px)] sm:max-w-md bg-card text-card-foreground border-border/60 p-4 sm:p-6 rounded-2xl max-h-[92dvh] overflow-y-auto overscroll-y-contain">
        <form onSubmit={handleSubmit}>
          <DialogHeader className="text-left">
            <DialogTitle className="pr-8 flex items-center gap-2 text-base font-bold font-heading flex-wrap">
              <Pencil className="h-4 w-4 text-amber-500" />
              <span>Chỉnh Sửa Giftcode:</span>
              <Badge variant="outline" className="font-mono text-primary font-bold text-xs">
                {giftCode.code}
              </Badge>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground font-sans">
              Điều chỉnh thông tin mã, gia hạn thời gian sử dụng hoặc thay đổi trạng thái duyệt.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4 text-xs sm:text-sm">
            {/* Giftcode String */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="text-xs font-semibold text-foreground">
                  Mã Giftcode <span className="text-destructive">*</span>
                </label>
                {isCodeLocked && (
                  <span className="flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400 font-medium">
                    <Lock className="h-3.5 w-3.5" />
                    Đã khóa ({giftCode.redeemed_count} lượt nhận)
                  </span>
                )}
              </div>
              <Input
                type="text"
                placeholder="VD: HERO2026..."
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={isCodeLocked}
                required
                className={`min-h-[44px] sm:min-h-[40px] font-mono font-bold text-base sm:text-sm bg-background border-border/60 ${
                  isCodeLocked ? "opacity-75 cursor-not-allowed bg-muted/40" : ""
                }`}
              />
              {isCodeLocked && (
                <p className="text-xs text-muted-foreground font-sans">
                  Không thể đổi chuỗi mã khi đã có tài khoản nhận quà để bảo toàn tính toàn vẹn dữ liệu.
                </p>
              )}
            </div>

            {/* Source & Status Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  Nguồn Phát Hiện
                </label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[40px] rounded-md border border-border/60 bg-background px-3 py-2 text-sm sm:text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                >
                  <option value="Discord Bot">Discord Bot</option>
                  <option value="Facebook Fanpage">Facebook Fanpage</option>
                  <option value="In-game Event">In-game Event</option>
                  <option value="Cộng Đồng">Cộng Đồng (Leaked)</option>
                  <option value="Hệ Thống">Hệ Thống</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Trạng Thái</label>
                <select
                  value={status}
                  onChange={(e) =>
                    handleStatusChange(
                      e.target.value as "VALID" | "EXPIRED" | "PENDING_VALIDATION"
                    )
                  }
                  className="w-full min-h-[44px] sm:min-h-[40px] rounded-md border border-border/60 bg-background px-3 py-2 text-sm sm:text-xs text-foreground font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                >
                  <option value="VALID">VALID (Khả dụng)</option>
                  <option value="PENDING_VALIDATION">Chờ duyệt</option>
                  <option value="EXPIRED">Hết hạn</option>
                </select>
              </div>
            </div>

            {/* Valid To & Presets */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">Hạn Sử Dụng</label>
              <Input
                type="date"
                value={validTo}
                onChange={(e) => setValidTo(e.target.value)}
                className="min-h-[44px] sm:min-h-[40px] bg-background border-border/60 text-base sm:text-xs"
              />
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <span className="text-xs text-muted-foreground font-sans">Chọn nhanh:</span>
                {[
                  { label: "24 Giờ", arg: 1 as const },
                  { label: "3 Ngày", arg: 3 as const },
                  { label: "7 Ngày", arg: 7 as const },
                  { label: "Cuối Tháng", arg: "endOfMonth" as const },
                  { label: "Vĩnh Viễn", arg: "forever" as const },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleSetPresetExpiry(preset.arg)}
                    className="min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded-md bg-muted/60 hover:bg-muted text-xs text-muted-foreground hover:text-foreground font-sans transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Rewards & Suggestion Chips */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Phần Thưởng Dự Kiến
              </label>
              <Input
                type="text"
                placeholder="VD: 500 Kim Cương, 10 Vé Chiêu Mộ..."
                value={rewards}
                onChange={(e) => setRewards(e.target.value)}
                className="min-h-[44px] sm:min-h-[40px] bg-background border-border/60 text-base sm:text-sm"
              />
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <span className="text-xs text-muted-foreground font-sans">Gợi ý:</span>
                {["500 Kim Cương", "10 Vé Chiêu Mộ", "1000 Đá Tăng Bậc", "Rương Vàng"].map(
                  (tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setRewards(tag)}
                      className="min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded-md bg-muted/60 hover:bg-muted text-xs text-muted-foreground hover:text-foreground font-sans transition-colors cursor-pointer"
                    >
                      {tag}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Public visibility toggle */}
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border/50 bg-muted/20 min-h-[52px] cursor-pointer">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-foreground">Hiển thị công khai</div>
                <div className="text-xs text-muted-foreground font-sans">
                  Cho phép người dùng xem mã này trên trang chủ TopHub
                </div>
              </div>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="h-5 w-5 rounded accent-primary cursor-pointer shrink-0"
              />
            </label>

            {/* Auto Redeem Trigger Banner */}
            <label
              className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-all min-h-[52px] ${
                status === "VALID"
                  ? "border-amber-500/30 bg-amber-500/10 cursor-pointer"
                  : "border-border/40 bg-muted/30 opacity-60 cursor-not-allowed"
              }`}
            >
              <div className="space-y-0.5 pr-2">
                <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Zap
                    className={`h-3.5 w-3.5 ${
                      status === "VALID" ? "text-amber-500" : "text-muted-foreground"
                    }`}
                  />
                  <span>Kích hoạt nạp bù tự động</span>
                </div>
                <div className="text-xs text-muted-foreground font-sans">
                  Tự động đưa mã vào hàng đợi nạp bù cho các tài khoản đang bật săn code nhưng chưa nhận mã này
                </div>
              </div>
              <input
                type="checkbox"
                checked={triggerAutoRedeem}
                disabled={status !== "VALID"}
                onChange={(e) => setTriggerAutoRedeem(e.target.checked)}
                className="h-5 w-5 rounded accent-amber-500 cursor-pointer shrink-0"
              />
            </label>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-border/60 text-xs min-h-[44px] sm:min-h-[38px] cursor-pointer"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              loading={isSubmitting}
              loadingText="Đang lưu thay đổi..."
              className="bg-primary text-primary-foreground gap-1.5 text-xs font-bold min-h-[44px] sm:min-h-[38px] cursor-pointer"
            >
              Lưu Thay Đổi
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
