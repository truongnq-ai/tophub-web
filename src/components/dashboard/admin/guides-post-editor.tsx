"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Eye,
  FileUp,
  Loader2,
  PenLine,
  Save,
  Send,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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
import { useIsMobile } from "@/hooks/use-is-mobile";
import { GuideMarkdownRenderer } from "@/components/guides/markdown/guide-markdown-renderer";
import {
  estimateMarkdownReadingMinutes,
  parseImportedMarkdownFile,
} from "@/lib/guide-markdown";
import type {
  AdminCreateGuidePostInput,
  AdminGuidePostItem,
  AdminGuideTopicItem,
  AdminUpdateGuidePostInput,
  GuideBadgeOption,
} from "@/types/api";

interface GuidesPostEditorProps {
  topics: AdminGuideTopicItem[];
  initialPost: AdminGuidePostItem | null;
  onCancel: () => void;
  onSave: (
    payload: AdminCreateGuidePostInput | AdminUpdateGuidePostInput,
    postId?: string
  ) => Promise<void>;
}

const SNIPPETS = [
  { label: "H2", snippet: "\n## Tiêu đề mục\n" },
  { label: "Bold", snippet: "**văn bản nổi bật**" },
  { label: "Tip", snippet: "\n> [!TIP]\n> Mẹo tối ưu quan trọng.\n" },
  {
    label: "Bảng",
    snippet:
      "\n| Cấp độ | Tài nguyên | Ghi chú |\n| --- | --- | --- |\n| Lv 1 | 100k | Tân thủ |\n",
  },
  { label: "Chip", snippet: "`Rương Thần Thánh`" },
] as const;

export function GuidesPostEditor({
  topics,
  initialPost,
  onCancel,
  onSave,
}: GuidesPostEditorProps) {
  const isMobile = useIsMobile();
  const isEditing = Boolean(initialPost);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [activeLocale, setActiveLocale] = useState<"vi" | "en">("vi");
  const [mobilePane, setMobilePane] = useState<"edit" | "preview">("edit");
  const [topicId, setTopicId] = useState<string>(
    initialPost?.topic_id ?? topics[0]?.id ?? ""
  );
  const [slug, setSlug] = useState<string>(initialPost?.slug ?? "");
  const [authorName, setAuthorName] = useState<string>(
    initialPost?.author_name ?? "TopHub Team"
  );
  const [badge, setBadge] = useState<GuideBadgeOption>(
    (initialPost?.badge as GuideBadgeOption) ?? "FREE"
  );
  const [isPinned, setIsPinned] = useState<boolean>(
    initialPost?.is_pinned ?? false
  );

  const [titleVi, setTitleVi] = useState<string>(initialPost?.title_vi ?? "");
  const [summaryVi, setSummaryVi] = useState<string>(
    initialPost?.summary_vi ?? ""
  );
  const [contentMdVi, setContentMdVi] = useState<string>(
    initialPost?.content_md_vi ?? ""
  );

  const [titleEn, setTitleEn] = useState<string>(initialPost?.title_en ?? "");
  const [summaryEn, setSummaryEn] = useState<string>(
    initialPost?.summary_en ?? ""
  );
  const [contentMdEn, setContentMdEn] = useState<string>(
    initialPost?.content_md_en ?? ""
  );

  const [isDirty, setIsDirty] = useState(false);
  const [showUnsavedPrompt, setShowUnsavedPrompt] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const activeTitle = activeLocale === "vi" ? titleVi : titleEn;
  const activeSummary = activeLocale === "vi" ? summaryVi : summaryEn;
  const activeBody = activeLocale === "vi" ? contentMdVi : contentMdEn;

  const estimatedMinutes = useMemo(
    () =>
      estimateMarkdownReadingMinutes(contentMdVi || contentMdEn || ""),
    [contentMdVi, contentMdEn]
  );

  const handleBack = () => {
    if (isDirty) {
      setShowUnsavedPrompt(true);
      return;
    }
    onCancel();
  };

  const applyImportedFile = async (file: File) => {
    setEditorError(null);
    setImportNotice(null);
    const rawText = await file.text();
    const parsed = parseImportedMarkdownFile(file.name, rawText, file.size);
    if (!parsed.ok) {
      setEditorError(parsed.error);
      return;
    }

    if (activeLocale === "vi") {
      if (parsed.titleVi && !titleVi.trim()) setTitleVi(parsed.titleVi);
      if (parsed.summaryVi && !summaryVi.trim()) setSummaryVi(parsed.summaryVi);
      setContentMdVi(parsed.body);
    } else {
      const nextEnTitle = parsed.titleEn ?? parsed.titleVi;
      const nextEnSummary = parsed.summaryEn ?? parsed.summaryVi;
      if (nextEnTitle && !titleEn.trim()) setTitleEn(nextEnTitle);
      if (nextEnSummary && !summaryEn.trim()) setSummaryEn(nextEnSummary);
      setContentMdEn(parsed.body);
    }

    if (parsed.titleEn && !titleEn.trim() && activeLocale === "vi") {
      setTitleEn(parsed.titleEn);
    }
    if (parsed.summaryEn && !summaryEn.trim() && activeLocale === "vi") {
      setSummaryEn(parsed.summaryEn);
    }

    setIsDirty(true);
    setImportNotice(
      `Đã nhập nội dung từ "${file.name}" vào bản ${activeLocale.toUpperCase()}.`
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await applyImportedFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await applyImportedFile(file);
  };

  const handleInsertSnippet = (snippet: string) => {
    const target = textareaRef.current;
    const current = activeBody;
    let nextValue = `${current}${snippet}`;
    if (target) {
      const start = target.selectionStart ?? current.length;
      const end = target.selectionEnd ?? current.length;
      nextValue = `${current.slice(0, start)}${snippet}${current.slice(end)}`;
    }
    if (activeLocale === "vi") {
      setContentMdVi(nextValue);
    } else {
      setContentMdEn(nextValue);
    }
    setIsDirty(true);
  };

  const handleSaveStatus = async (status: "DRAFT" | "PUBLISHED") => {
    setEditorError(null);
    if (!topicId) {
      setEditorError("Vui lòng chọn Chủ đề trước khi lưu.");
      return;
    }

    const hasVi = Boolean(titleVi.trim() && contentMdVi.trim());
    const hasEn = Boolean(titleEn.trim() && contentMdEn.trim());
    if (!hasVi && !hasEn) {
      setEditorError(
        "Cần nhập đầy đủ Tiêu đề và Nội dung Markdown cho ít nhất một ngôn ngữ (VI hoặc EN)."
      );
      return;
    }

    setSaving(true);
    try {
      const payload: AdminCreateGuidePostInput | AdminUpdateGuidePostInput = {
        topic_id: topicId,
        ...(slug.trim() &&
        (!isEditing || initialPost?.status !== "PUBLISHED")
          ? { slug: slug.trim() }
          : {}),
        author_name: authorName.trim() || "TopHub Team",
        title_vi: titleVi.trim() || null,
        title_en: titleEn.trim() || null,
        summary_vi: summaryVi.trim() || null,
        summary_en: summaryEn.trim() || null,
        content_md_vi: contentMdVi.trim() || null,
        content_md_en: contentMdEn.trim() || null,
        badge,
        status,
        is_pinned: isPinned,
        reading_minutes: estimatedMinutes,
      };
      await onSave(payload, initialPost?.id);
      setIsDirty(false);
    } catch (err) {
      setEditorError(
        err instanceof Error ? err.message : "Không thể lưu bài viết."
      );
    } finally {
      setSaving(false);
    }
  };

  const renderEditorPane = () => (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => void handleDrop(e)}
      className={`space-y-3 rounded-2xl border p-4 transition-colors ${
        isDragOver
          ? "border-amber-500 bg-amber-500/10"
          : "border-border/60 bg-card/80"
      }`}
    >
      <div className="space-y-1.5">
        <Label
          htmlFor={`post-title-${activeLocale}`}
          className="text-xs font-medium"
        >
          {activeLocale === "vi" ? "Tiêu đề (VI)" : "Tiêu đề (EN)"}
        </Label>
        <Input
          id={`post-title-${activeLocale}`}
          value={activeTitle}
          onChange={(e) => {
            if (activeLocale === "vi") setTitleVi(e.target.value);
            else setTitleEn(e.target.value);
            setIsDirty(true);
          }}
          placeholder={
            activeLocale === "vi"
              ? "Ví dụ: Hướng Dẫn Tối Ưu Tài Nguyên S1..."
              : "Example: Resource Optimization Guide..."
          }
          className="font-sans text-base sm:text-sm min-h-[44px]"
        />
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor={`post-summary-${activeLocale}`}
          className="text-xs font-medium"
        >
          {activeLocale === "vi" ? "Tóm tắt ngắn (VI)" : "Tóm tắt ngắn (EN)"}
        </Label>
        <Textarea
          id={`post-summary-${activeLocale}`}
          rows={2}
          value={activeSummary}
          onChange={(e) => {
            if (activeLocale === "vi") setSummaryVi(e.target.value);
            else setSummaryEn(e.target.value);
            setIsDirty(true);
          }}
          placeholder="Tóm tắt 1-2 câu hiển thị ngoài danh sách diễn đàn..."
          className="font-sans text-base sm:text-sm"
        />
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label
            htmlFor={`post-md-${activeLocale}`}
            className="text-xs font-medium"
          >
            {activeLocale === "vi"
              ? "Nội dung Markdown (VI)"
              : "Nội dung Markdown (EN)"}
          </Label>
          <span className="font-mono text-xs text-muted-foreground">
            ~{estimatedMinutes} phút đọc
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {SNIPPETS.map((item) => (
            <Button
              key={item.label}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleInsertSnippet(item.snippet)}
              className="h-8 px-2.5 text-xs"
            >
              {item.label}
            </Button>
          ))}
        </div>

        <Textarea
          ref={textareaRef}
          id={`post-md-${activeLocale}`}
          rows={16}
          value={activeBody}
          onChange={(e) => {
            if (activeLocale === "vi") setContentMdVi(e.target.value);
            else setContentMdEn(e.target.value);
            setIsDirty(true);
          }}
          placeholder="Dán nội dung Markdown hoặc kéo thả file .md vào đây (GFM: Heading, Bảng, Callout > [!TIP], Link, Ảnh)..."
          className="font-mono text-base sm:text-sm leading-relaxed min-h-[340px]"
        />
      </div>
    </div>
  );

  const renderPreviewPane = () => (
    <Card className="border-border/60 bg-card/80">
      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-600 dark:text-amber-400">
            <Sparkles className="h-4 w-4" />
            <span>Xem Trước Thực Tế ({activeLocale.toUpperCase()})</span>
          </div>
          <span className="font-mono text-xs text-muted-foreground">
            GFM Safe Mode
          </span>
        </div>

        {activeTitle.trim() && (
          <h2 className="font-heading text-xl font-bold text-foreground">
            {activeTitle}
          </h2>
        )}

        {activeBody.trim() ? (
          <GuideMarkdownRenderer markdown={activeBody} />
        ) : (
          <p className="py-12 text-center text-sm font-sans text-muted-foreground">
            Chưa có nội dung Markdown để xem trước.
          </p>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card/90 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            className="min-h-[44px]"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Quay lại
          </Button>

          <div>
            <Label
              htmlFor="import-md-file"
              className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 min-h-[44px] text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
            >
              <FileUp className="mr-1.5 h-4 w-4" />
              Nhập file .md (≤500 KB)
            </Label>
            <input
              id="import-md-file"
              type="file"
              accept=".md,.markdown,text/markdown,text/plain"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border/60 bg-muted/40 p-1">
            {(["vi", "en"] as const).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setActiveLocale(loc)}
                className={`rounded-lg px-3 min-h-[36px] text-xs font-semibold transition-colors ${
                  activeLocale === loc
                    ? "bg-amber-500 text-zinc-950"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {loc === "vi" ? "Tiếng Việt (VI)" : "English (EN)"}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => void handleSaveStatus("DRAFT")}
            className="min-h-[44px]"
          >
            {saving ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-1.5 h-4 w-4" />
            )}
            Lưu nháp
          </Button>
          <Button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveStatus("PUBLISHED")}
            className="min-h-[44px] bg-amber-500 text-zinc-950 hover:bg-amber-400"
          >
            {saving ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-1.5 h-4 w-4" />
            )}
            Xuất bản
          </Button>
        </div>
      </div>

      {editorError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm font-sans text-rose-700 dark:text-rose-300">
          {editorError}
        </div>
      )}

      {importNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-sans text-emerald-700 dark:text-emerald-300">
          {importNotice}
        </div>
      )}

      <Card className="border-border/60 bg-card/70">
        <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="post-topic-select" className="text-xs font-medium">
              Chủ đề
            </Label>
            <select
              id="post-topic-select"
              value={topicId}
              onChange={(e) => {
                setTopicId(e.target.value);
                setIsDirty(true);
              }}
              className="flex w-full rounded-xl border border-input bg-background px-3 py-2 text-base sm:text-sm min-h-[44px]"
            >
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.name_vi}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="post-slug-input" className="text-xs font-medium">
              Slug URL (tự sinh nếu trống)
            </Label>
            <Input
              id="post-slug-input"
              value={slug}
              disabled={isEditing && initialPost?.status === "PUBLISHED"}
              onChange={(e) => {
                setSlug(e.target.value);
                setIsDirty(true);
              }}
              placeholder="tu-dong-tao-tu-tieu-de"
              className="font-mono text-base sm:text-sm min-h-[44px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="post-badge-select" className="text-xs font-medium">
              Nhãn bài viết
            </Label>
            <select
              id="post-badge-select"
              value={badge}
              onChange={(e) => {
                setBadge(e.target.value as GuideBadgeOption);
                setIsDirty(true);
              }}
              className="flex w-full rounded-xl border border-input bg-background px-3 py-2 text-base sm:text-sm min-h-[44px]"
            >
              <option value="FREE">FREE (Miễn phí)</option>
              <option value="HOT">HOT (Nổi bật)</option>
              <option value="PRO">PRO (Hội viên PRO)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="post-author-input" className="text-xs font-medium">
              Tác giả
            </Label>
            <Input
              id="post-author-input"
              value={authorName}
              onChange={(e) => {
                setAuthorName(e.target.value);
                setIsDirty(true);
              }}
              className="font-sans text-base sm:text-sm min-h-[44px]"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/30 px-3 py-2">
            <span className="text-xs font-medium text-foreground">
              Ghim lên đầu Topic
            </span>
            <Switch
              checked={isPinned}
              onCheckedChange={(checked) => {
                setIsPinned(checked);
                setIsDirty(true);
              }}
            />
          </div>
        </CardContent>
      </Card>

      {isMobile ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/60 bg-muted/40 p-1">
            <button
              type="button"
              onClick={() => setMobilePane("edit")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg min-h-[44px] text-xs font-semibold ${
                mobilePane === "edit"
                  ? "bg-amber-500 text-zinc-950"
                  : "text-muted-foreground"
              }`}
            >
              <PenLine className="h-4 w-4" />
              Soạn Thảo
            </button>
            <button
              type="button"
              onClick={() => setMobilePane("preview")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg min-h-[44px] text-xs font-semibold ${
                mobilePane === "preview"
                  ? "bg-amber-500 text-zinc-950"
                  : "text-muted-foreground"
              }`}
            >
              <Eye className="h-4 w-4" />
              Xem Trước
            </button>
          </div>
          {mobilePane === "edit" ? renderEditorPane() : renderPreviewPane()}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {renderEditorPane()}
          {renderPreviewPane()}
        </div>
      )}

      <AlertDialog
        open={showUnsavedPrompt}
        onOpenChange={setShowUnsavedPrompt}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="pr-8">
              Thay đổi chưa được lưu
            </AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chỉnh sửa Markdown chưa lưu. Nếu thoát bây giờ, các thay
              đổi sẽ bị mất.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-[44px]">
              Ở lại soạn tiếp
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowUnsavedPrompt(false);
                onCancel();
              }}
              className="min-h-[44px] bg-rose-600 text-white hover:bg-rose-700"
            >
              Bỏ thay đổi
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
