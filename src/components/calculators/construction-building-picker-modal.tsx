"use client";

import React from "react";
import { Search, X } from "lucide-react";
import { GameAssetFrame } from "@/components/guides/media/game-asset-frame";
import { cn } from "@/lib/utils";
import type { CalculatorLocale } from "@/content/calculators/types";
import {
  CONSTRUCTION_BUILDINGS,
  CONSTRUCTION_GROUP_META,
  type ConstructionBuildingGroupKey,
  type ConstructionBuildingScope,
} from "@/content/calculators/construction-data";
import { CALC_MD3 } from "./calculator-md3-primitives";

export interface ConstructionBuildingPickerModalProps {
  readonly isOpen: boolean;
  readonly activeBuildingId: number;
  readonly locale: CalculatorLocale;
  readonly search: string;
  readonly groupTab: "all" | ConstructionBuildingGroupKey;
  readonly scopeFilter?: ConstructionBuildingScope;
  readonly onSearchChange: (value: string) => void;
  readonly onGroupTabChange: (tab: "all" | ConstructionBuildingGroupKey) => void;
  readonly onSelectBuilding: (buildingId: number) => void;
  readonly onClose: () => void;
}

export function ConstructionBuildingPickerModal({
  isOpen,
  activeBuildingId,
  locale,
  search,
  groupTab,
  scopeFilter,
  onSearchChange,
  onGroupTabChange,
  onSelectBuilding,
  onClose,
}: ConstructionBuildingPickerModalProps): React.JSX.Element | null {
  const isVi = locale === "vi";

  const scopedBuildings = React.useMemo(
    () =>
      scopeFilter
        ? CONSTRUCTION_BUILDINGS.filter((b) => b.scope === scopeFilter)
        : CONSTRUCTION_BUILDINGS,
    [scopeFilter]
  );

  const tabCounts = React.useMemo(() => {
    let core = 0;
    let military = 0;
    let economy = 0;
    for (const b of scopedBuildings) {
      if (b.group === "core") core += 1;
      else if (b.group === "military") military += 1;
      else if (b.group === "economy") economy += 1;
    }
    return {
      all: scopedBuildings.length,
      core,
      military,
      economy,
    };
  }, [scopedBuildings]);

  const filteredBuildings = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedBuildings.filter((b) => {
      if (groupTab !== "all" && b.group !== groupTab) return false;
      if (!q) return true;
      return (
        b.name.vi.toLowerCase().includes(q) ||
        b.name.en.toLowerCase().includes(q) ||
        String(b.id).includes(q)
      );
    });
  }, [scopedBuildings, groupTab, search]);

  if (!isOpen) {
    return null;
  }

  const tabs: readonly {
    readonly key: "all" | ConstructionBuildingGroupKey;
    readonly label: string;
  }[] = [
    {
      key: "all",
      label: isVi ? `Tất cả (${tabCounts.all})` : `All (${tabCounts.all})`,
    },
    {
      key: "core",
      label: isVi ? `Trụ cột (${tabCounts.core})` : `Core (${tabCounts.core})`,
    },
    {
      key: "military",
      label: isVi
        ? `Quân sự & HH (${tabCounts.military})`
        : `Military (${tabCounts.military})`,
    },
    {
      key: "economy",
      label: isVi
        ? `Kinh tế & Mỏ (${tabCounts.economy})`
        : `Economy (${tabCounts.economy})`,
    },
  ];

  return (
    <div
      data-md3-overlay="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={cn(
          CALC_MD3.overlayCard,
          "w-full max-w-3xl max-h-[85vh] flex flex-col gap-3.5 overflow-hidden"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
          <div>
            <h3 className="text-base sm:text-lg font-heading font-black text-foreground">
              {isVi
                ? `Chọn Công Trình Thành Chính (${scopedBuildings.length} Công Trình)`
                : `Select Main City Building (${scopedBuildings.length} Buildings)`}
            </h3>
            <p className="text-xs font-sans text-muted-foreground">
              {isVi
                ? "Dữ liệu trích xuất trực tiếp từ bảng citybuilding & citybuilding_lvup_new"
                : "Authentic stats and costs from citybuilding & citybuilding_lvup_new"}
            </p>
          </div>
          <button
            type="button"
            aria-label={isVi ? "Đóng bảng chọn" : "Close picker"}
            onClick={onClose}
            className={cn(
              CALC_MD3.iconButton,
              "bg-muted/60 text-foreground hover:bg-muted"
            )}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Search & Group Filter Tabs */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              placeholder={
                isVi
                  ? "Tìm tên công trình (VD: Pháo Đài, Sảnh Lãnh Chúa, Trang Trại)..."
                  : "Search building name (e.g. Castle, Lord Hall, Ranch)..."
              }
              onChange={(e) => onSearchChange(e.target.value)}
              className="h-11 min-h-[44px] w-full rounded-xl bg-muted/50 pl-9 pr-3 text-base font-sans text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => onGroupTabChange(tab.key)}
                className={cn(
                  "inline-flex min-h-[44px] items-center rounded-xl px-3 text-xs font-sans font-bold transition-colors cursor-pointer",
                  groupTab === tab.key
                    ? "bg-amber-500 text-slate-950"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Grid of Scoped Buildings */}
        <div className="grid grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBuildings.map((b) => {
            const isSelected = activeBuildingId === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBuilding(b.id)}
                className={cn(
                  CALC_MD3.tonalTile,
                  "flex items-center gap-3 p-3 text-left min-h-[68px]",
                  isSelected ? CALC_MD3.tileSelected : ""
                )}
              >
                <GameAssetFrame
                  src={b.icon}
                  alt={b.name[locale]}
                  rarity={b.maxLevel > 40 ? "mythic" : "legendary"}
                  size="md"
                  shape="item"
                  showFactionBadge={false}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-heading font-bold text-foreground">
                      {b.name[locale]}
                    </span>
                    {b.serverNote ? (
                      <span
                        className={cn(
                          "shrink-0 rounded-md px-1.5 py-0.5 text-xs font-sans font-bold",
                          b.serverNote === "new"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                        )}
                      >
                        {b.serverNote === "new"
                          ? isVi
                            ? "Server Mới"
                            : "New Server"
                          : isVi
                          ? "Server Cũ"
                          : "Old Server"}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs font-sans text-muted-foreground">
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      Max Lv.{b.maxLevel}
                    </span>
                    <span>•</span>
                    <span className="truncate">
                      {CONSTRUCTION_GROUP_META[b.group].badge[locale]}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
