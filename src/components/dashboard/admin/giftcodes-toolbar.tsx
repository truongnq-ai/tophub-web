"use client";

import React from "react";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export type GiftcodeFilterStatus = "ALL" | "VALID" | "EXPIRED" | "PENDING_VALIDATION";

interface GiftcodesToolbarProps {
  effectiveTotalCodes: number;
  totalCodesInDb: number;
  search: string;
  onSearchChange: (value: string) => void;
  filterStatus: GiftcodeFilterStatus;
  onFilterStatusChange: (status: GiftcodeFilterStatus) => void;
  onOpenAdd: () => void;
}

const STATUS_FILTERS: Array<{
  id: GiftcodeFilterStatus;
  label: string;
  activeClass: string;
}> = [
  {
    id: "ALL",
    label: "Tất cả",
    activeClass: "bg-primary text-primary-foreground shadow-sm",
  },
  {
    id: "VALID",
    label: "VALID",
    activeClass: "bg-emerald-600 text-white shadow-sm",
  },
  {
    id: "PENDING_VALIDATION",
    label: "Chờ duyệt",
    activeClass: "bg-amber-500 text-zinc-950 shadow-sm",
  },
  {
    id: "EXPIRED",
    label: "Hết hạn",
    activeClass: "bg-foreground text-background shadow-sm",
  },
];

export function GiftcodesToolbar({
  effectiveTotalCodes,
  totalCodesInDb,
  search,
  onSearchChange,
  filterStatus,
  onFilterStatusChange,
  onOpenAdd,
}: GiftcodesToolbarProps) {
  return (
    <CardHeader className="pb-4 border-b border-border/50 space-y-4">
      {/* Tier 1: Full-width Title + Count Badge + Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-lg sm:text-xl font-bold font-heading text-card-foreground">
              Kho Quản Lý Giftcode
            </CardTitle>
            <Badge variant="secondary" className="font-mono text-xs font-bold tabular-nums">
              {effectiveTotalCodes}/{totalCodesInDb}
            </Badge>
          </div>
          <CardDescription className="text-xs sm:text-sm text-muted-foreground font-sans">
            Theo dõi các mã quà tặng phát hiện được, nguồn phát hiện và tiến độ bot nạp mã theo tập Active 7d.
          </CardDescription>
        </div>

        <Button
          size="sm"
          onClick={onOpenAdd}
          className="min-h-[44px] sm:min-h-[38px] px-3.5 gap-1.5 text-xs font-bold shadow-md bg-primary hover:bg-primary/90 text-primary-foreground shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Thêm Mã Mới</span>
        </Button>
      </div>

      {/* Tier 2: Search + Status Filter Chips */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Tìm mã quà tặng, nguồn..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="min-h-[44px] sm:min-h-[40px] text-base sm:text-sm pl-9 bg-background border-border/60 font-sans"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border/60 p-1 bg-muted/40">
          {STATUS_FILTERS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onFilterStatusChange(opt.id)}
              aria-pressed={filterStatus === opt.id}
              className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterStatus === opt.id
                  ? opt.activeClass
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </CardHeader>
  );
}
