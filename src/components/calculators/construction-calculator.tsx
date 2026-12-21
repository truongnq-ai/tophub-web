"use client";

import React from "react";
import { GameAssetFrame } from "@/components/guides/media/game-asset-frame";
import {
  Hammer,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  CalculatorCategory,
  CalculatorLocale,
  CalculatorToolItem,
  CalculatorZone,
} from "@/content/calculators/types";
import {
  CONSTRUCTION_BUILDINGS,
  CONSTRUCTION_RESOURCE_META,
  DEFAULT_ALLIANCE_HELP_COUNT,
  DEFAULT_CONSTRUCTION_GLOBAL_BUFFS,
  DEFAULT_CONSTRUCTION_QUEUES,
  DIAMOND_ICON_PATH,
  PRESET_EXTRA_QUEUE_BUILDINGS,
  aggregateConstructionQueues,
  computeQueueUpgradePlan,
  findBuildingById,
  formatBuildDuration,
  formatGameResourceCompact,
  type ConstructionBuildingGroupKey,
  type ConstructionGlobalBuffs,
  type ConstructionQueueState,
} from "@/content/calculators/construction-data";
import {
  CALC_MD3,
  CalculatorToolHeader,
} from "./calculator-md3-primitives";
import { CalculatorInfoPopover } from "./calculator-info-popover";
import { ConstructionBuildingPickerModal } from "./construction-building-picker-modal";
import { ConstructionGlobalBuffsCard } from "./construction-global-buffs-card";
import { ConstructionQueueCard } from "./construction-queue-card";

export interface ConstructionCalculatorProps {
  readonly zone?: CalculatorZone;
  readonly category?: CalculatorCategory;
  readonly group?: CalculatorCategory;
  readonly tool: CalculatorToolItem;
  readonly locale?: CalculatorLocale;
}

const MIN_QUEUES = 1;
const MAX_QUEUES = 6;

export function ConstructionCalculator({
  tool,
  locale = "vi",
}: ConstructionCalculatorProps): React.JSX.Element {
  const isVi = locale === "vi";

  const [buffs, setBuffs] = React.useState<ConstructionGlobalBuffs>(
    DEFAULT_CONSTRUCTION_GLOBAL_BUFFS
  );
  const activeHelpCount = buffs.helpCount ?? DEFAULT_ALLIANCE_HELP_COUNT;
  const [queues, setQueues] = React.useState<readonly ConstructionQueueState[]>(
    DEFAULT_CONSTRUCTION_QUEUES
  );

  // Building Picker Modal state (stores queueId currently selecting a building)
  const [activePickerQueueId, setActivePickerQueueId] = React.useState<string | null>(
    null
  );
  const [pickerGroupTab, setPickerGroupTab] = React.useState<
    "all" | ConstructionBuildingGroupKey
  >("all");
  const [pickerSearch, setPickerSearch] = React.useState<string>("");

  const queuePlans = React.useMemo(
    () => queues.map((q) => computeQueueUpgradePlan(q, buffs)),
    [queues, buffs]
  );

  const globalSummary = React.useMemo(
    () => aggregateConstructionQueues(queuePlans),
    [queuePlans]
  );

  const handleResetAll = (): void => {
    setBuffs(DEFAULT_CONSTRUCTION_GLOBAL_BUFFS);
    setQueues(DEFAULT_CONSTRUCTION_QUEUES);
    setActivePickerQueueId(null);
  };

  const handleAddQueue = (): void => {
    setQueues((prev) => {
      if (prev.length >= MAX_QUEUES) return prev;
      const nextIndex = prev.length;
      const usedIds = new Set(prev.map((q) => q.buildingId));
      const candidateBuildingId =
        PRESET_EXTRA_QUEUE_BUILDINGS.find((id) => !usedIds.has(id)) ??
        CONSTRUCTION_BUILDINGS.find((b) => !usedIds.has(b.id))?.id ??
        117;
      const newQueue: ConstructionQueueState = {
        queueId: `queue-${Date.now()}-${nextIndex + 1}`,
        buildingId: candidateBuildingId,
        fromLevel: 33,
        toLevel: 34,
        multiplyBrillianceSubSteps: true,
        useNewServerPrerequisites: false,
      };
      return [...prev, newQueue];
    });
  };

  const handleRemoveQueue = (targetQueueId?: string): void => {
    setQueues((prev) => {
      if (prev.length <= MIN_QUEUES) return prev;
      if (targetQueueId) {
        return prev.filter((q) => q.queueId !== targetQueueId);
      }
      return prev.slice(0, prev.length - 1);
    });
  };

  const handleUpdateQueue = (
    queueId: string,
    updater: (prev: ConstructionQueueState) => ConstructionQueueState
  ): void => {
    setQueues((prev) =>
      prev.map((q) => (q.queueId === queueId ? updater(q) : q))
    );
  };

  const handleJumpToPrerequisite = (
    sourceQueueIndex: number,
    prereqBuildingId: number,
    requiredLevel: number
  ): void => {
    const targetMaxLevel = findBuildingById(prereqBuildingId)?.maxLevel ?? 80;
    const safeTargetLv = Math.min(targetMaxLevel, Math.max(2, requiredLevel));
    const safeFromLv = Math.max(1, safeTargetLv - 1);

    setQueues((prev) => {
      // Check if another queue already has this prerequisite building
      const existingIdx = prev.findIndex((q) => q.buildingId === prereqBuildingId);
      if (existingIdx !== -1) {
        return prev.map((q, idx) =>
          idx === existingIdx
            ? { ...q, fromLevel: safeFromLv, toLevel: safeTargetLv }
            : q
        );
      }
      // Otherwise update the next queue if available, or add a new queue if < MAX_QUEUES
      const nextIdx = sourceQueueIndex + 1;
      if (nextIdx < prev.length) {
        return prev.map((q, idx) =>
          idx === nextIdx
            ? {
                ...q,
                buildingId: prereqBuildingId,
                fromLevel: safeFromLv,
                toLevel: safeTargetLv,
              }
            : q
        );
      }
      if (prev.length < MAX_QUEUES) {
        return [
          ...prev,
          {
            queueId: `queue-${Date.now()}-${prev.length + 1}`,
            buildingId: prereqBuildingId,
            fromLevel: safeFromLv,
            toLevel: safeTargetLv,
            multiplyBrillianceSubSteps: true,
            useNewServerPrerequisites: false,
          },
        ];
      }
      // Fallback: update current queue
      return prev.map((q, idx) =>
        idx === sourceQueueIndex
          ? {
              ...q,
              buildingId: prereqBuildingId,
              fromLevel: safeFromLv,
              toLevel: safeTargetLv,
            }
          : q
      );
    });
  };

  const activePickerQueue = React.useMemo(
    () => queues.find((q) => q.queueId === activePickerQueueId) ?? null,
    [queues, activePickerQueueId]
  );

  const handleSelectPickerBuilding = (buildingId: number): void => {
    if (!activePickerQueue) return;
    const selectedBuilding = findBuildingById(buildingId);
    if (!selectedBuilding) return;
    handleUpdateQueue(activePickerQueue.queueId, (prev) => {
      const clampedFrom = Math.min(prev.fromLevel, selectedBuilding.maxLevel - 1);
      const clampedTo = Math.min(
        Math.max(clampedFrom + 1, prev.toLevel),
        selectedBuilding.maxLevel
      );
      return {
        ...prev,
        buildingId,
        fromLevel: clampedFrom,
        toLevel: clampedTo,
      };
    });
    setActivePickerQueueId(null);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <CalculatorToolHeader
        code={tool.code}
        title={isVi ? "Xây dựng" : "Construction"}
        actions={
          <>
            <CalculatorInfoPopover
              title={
                isVi
                  ? `Cơ Chế Thời Gian, Tài Nguyên & Bảng Tra Cứu ${CONSTRUCTION_BUILDINGS.length} Công Trình`
                  : `Construction Time, Resource Formulas & ${CONSTRUCTION_BUILDINGS.length}-Building Reference`
              }
              locale={locale}
              triggerLabel={isVi ? "Bảng tra cứu" : "Reference Guide"}
            >
              <div className="space-y-4 text-sm font-sans leading-relaxed">
                <div className="rounded-xl bg-muted/50 p-3.5 space-y-2">
                  <p className="font-heading font-bold text-foreground">
                    {isVi
                      ? "1. Công thức tính Thời Gian Thực Tế & Kim Cương Mua Đứt (Chuẩn Meta.bytes)"
                      : "1. Effective Build Duration & Instant Diamond Formula (Meta.bytes Verified)"}
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                    <li>
                      {isVi
                        ? "Thời gian sau tăng tốc = floor( Thời gian ban đầu / (1 + Bonus tốc độ % / 100) )."
                        : "Speed-adjusted time = floor( Base Build Time / (1 + Speed Bonus % / 100) )."}
                    </li>
                    <li>
                      {isVi
                        ? "Thời gian thực tế mỗi cấp = max( 0, Thời gian sau tăng tốc - (Thời gian miễn phí + Đặc quyền XD miễn phí) × 60 )."
                        : "Effective time per step = max( 0, Speed-adjusted time - (Free Minutes + Privilege Minutes) × 60 )."}
                    </li>
                    <li>
                      {isVi
                        ? "Kim Cương Nâng Cấp Ngay = ceil( Thời gian thực tế (giây) / 3 ) (tương đương 20 Kim Cương / phút)."
                        : "Instant Upgrade Diamonds = ceil( Effective Seconds / 3 ) (20 Diamonds per minute)."}
                    </li>
                    <li>
                      {isVi
                        ? "Thời gian sau trợ giúp mỗi bậc = giảm lũy tiến N lượt, mỗi lượt giảm max( 60 giây, floor(1% × Thời gian hiện tại) )."
                        : "Time after Alliance Help per step = compounded over N helps, each reducing max( 60s, floor(1% × current remaining time) )."}
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl bg-muted/50 p-3.5 space-y-2">
                  <p className="font-heading font-bold text-foreground">
                    {isVi
                      ? "2. Cơ chế Cấp Huy Hoàng (Lv.41–80 / Brilliance 1–8)"
                      : "2. Brilliance Tiers (Lv.41-80 / Brilliance 1-8)"}
                  </p>
                  <p className="text-muted-foreground">
                    {isVi
                      ? "Từ cấp 40 trở lên, mỗi cấp công trình được chia thành 5 bậc nhỏ (0/5 ➔ 5/5) trong bảng citybuilding_lvup_new và tiêu thụ Tinh Chất Rồng (Dragon Essence). Công cụ tự động nhân ×5 bậc nhỏ khi lập kế hoạch tổng và cho phép bật/tắt linh hoạt trên thanh kéo."
                      : "Above Lv.40, each building level consists of 5 sub-steps (0/5 -> 5/5) in citybuilding_lvup_new and requires Dragon Essence. The planner automatically accounts for all 5 sub-steps and lets you toggle 1x/5x on the slider."}
                  </p>
                </div>
              </div>
            </CalculatorInfoPopover>

            <button
              type="button"
              onClick={handleResetAll}
              className={cn(
                CALC_MD3.chipButton,
                "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{isVi ? "Đặt lại" : "Reset"}</span>
            </button>
          </>
        }
      />

      {/* Section 1: Global Time Buffs (Popup i) */}
      <ConstructionGlobalBuffsCard
        buffs={buffs}
        locale={locale}
        onChangeBuffs={setBuffs}
      />

      {/* Section 2: Queue Count Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950 font-mono text-sm font-black shadow-sm">
            {queues.length}
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-heading font-black text-foreground">
              {isVi
                ? `Danh Sách Đội Xây Dựng (${queues.length}/${MAX_QUEUES} Đội Xây)`
                : `Active Construction Queues (${queues.length}/${MAX_QUEUES} Queues)`}
            </h2>
            <p className="text-xs font-sans text-muted-foreground">
              {isVi
                ? "Mỗi đội xây là 1 khối nằm ngang gồm 4 cột thông tin và thanh kéo cấp độ bên dưới Cột 2–3–4"
                : "Each queue is a full-width horizontal block with 4 columns and a level slider under Columns 2-3-4"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="remove-construction-queue-btn"
            disabled={queues.length <= MIN_QUEUES}
            onClick={() => handleRemoveQueue()}
            className={cn(
              CALC_MD3.chipButton,
              "bg-muted/70 text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
            )}
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
            <span>{isVi ? "Giảm đội xây" : "Remove Queue"}</span>
          </button>

          <button
            type="button"
            data-testid="add-construction-queue-btn"
            disabled={queues.length >= MAX_QUEUES}
            onClick={handleAddQueue}
            className={cn(
              CALC_MD3.chipButton,
              "bg-amber-500 text-slate-950 font-bold shadow-sm hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed"
            )}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>
              {isVi
                ? `Thêm đội xây (${queues.length}/${MAX_QUEUES})`
                : `Add Queue (${queues.length}/${MAX_QUEUES})`}
            </span>
          </button>
        </div>
      </div>

      {/* Section 3: Horizontal Full-Width Construction Queue Cards */}
      <div className="space-y-4">
        {queuePlans.map((plan, idx) => (
          <ConstructionQueueCard
            key={plan.queueId}
            queue={queues[idx]!}
            queueIndex={idx}
            plan={plan}
            locale={locale}
            helpCount={activeHelpCount}
            costReductionPct={buffs.costReductionPct}
            totalBuildingsCount={CONSTRUCTION_BUILDINGS.length}
            canRemove={queues.length > MIN_QUEUES}
            onOpenPicker={(queueId) => {
              setActivePickerQueueId(queueId);
              setPickerSearch("");
            }}
            onUpdateQueue={handleUpdateQueue}
            onRemoveQueue={(queueId) => handleRemoveQueue(queueId)}
            onJumpToPrerequisite={handleJumpToPrerequisite}
          />
        ))}
      </div>

      {/* Section 4: Global Multi-Queue Summary Bar */}
      <section
        data-testid="construction-global-summary"
        className={cn(CALC_MD3.surfaceCard, "space-y-3.5")}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
          <div className="flex items-center gap-2">
            <Sparkles
              className="h-5 w-5 text-amber-500"
              aria-hidden="true"
            />
            <h2 className={CALC_MD3.sectionTitle}>
              {isVi
                ? `Tổng Hợp Kế Hoạch Xây Dựng (${globalSummary.queueCount} Đội Xây)`
                : `Total Multi-Queue Construction Plan (${globalSummary.queueCount} Queues)`}
            </h2>
          </div>
          <span className="text-xs font-sans font-semibold text-muted-foreground">
            {isVi
              ? "Cộng gộp tài nguyên, Uy Thế và đối chiếu thời gian chạy song song"
              : "Aggregates resources, Power gained, and parallel vs sequential build time"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* 1. Total Timber & Stone */}
          <div
            className={cn(
              CALC_MD3.tonalGroup,
              "space-y-2 bg-slate-50/90 dark:bg-slate-800/50 ring-1 ring-slate-200/80 dark:ring-slate-700/60"
            )}
          >
            <div className="text-xs font-sans font-bold uppercase tracking-wide text-muted-foreground">
              {isVi ? "Tổng Gỗ & Đá Cần" : "Total Timber & Stone"}
            </div>
            {(["timber", "stone"] as const).map((key) => {
              const metaRes = CONSTRUCTION_RESOURCE_META[key];
              const totalReq = globalSummary.totalDiscountedCosts[key];
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <GameAssetFrame
                      src={metaRes.icon}
                      alt={metaRes.label[locale]}
                      rarity="rare"
                      size="xs"
                      shape="item"
                      showFactionBadge={false}
                    />
                    <span className="font-sans font-semibold text-foreground">
                      {metaRes.label[locale]}:
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-black tabular-nums text-foreground">
                      {formatGameResourceCompact(totalReq)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 2. Total Ruby & Dragon Essence */}
          <div
            className={cn(
              CALC_MD3.tonalGroup,
              "space-y-2 bg-slate-50/90 dark:bg-slate-800/50 ring-1 ring-slate-200/80 dark:ring-slate-700/60"
            )}
          >
            <div className="text-xs font-sans font-bold uppercase tracking-wide text-muted-foreground">
              {isVi ? "Tổng Ruby & Tinh Chất Rồng" : "Total Ruby & Essence"}
            </div>
            {(["ruby", "dragonEssence"] as const).map((key) => {
              const metaRes = CONSTRUCTION_RESOURCE_META[key];
              const totalReq = globalSummary.totalDiscountedCosts[key];
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <GameAssetFrame
                      src={metaRes.icon}
                      alt={metaRes.label[locale]}
                      rarity={key === "dragonEssence" ? "legendary" : "rare"}
                      size="xs"
                      shape="item"
                      showFactionBadge={false}
                    />
                    <span className="font-sans font-semibold text-foreground">
                      {metaRes.label[locale]}:
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-black tabular-nums text-foreground">
                      {formatGameResourceCompact(totalReq)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 3. Total Power & Instant Diamonds */}
          <div
            className={cn(
              CALC_MD3.tonalGroup,
              "space-y-2 bg-slate-50/90 dark:bg-slate-800/50 ring-1 ring-slate-200/80 dark:ring-slate-700/60"
            )}
          >
            <div className="text-xs font-sans font-bold uppercase tracking-wide text-muted-foreground">
              {isVi ? "Tổng Uy Thế & Kim Cương" : "Total Power & Diamonds"}
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-sans font-semibold text-muted-foreground">
                {isVi ? "Uy Thế tăng thêm:" : "Total Power Gain:"}
              </span>
              <span className="font-mono font-black tabular-nums text-emerald-600 dark:text-emerald-400">
                +{globalSummary.totalDeltaFightforce.toLocaleString("en-US")}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-sans font-semibold text-muted-foreground">
                {isVi ? "Tổng KC nâng ngay:" : "Total Instant Diamonds:"}
              </span>
              <span className="inline-flex items-center gap-1 font-mono font-black tabular-nums text-sky-600 dark:text-sky-400">
                <GameAssetFrame
                  src={DIAMOND_ICON_PATH}
                  alt="Diamond"
                  rarity="legendary"
                  size="xs"
                  shape="item"
                  showFactionBadge={false}
                />
                {globalSummary.totalInstantDiamonds.toLocaleString("en-US")}
              </span>
            </div>
          </div>

          {/* 4. Parallel Time vs Total Speedup Time */}
          <div
            className={cn(
              CALC_MD3.tonalGroup,
              "space-y-2 bg-slate-50/90 dark:bg-slate-800/50 ring-1 ring-slate-200/80 dark:ring-slate-700/60"
            )}
          >
            <div className="text-xs font-sans font-bold uppercase tracking-wide text-muted-foreground">
              {isVi ? "Thời Gian Hoàn Tất" : "Completion Timeline"}
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-sans font-semibold text-muted-foreground">
                {isVi ? "Chạy song song (Max):" : "Parallel Time (Max):"}
              </span>
              <span className="font-sans font-black tabular-nums text-foreground">
                {formatBuildDuration(globalSummary.parallelTimeSeconds, locale)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-sans font-semibold text-muted-foreground">
                {isVi ? "Tổng Tăng Tốc (Sum):" : "Total Speedups (Sum):"}
              </span>
              <span className="font-sans font-black tabular-nums text-amber-600 dark:text-amber-400">
                {formatBuildDuration(
                  globalSummary.totalSpeedupTimeSeconds,
                  locale
                )}
              </span>
            </div>
          </div>
        </div>

        {globalSummary.totalExtraCosts.length > 0 ? (
          <div
            className={cn(
              CALC_MD3.tonalGroup,
              "space-y-2 bg-slate-50/90 dark:bg-slate-800/50 ring-1 ring-slate-200/80 dark:ring-slate-700/60"
            )}
          >
            <div className="text-xs font-sans font-bold uppercase tracking-wide text-muted-foreground">
              {isVi
                ? "Tổng Vật Phẩm Đặc Biệt Cần"
                : "Total Special Materials Required"}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {globalSummary.totalExtraCosts.map((extra) => (
                <div
                  key={extra.itemId}
                  className="flex items-center gap-2 text-sm"
                >
                  <GameAssetFrame
                    src={extra.icon}
                    alt={extra.label[locale]}
                    rarity="mythic"
                    size="xs"
                    shape="item"
                    showFactionBadge={false}
                  />
                  <span className="font-sans font-semibold text-foreground">
                    {extra.label[locale]}:
                  </span>
                  <span className="font-mono font-black tabular-nums text-foreground">
                    {formatGameResourceCompact(extra.required)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <ConstructionBuildingPickerModal
        isOpen={Boolean(activePickerQueue)}
        activeBuildingId={activePickerQueue?.buildingId ?? 117}
        locale={locale}
        search={pickerSearch}
        groupTab={pickerGroupTab}
        scopeFilter="permanent"
        onSearchChange={setPickerSearch}
        onGroupTabChange={setPickerGroupTab}
        onSelectBuilding={handleSelectPickerBuilding}
        onClose={() => setActivePickerQueueId(null)}
      />
    </div>
  );
}
