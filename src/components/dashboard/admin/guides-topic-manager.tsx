"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  FolderOpen,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableContainer } from "@/components/ui/table-loader";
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
import { resolveGuideIcon } from "@/components/guides/guide-icon-map";
import type {
  AdminCreateGuideTopicInput,
  AdminGuideTopicItem,
  AdminUpdateGuideTopicInput,
} from "@/types/api";
import { GuidesTopicDialog } from "./guides-topic-dialog";

interface GuidesTopicManagerProps {
  topics: AdminGuideTopicItem[];
  busyId: string | null;
  onSaveTopic: (
    payload: AdminCreateGuideTopicInput | AdminUpdateGuideTopicInput,
    topicId?: string
  ) => Promise<void>;
  onToggleActive: (topic: AdminGuideTopicItem) => Promise<void>;
  onReorder: (ids: string[]) => Promise<void>;
  onDeleteTopic: (topicId: string) => Promise<void>;
}

export function GuidesTopicManager({
  topics,
  busyId,
  onSaveTopic,
  onToggleActive,
  onReorder,
  onDeleteTopic,
}: GuidesTopicManagerProps) {
  const isMobile = useIsMobile();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<AdminGuideTopicItem | null>(
    null
  );
  const [confirmDeleteTopic, setConfirmDeleteTopic] =
    useState<AdminGuideTopicItem | null>(null);

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= topics.length) return;
    const nextIds = topics.map((t) => t.id);
    const [moved] = nextIds.splice(index, 1);
    nextIds.splice(target, 0, moved);
    void onReorder(nextIds);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-heading text-base font-bold text-foreground">
            Danh Mục Chủ Đề (Topic)
          </h3>
          <p className="text-xs font-sans text-muted-foreground">
            Mặc định seed 9 chuyên mục chuẩn. Chỉ xóa được chủ đề khi không còn
            bài viết.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setEditingTopic(null);
            setDialogOpen(true);
          }}
          className="min-h-[44px] bg-amber-500 text-zinc-950 hover:bg-amber-400"
        >
          <Plus className="mr-1.5 h-4 w-4" />+ Tạo chủ đề
        </Button>
      </div>

      {topics.length === 0 ? (
        <Card className="border-border/60 bg-card/60">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <FolderOpen className="mb-2 h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              Chưa có chủ đề nào
            </p>
          </CardContent>
        </Card>
      ) : isMobile ? (
        <div className="space-y-3">
          {topics.map((topic, index) => {
            const IconComp = resolveGuideIcon(topic.icon_name);
            return (
              <Card key={topic.id} className="border-border/60 bg-card/80">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                        <IconComp className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-heading text-sm font-bold text-foreground truncate">
                          {topic.name_vi}
                        </p>
                        <p className="text-xs font-sans text-muted-foreground truncate">
                          {topic.name_en}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          /{topic.slug}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="font-mono text-xs">
                      {topic.post_count} bài
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={topic.is_active}
                        disabled={busyId === topic.id}
                        onCheckedChange={() => void onToggleActive(topic)}
                      />
                      <span className="text-xs text-muted-foreground">
                        {topic.is_active ? "Đang bật" : "Đang ẩn"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label="Di chuyển lên"
                        disabled={index === 0 || busyId === topic.id}
                        onClick={() => handleMove(index, -1)}
                        className="min-h-[44px] min-w-[44px]"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label="Di chuyển xuống"
                        disabled={
                          index === topics.length - 1 || busyId === topic.id
                        }
                        onClick={() => handleMove(index, 1)}
                        className="min-h-[44px] min-w-[44px]"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label="Sửa chủ đề"
                        onClick={() => {
                          setEditingTopic(topic);
                          setDialogOpen(true);
                        }}
                        className="min-h-[44px] min-w-[44px]"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label="Xóa chủ đề"
                        onClick={() => setConfirmDeleteTopic(topic)}
                        className="min-h-[44px] min-w-[44px] text-rose-600 dark:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Thứ tự</TableHead>
                <TableHead>Chủ đề (VI / EN)</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead className="text-right">Bài viết</TableHead>
                <TableHead>Hiển thị</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topics.map((topic, index) => {
                const IconComp = resolveGuideIcon(topic.icon_name);
                return (
                  <TableRow key={topic.id}>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <span className="font-mono text-xs w-6 text-muted-foreground">
                          {topic.sort_order}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label="Di chuyển lên"
                          disabled={index === 0 || busyId === topic.id}
                          onClick={() => handleMove(index, -1)}
                          className="h-8 w-8 p-0"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label="Di chuyển xuống"
                          disabled={
                            index === topics.length - 1 || busyId === topic.id
                          }
                          onClick={() => handleMove(index, 1)}
                          className="h-8 w-8 p-0"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                          <IconComp className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="font-heading text-sm font-semibold text-foreground">
                            {topic.name_vi}
                          </div>
                          <div className="text-xs font-sans text-muted-foreground">
                            {topic.name_en}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <code className="font-mono text-xs text-muted-foreground">
                        /{topic.slug}
                      </code>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm font-semibold">
                      {topic.post_count}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={topic.is_active}
                        disabled={busyId === topic.id}
                        onCheckedChange={() => void onToggleActive(topic)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label="Sửa chủ đề"
                          onClick={() => {
                            setEditingTopic(topic);
                            setDialogOpen(true);
                          }}
                        >
                          <Pencil className="mr-1 h-3.5 w-3.5" />
                          Sửa
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label="Xóa chủ đề"
                          onClick={() => setConfirmDeleteTopic(topic)}
                          className="text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <GuidesTopicDialog
        open={dialogOpen}
        topic={editingTopic}
        onOpenChange={setDialogOpen}
        onSubmit={onSaveTopic}
      />

      <AlertDialog
        open={Boolean(confirmDeleteTopic)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteTopic(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="pr-8">
              Xác nhận xóa chủ đề?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Bạn sắp xóa chủ đề{" "}
              <strong className="text-foreground">
                {confirmDeleteTopic?.name_vi}
              </strong>
              . Hệ thống sẽ chặn xóa nếu chủ đề vẫn còn bài viết.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-[44px]">Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmDeleteTopic) {
                  void onDeleteTopic(confirmDeleteTopic.id);
                }
                setConfirmDeleteTopic(null);
              }}
              className="min-h-[44px] bg-rose-600 text-white hover:bg-rose-700"
            >
              Xác nhận xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
