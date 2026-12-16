"use client";

import React from "react";
import { Copy, Search, SlidersHorizontal, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatServerCode } from "@/lib/utils";
import type { AdminAccountsSummary } from "@/types/api";

export type PlanFilterValue = "ALL" | "PRO" | "FREE";
export type ActivityFilterValue = "ALL" | "ACTIVE" | "DORMANT";
export type AccountSortByValue =
  | "DEFAULT"
  | "NEWEST"
  | "PRO_FIRST"
  | "LAST_ACTIVE"
  | "NAME"
  | "SERVER"
  | "MOST_SPENT"
  | "SPENT_30D";

interface AccountsToolbarProps {
  totalAccountsInDb: number;
  effectiveTotalItems: number;
  itemsCount: number;
  summary?: AdminAccountsSummary;
  search: string;
  onSearchChange: (val: string) => void;
  filterPlan: PlanFilterValue;
  onFilterPlanChange: (val: PlanFilterValue) => void;
  filterActivityStatus: ActivityFilterValue;
  onFilterActivityStatusChange: (val: ActivityFilterValue) => void;
  sortBy: AccountSortByValue;
  onSortByChange: (val: AccountSortByValue) => void;
  filterServer: string;
  onFilterServerChange: (val: string) => void;
  filterCountry: string;
  onFilterCountryChange: (val: string) => void;
  filterSpenderTier: string;
  onFilterSpenderTierChange: (val: string) => void;
  filterToken: string;
  onFilterTokenChange: (val: string) => void;
  uniqueServers: string[];
  uniqueCountries: string[];
  onCopyPageUids: () => void;
  onResetAllFilters: () => void;
}

export function AccountsToolbar({
  totalAccountsInDb,
  effectiveTotalItems,
  itemsCount,
  summary,
  search,
  onSearchChange,
  filterPlan,
  onFilterPlanChange,
  filterActivityStatus,
  onFilterActivityStatusChange,
  sortBy,
  onSortByChange,
  filterServer,
  onFilterServerChange,
  filterCountry,
  onFilterCountryChange,
  filterSpenderTier,
  onFilterSpenderTierChange,
  filterToken,
  onFilterTokenChange,
  uniqueServers,
  uniqueCountries,
  onCopyPageUids,
  onResetAllFilters,
}: AccountsToolbarProps) {
  const activeAdvancedCount =
    (filterServer !== "ALL" ? 1 : 0) +
    (filterCountry !== "ALL" ? 1 : 0) +
    (filterSpenderTier !== "ALL" ? 1 : 0) +
    (filterToken !== "ALL" ? 1 : 0);

  const hasAnyFilter =
    search.trim().length > 0 ||
    filterPlan !== "ALL" ||
    filterActivityStatus !== "ALL" ||
    activeAdvancedCount > 0;

  return (
    <CardHeader className="pb-4 border-b border-border/50 space-y-4">
      {/* Tier 1: Full-width Title + Quick Filter Chips + Page Copy Action */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-lg sm:text-xl font-bold font-heading text-card-foreground">
              Danh Sách Tài Khoản Game
            </CardTitle>

            <button
              type="button"
              onClick={() => onFilterActivityStatusChange("ALL")}
              aria-pressed={filterActivityStatus === "ALL"}
              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer min-h-[32px] ${
                filterActivityStatus === "ALL"
                  ? "bg-primary/15 text-foreground border-primary/40"
                  : "bg-muted/60 text-muted-foreground border-border/60 hover:text-foreground"
              }`}
            >
              <span>Tất cả: </span>
              <span className="font-mono font-bold ml-1 tabular-nums">
                {effectiveTotalItems}/{totalAccountsInDb}
              </span>
            </button>

            {typeof summary?.active_keepalive_count === "number" && (
              <button
                type="button"
                onClick={() =>
                  onFilterActivityStatusChange(
                    filterActivityStatus === "ACTIVE" ? "ALL" : "ACTIVE"
                  )
                }
                aria-pressed={filterActivityStatus === "ACTIVE"}
                className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer min-h-[32px] ${
                  filterActivityStatus === "ACTIVE"
                    ? "bg-emerald-500 text-white border-emerald-500 shadow-sm"
                    : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25"
                }`}
              >
                <span>Active 7d: </span>
                <span className="font-mono font-bold ml-1 tabular-nums">
                  {summary.active_keepalive_count}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                onFilterActivityStatusChange(
                  filterActivityStatus === "DORMANT" ? "ALL" : "DORMANT"
                )
              }
              aria-pressed={filterActivityStatus === "DORMANT"}
              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer min-h-[32px] ${
                filterActivityStatus === "DORMANT"
                  ? "bg-amber-500 text-zinc-950 border-amber-500 shadow-sm"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/25"
              }`}
            >
              {typeof summary?.dormant_count === "number" ? (
                <>
                  <span>Dormant: </span>
                  <span className="font-mono font-bold ml-1 tabular-nums">
                    {summary.dormant_count}
                  </span>
                </>
              ) : (
                <span>Ngủ đông</span>
              )}
            </button>

            {typeof summary?.bot_keepalive_enforced === "boolean" && (
              <Badge variant="outline" className="text-xs font-medium py-1 px-2.5">
                {summary.bot_keepalive_enforced ? "Enforced" : "Soft Launch"}
              </Badge>
            )}
          </div>

          <CardDescription className="text-sm text-muted-foreground">
            Bật/tắt tự động săn code, điểm danh và theo dõi tổng nạp đa kênh của từng tài khoản.
          </CardDescription>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCopyPageUids}
            title="Sao chép UID trên trang hiện tại"
            className="min-h-[44px] sm:min-h-[40px] px-3 border-border/70 text-muted-foreground hover:text-foreground gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy trang ({itemsCount})</span>
          </Button>
        </div>
      </div>

      {/* Tier 2: Search + Plan Segmented + Sort + Advanced Filter Popover */}
      <div className="flex flex-col md:flex-row md:items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Tìm UID, tên, máy chủ..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="min-h-[44px] sm:min-h-[40px] w-full text-base sm:text-sm pl-9 bg-background border-border/70 focus-visible:ring-primary/25"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Plan Segmented Tabs */}
          <div className="inline-flex rounded-lg border border-border/70 p-0.5 bg-muted/50 text-xs">
            <button
              type="button"
              onClick={() => onFilterPlanChange("ALL")}
              className={`min-h-[40px] sm:min-h-[36px] px-3 rounded-md font-bold transition-colors cursor-pointer ${
                filterPlan === "ALL"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() => onFilterPlanChange("PRO")}
              className={`min-h-[40px] sm:min-h-[36px] px-3 rounded-md font-bold transition-colors cursor-pointer ${
                filterPlan === "PRO"
                  ? "bg-amber-500 text-zinc-950 shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              PRO
            </button>
            <button
              type="button"
              onClick={() => onFilterPlanChange("FREE")}
              className={`min-h-[40px] sm:min-h-[36px] px-3 rounded-md font-bold transition-colors cursor-pointer ${
                filterPlan === "FREE"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              FREE
            </button>
          </div>

          {/* Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as AccountSortByValue)}
            aria-label="Sắp xếp danh sách"
            className="min-h-[44px] sm:min-h-[40px] px-3 rounded-lg bg-background border border-border/70 text-foreground text-sm sm:text-xs font-sans focus:outline-none focus:ring-1 focus:ring-primary/30 cursor-pointer"
          >
            <option value="NEWEST">Mới nhất</option>
            <option value="LAST_ACTIVE">Hoạt động web gần nhất</option>
            <option value="MOST_SPENT">Nạp cao nhất</option>
            <option value="SPENT_30D">Nạp 30 ngày qua</option>
            <option value="PRO_FIRST">PRO trước</option>
            <option value="NAME">Tên A-Z</option>
            <option value="SERVER">Máy chủ</option>
          </select>

          {/* Advanced Filters Popover */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={`min-h-[44px] sm:min-h-[40px] px-3 border-border/70 gap-1.5 text-xs font-semibold cursor-pointer ${
                  activeAdvancedCount > 0
                    ? "border-primary/50 bg-primary/10 text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Bộ lọc nâng cao</span>
                {activeAdvancedCount > 0 && (
                  <span className="inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground px-1.5 py-0.5 text-xs font-bold leading-none font-mono">
                    {activeAdvancedCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-[calc(100vw-24px)] sm:w-80 space-y-3 p-4 bg-popover border-border"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold font-heading text-foreground">
                  Bộ lọc nâng cao
                </h4>
                {hasAnyFilter && (
                  <button
                    type="button"
                    onClick={onResetAllFilters}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Đặt lại</span>
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {uniqueServers.length > 0 && (
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      Máy chủ
                    </label>
                    <select
                      value={filterServer}
                      onChange={(e) => onFilterServerChange(e.target.value)}
                      aria-label="Lọc theo máy chủ"
                      className="min-h-[44px] sm:min-h-[38px] w-full px-2.5 rounded-lg bg-background border border-border text-foreground text-sm sm:text-xs font-sans cursor-pointer"
                    >
                      <option value="ALL">Mọi máy chủ</option>
                      {uniqueServers.map((s) => (
                        <option key={s} value={s}>
                          {formatServerCode(s)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Quốc gia
                  </label>
                  <select
                    value={filterCountry}
                    onChange={(e) => onFilterCountryChange(e.target.value)}
                    aria-label="Lọc theo quốc gia"
                    className="min-h-[44px] sm:min-h-[38px] w-full px-2.5 rounded-lg bg-background border border-border text-foreground text-sm sm:text-xs font-sans cursor-pointer"
                  >
                    <option value="ALL">Mọi quốc gia</option>
                    {uniqueCountries.map((c) => (
                      <option key={c} value={c}>
                        Quốc gia: {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Hạng nạp
                  </label>
                  <select
                    value={filterSpenderTier}
                    onChange={(e) => onFilterSpenderTierChange(e.target.value)}
                    aria-label="Lọc theo hạng nạp"
                    className="min-h-[44px] sm:min-h-[38px] w-full px-2.5 rounded-lg bg-background border border-border text-foreground text-sm sm:text-xs font-sans cursor-pointer"
                  >
                    <option value="ALL">Mọi hạng nạp</option>
                    <option value="MEGA_WHALE">Mega Whale</option>
                    <option value="WHALE">Whale</option>
                    <option value="DOLPHIN">Dolphin</option>
                    <option value="PAYER">Payer</option>
                    <option value="F2P">F2P (Chưa nạp)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Trạng thái Token
                  </label>
                  <select
                    value={filterToken}
                    onChange={(e) => onFilterTokenChange(e.target.value)}
                    aria-label="Lọc theo trạng thái token"
                    className="min-h-[44px] sm:min-h-[38px] w-full px-2.5 rounded-lg bg-background border border-border text-foreground text-sm sm:text-xs font-sans cursor-pointer"
                  >
                    <option value="ALL">Mọi Token</option>
                    <option value="HEALTHY">Token Hợp Lệ (Sẵn sàng)</option>
                    <option value="EXPIRED">Token Hết Hạn</option>
                  </select>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {hasAnyFilter && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetAllFilters}
              className="min-h-[44px] sm:min-h-[40px] px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground gap-1 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Xóa lọc</span>
            </Button>
          )}
        </div>
      </div>
    </CardHeader>
  );
}
