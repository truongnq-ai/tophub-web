"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { resolveGuideIcon } from "@/components/guides/guide-icon-map";
import type {
  AdminCreateGuideTopicInput,
  AdminGuideTopicItem,
  AdminUpdateGuideTopicInput,
} from "@/types/api";

const AVAILABLE_ICONS = [
  "Sprout",
  "ShieldAlert",
  "CalendarClock",
  "Map",
  "Swords",
  "Sparkles",
  "ShoppingBag",
  "Castle",
  "Flame",
  "Table2",
  "BookOpen",
] as const;

interface GuidesTopicDialogProps {
  open: boolean;
  topic: AdminGuideTopicItem | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    payload: AdminCreateGuideTopicInput | AdminUpdateGuideTopicInput,
    topicId?: string
  ) => Promise<void>;
}

export function GuidesTopicDialog({
  open,
  topic,
  onOpenChange,
  onSubmit,
}: GuidesTopicDialogProps) {
  const isEditing = Boolean(topic);
  const [slug, setSlug] = useState("");
  const [iconName, setIconName] = useState<string>("BookOpen");
  const [sortOrder, setSortOrder] = useState("10");
  const [nameVi, setNameVi] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [descVi, setDescVi] = useState("");
  const [descEn, setDescEn] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (topic) {
      setSlug(topic.slug);
      setIconName(topic.icon_name || "BookOpen");
      setSortOrder(String(topic.sort_order ?? 10));
      setNameVi(topic.name_vi);
      setNameEn(topic.name_en);
      setDescVi(topic.desc_vi);
      setDescEn(topic.desc_en);
      setIsActive(topic.is_active);
    } else {
      setSlug("");
      setIconName("BookOpen");
      setSortOrder("10");
      setNameVi("");
      setNameEn("");
      setDescVi("");
      setDescEn("");
      setIsActive(true);
    }
  }, [open, topic]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isEditing && !slug.trim()) {
      setFormError("Vui lòng nhập slug URL cho chủ đề.");
      return;
    }
    if (!nameVi.trim() || !nameEn.trim()) {
      setFormError("Vui lòng nhập đầy đủ Tên Tiếng Việt và Tên Tiếng Anh.");
      return;
    }

    const parsedOrder = Number.parseInt(sortOrder, 10);
    const safeOrder = Number.isFinite(parsedOrder) ? parsedOrder : 10;

    setSubmitting(true);
    try {
      if (isEditing && topic) {
        await onSubmit(
          {
            icon_name: iconName,
            sort_order: safeOrder,
            name_vi: nameVi.trim(),
            name_en: nameEn.trim(),
            desc_vi: descVi.trim(),
            desc_en: descEn.trim(),
            is_active: isActive,
          },
          topic.id
        );
      } else {
        await onSubmit({
          slug: slug.trim().toLowerCase(),
          icon_name: iconName,
          sort_order: safeOrder,
          name_vi: nameVi.trim(),
          name_en: nameEn.trim(),
          desc_vi: descVi.trim(),
          desc_en: descEn.trim(),
          is_active: isActive,
        });
      }
      onOpenChange(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Không thể lưu chủ đề."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[92dvh] flex flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border/60 px-6 py-4">
          <DialogTitle className="pr-8 font-heading text-lg font-bold">
            {isEditing ? "Chỉnh Sửa Chủ Đề" : "Tạo Chủ Đề Mới"}
          </DialogTitle>
          <DialogDescription className="text-xs font-sans text-muted-foreground">
            Quản lý chuyên mục hiển thị trên trang Cẩm Nang (Diễn đàn).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-6 py-4 space-y-4">
            {formError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-sans text-rose-700 dark:text-rose-300">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="topic-slug" className="text-xs font-medium">
                  Slug URL
                </Label>
                <Input
                  id="topic-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  disabled={isEditing}
                  placeholder="getting-started"
                  className="font-mono text-base sm:text-sm min-h-[44px]"
                />
                {isEditing && (
                  <p className="text-xs font-sans text-muted-foreground">
                    Slug chủ đề được khóa để bảo toàn đường dẫn SEO.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="topic-order" className="text-xs font-medium">
                  Thứ tự hiển thị
                </Label>
                <Input
                  id="topic-order"
                  type="number"
                  min={0}
                  max={999}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="font-mono text-base sm:text-sm min-h-[44px]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium">Biểu tượng (Icon)</Label>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {AVAILABLE_ICONS.map((iconKey) => {
                  const IconComp = resolveGuideIcon(iconKey);
                  const selected = iconName === iconKey;
                  return (
                    <button
                      key={iconKey}
                      type="button"
                      onClick={() => setIconName(iconKey)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-xl border min-h-[44px] px-2 py-2 text-xs transition-colors ${
                        selected
                          ? "border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "border-border/60 bg-card text-muted-foreground hover:border-amber-500/40"
                      }`}
                    >
                      <IconComp className="h-4 w-4" />
                      <span className="truncate max-w-full text-xs">
                        {iconKey}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="topic-name-vi" className="text-xs font-medium">
                  Tên Tiếng Việt
                </Label>
                <Input
                  id="topic-name-vi"
                  value={nameVi}
                  onChange={(e) => setNameVi(e.target.value)}
                  placeholder="Nhập Môn & Nâng Cấp"
                  className="font-sans text-base sm:text-sm min-h-[44px]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="topic-name-en" className="text-xs font-medium">
                  Tên Tiếng Anh
                </Label>
                <Input
                  id="topic-name-en"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="Getting Started"
                  className="font-sans text-base sm:text-sm min-h-[44px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="topic-desc-vi" className="text-xs font-medium">
                  Mô tả (VI)
                </Label>
                <Textarea
                  id="topic-desc-vi"
                  rows={2}
                  value={descVi}
                  onChange={(e) => setDescVi(e.target.value)}
                  placeholder="Mô tả ngắn bằng tiếng Việt..."
                  className="font-sans text-base sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="topic-desc-en" className="text-xs font-medium">
                  Mô tả (EN)
                </Label>
                <Textarea
                  id="topic-desc-en"
                  rows={2}
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                  placeholder="Short English description..."
                  className="font-sans text-base sm:text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/30 px-3.5 py-2.5">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Hiển thị công khai
                </p>
                <p className="text-xs text-muted-foreground">
                  Tắt để ẩn chủ đề khỏi trang công khai mà không xóa dữ liệu.
                </p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
          </div>

          <DialogFooter className="shrink-0 border-t border-border/60 bg-card/90 px-6 py-3 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="min-h-[44px]"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] bg-amber-500 text-zinc-950 hover:bg-amber-400"
            >
              {submitting ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-1.5 h-4 w-4" />
              )}
              Lưu chủ đề
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
