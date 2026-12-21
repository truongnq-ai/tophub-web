"use client";

import React from "react";
import {
  CheckCircle2,
  Clock,
  Hammer,
  Handshake,
  Layers,
  TrendingUp,
  X,
} from "lucide-react";
import { GameAssetFrame } from "@/components/guides/media/game-asset-frame";
import { cn } from "@/lib/utils";
import type { CalculatorLocale } from "@/content/calculators/types";
import {
  CONSTRUCTION_GROUP_META,
  DIAMOND_ICON_PATH,
  formatAttributeValue,
  formatBuildDuration,
  formatBuildingLevelBadge,
  formatGameResourceCompact,
  type ConstructionQueuePlan,
  type ConstructionQueueState,
} from "@/content/calculators/construction-data";
import { CALC_MD3 } from "./calculator-md3-primitives";
import { ConstructionLevelSelector } from "./construction-level-selector";

export interface ConstructionQueueCardProps {
  readonly queue: ConstructionQueueState;
  readonly queueIndex: number;
  readonly plan: ConstructionQueuePlan;
  readonly locale: CalculatorLocale;
  readonly helpCount: number;
  readonly costReductionPct: number;
  readonly totalBuildingsCount: number;
  readonly canRemove: boolean;
  readonly onOpenPicker: (queueId: string) => void;
  readonly onUpdateQueue: (
    queueId: string,
    updater: (prev: ConstructionQueueState) => ConstructionQueueState
  ) => void;
  readonly onRemoveQueue: (queueId: string) => void;
  readonly onJumpToPrerequisite: (
    sourceQueueIndex: number,
    prereqBuildingId: number,
    requiredLevel: number
  ) => void;
}

export function ConstructionQueueCard({
  queue,
  queueIndex,
  plan,
  locale,
  helpCount,
  costReductionPct,
  totalBuildingsCount,
  canRemove,
  onOpenPicker,
  onUpdateQueue,
  onRemoveQueue,
  onJumpToPrerequisite,
}: ConstructionQueueCardProps): React.JSX.Element {
  const isVi = locale === "vi";
  const groupInfo = CONSTRUCTION_GROUP_META[plan.building.group];
  const isCastle = plan.building.id === 117;

  return (
    <section
      data-testid="construction-queue-card"
      className={cn(CALC_MD3.surfaceCard, "space-y-3.5")}
    >
      {/* Queue Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-sans font-black text-amber-700 dark:text-amber-300">
            <Hammer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isVi ? `ĐỘI XÂY #${queueIndex + 1}` : `QUEUE #${queueIndex + 1}`}
            </span>
          </span>
          <span className="text-sm font-heading font-bold text-foreground">
            {plan.building.name[locale]}
          </span>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-sans font-semibold text-muted-foreground">
            {groupInfo.badge[locale]}
          </span>
          {plan.building.serverNote ? (
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-xs font-sans font-bold",
                plan.building.serverNote === "new"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-sky-500/15 text-sky-700 dark:text-sky-300"
              )}
            >
              {plan.building.serverNote === "new"
                ? isVi
                  ? "Server Mới"
                  : "New Server"
                : isVi
                ? "Server Cũ"
                : "Old Server"}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {isCastle ? (
            <button
              type="button"
              onClick={() =>
                onUpdateQueue(plan.queueId, (prev) => ({
                  ...prev,
                  useNewServerPrerequisites: !prev.useNewServerPrerequisites,
                }))
              }
              className="inline-flex min-h-[44px] items-center rounded-xl bg-muted/60 px-3 text-xs font-sans font-semibold text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              {queue.useNewServerPrerequisites
                ? isVi
                  ? "Điều kiện: Server Mới (Tường Thành)"
                  : "Prereq: New Server (City Wall)"
                : isVi
                ? "Điều kiện: Chuẩn (Hội Thương Nhân)"
                : "Prereq: Standard (Guild)"}
            </button>
          ) : null}

          {canRemove ? (
            <button
              type="button"
              aria-label={
                isVi
                  ? `Xóa Đội Xây #${queueIndex + 1}`
                  : `Remove Queue #${queueIndex + 1}`
              }
              onClick={() => onRemoveQueue(plan.queueId)}
              className={cn(
                CALC_MD3.iconButton,
                "bg-muted/50 text-muted-foreground hover:bg-red-500/15 hover:text-red-500"
              )}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* 4-Column Desktop Grid + Bottom Slider under Columns 2-3-4 */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-6 lg:grid-cols-12">
        {/* CỘT 1: Avatar & Thông tin về công trình */}
        <div
          className={cn(
            CALC_MD3.tonalGroup,
            "flex flex-col justify-between gap-3 md:col-span-6 lg:col-span-3 lg:row-span-2 bg-slate-50/90 dark:bg-slate-800/50 ring-1 ring-slate-200/80 dark:ring-slate-700/60"
          )}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-sans font-bold uppercase tracking-wide text-muted-foreground">
                {isVi ? "Công trình" : "Building"}
              </span>
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-sans font-bold text-amber-700 dark:text-amber-300">
                Max Lv.{plan.building.maxLevel}
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="relative inline-flex shrink-0 items-center justify-center">
                <GameAssetFrame
                  src={plan.building.icon}
                  alt={plan.building.name[locale]}
                  rarity={plan.toLevel > 40 ? "mythic" : "legendary"}
                  size="xl"
                  shape="item"
                />
                <span className="absolute -bottom-1.5 inset-x-1.5 z-20 rounded-md bg-slate-900/90 px-1.5 py-0.5 text-center font-mono text-xs font-black text-amber-300">
                  Lv.{plan.fromLevel}
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="text-base sm:text-lg font-heading font-black text-foreground leading-snug">
                  {plan.building.name[locale]}
                </h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-lg bg-emerald-500/15 px-2.5 py-0.5 text-xs font-sans font-black text-emerald-700 dark:text-emerald-300">
                    {formatBuildingLevelBadge(plan.fromLevel, locale)} ➔{" "}
                    {formatBuildingLevelBadge(plan.toLevel, locale)}
                  </span>
                </div>
                <p className="text-xs font-sans text-muted-foreground line-clamp-2">
                  {plan.building.description[locale]}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid={`queue-${queueIndex + 1}-change-building-btn`}
            onClick={() => onOpenPicker(plan.queueId)}
            className={cn(
              CALC_MD3.chipButton,
              "w-full bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:text-amber-300 font-bold"
            )}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>
              {isVi
                ? `Đổi công trình (${totalBuildingsCount} Công trình)`
                : `Switch Building (${totalBuildingsCount} Buildings)`}
            </span>
          </button>
        </div>

        {/* CỘT 2: Uy Thế & Thuộc Tính */}
        <div
          className={cn(
            CALC_MD3.tonalGroup,
            "flex flex-col gap-2.5 md:col-span-2 lg:col-span-3 bg-slate-50/90 dark:bg-slate-800/50 ring-1 ring-slate-200/80 dark:ring-slate-700/60"
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-sans font-bold uppercase tracking-wide text-muted-foreground">
              {isVi ? "Uy Thế & Thuộc Tính" : "Power & Attributes"}
            </span>
            <TrendingUp
              className="h-4 w-4 text-emerald-500"
              aria-hidden="true"
            />
          </div>

          <div className="rounded-xl bg-card p-3 ring-1 ring-slate-200/70 dark:ring-slate-700/60">
            <div className="text-xs font-sans font-semibold text-muted-foreground">
              {isVi ? "Uy Thế" : "Power (Might)"}
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
              <span className="font-mono text-lg font-black tabular-nums text-amber-900 dark:text-amber-200">
                {plan.currentFightforce.toLocaleString("en-US")}
              </span>
              {plan.deltaFightforce > 0 ? (
                <span className="font-mono text-base font-black tabular-nums text-emerald-600 dark:text-emerald-400">
                  +{plan.deltaFightforce.toLocaleString("en-US")}
                </span>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            {plan.attributeGains.length > 0 ? (
              plan.attributeGains.map((attr) => (
                <div
                  key={attr.attrId}
                  className="rounded-xl bg-card p-3 ring-1 ring-slate-200/70 dark:ring-slate-700/60"
                >
                  <div className="text-xs font-sans font-semibold text-muted-foreground leading-snug">
                    {attr.label[locale]}
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                    <span className="font-mono text-base font-black tabular-nums text-amber-900 dark:text-amber-200">
                      {formatAttributeValue(attr.currentValue, attr.isPercent)}
                    </span>
                    {attr.deltaValue > 0 ? (
                      <span className="font-mono text-sm font-black tabular-nums text-emerald-600 dark:text-emerald-400">
                        +{formatAttributeValue(attr.deltaValue, attr.isPercent)}
                      </span>
                    ) : (
                      <span className="text-xs font-sans text-muted-foreground">
                        ({isVi ? "Giữ nguyên" : "Unchanged"})
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl bg-card p-3 ring-1 ring-slate-200/70 dark:ring-slate-700/60">
                <div className="text-xs font-sans font-semibold text-muted-foreground">
                  {isVi ? "Công dụng chính" : "Building Effect"}
                </div>
                <p className="mt-1 text-xs font-sans leading-relaxed text-foreground">
                  {plan.building.description[locale]}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* CỘT 3: Điều Kiện & Chi Phí Tài Nguyên */}
        <div
          className={cn(
            CALC_MD3.tonalGroup,
            "flex flex-col gap-2.5 md:col-span-2 lg:col-span-3 bg-slate-50/90 dark:bg-slate-800/50 ring-1 ring-slate-200/80 dark:ring-slate-700/60"
          )}
        >
          <div className="flex items-center justify-between rounded-lg bg-amber-500/15 px-3 py-1.5">
            <span className="text-xs font-sans font-black uppercase tracking-wide text-amber-900 dark:text-amber-200">
              {isVi ? "Điều Kiện" : "Requirements"}
            </span>
            {costReductionPct > 0 ? (
              <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
                -{costReductionPct}%
              </span>
            ) : null}
          </div>

          <div className="divide-y divide-border/60 rounded-xl bg-card px-3 py-1 ring-1 ring-slate-200/70 dark:ring-slate-700/60">
            {plan.prerequisites.length > 0 ? (
              plan.prerequisites.map((pre) => (
                <div
                  key={`${pre.buildingId}-${pre.requiredLevel}`}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <GameAssetFrame
                      src={pre.buildingIcon}
                      alt={pre.buildingName[locale]}
                      rarity="legendary"
                      size="sm"
                      shape="item"
                      showFactionBadge={false}
                    />
                    <span className="text-xs sm:text-sm font-sans font-bold text-red-600 dark:text-red-400 leading-tight">
                      {isVi
                        ? `${pre.buildingName.vi} cấp ${pre.requiredLevel}`
                        : `${pre.buildingName.en} Lv.${pre.requiredLevel}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onJumpToPrerequisite(
                        queueIndex,
                        pre.buildingId,
                        pre.requiredLevel
                      )
                    }
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-sky-500 px-3 text-xs font-sans font-black text-white shadow-sm hover:bg-sky-400 cursor-pointer"
                    title={
                      isVi
                        ? "Đẩy công trình điều kiện này sang Đội Xây tiếp theo"
                        : "Assign this prerequisite building to the next queue"
                    }
                  >
                    {isVi ? "Đến" : "Go"}
                  </button>
                </div>
              ))
            ) : (
              <div className="flex items-center justify-between gap-2 py-2.5">
                <span className="text-xs font-sans text-muted-foreground">
                  {isVi
                    ? "Không yêu cầu công trình phụ"
                    : "No prerequisite buildings required"}
                </span>
                <CheckCircle2
                  className="h-5 w-5 text-emerald-500 shrink-0"
                  aria-hidden="true"
                />
              </div>
            )}

            {plan.resourceStatuses.map((res) => (
              <div
                key={res.key}
                className="flex items-center justify-between gap-2 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <GameAssetFrame
                    src={res.icon}
                    alt={res.label[locale]}
                    rarity={res.key === "dragonEssence" ? "legendary" : "rare"}
                    size="sm"
                    shape="item"
                    showFactionBadge={false}
                  />
                  <span className="text-xs sm:text-sm font-sans font-bold text-foreground">
                    {res.label[locale]}
                  </span>
                </div>

                <div className="text-right">
                  <div className="font-mono text-sm sm:text-base font-black tabular-nums text-amber-900 dark:text-amber-200">
                    {formatGameResourceCompact(res.required)}
                  </div>
                  {res.required >= 10_000 ? (
                    <div className="font-mono text-xs tabular-nums text-muted-foreground">
                      {res.required.toLocaleString("en-US")}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}

            {plan.extraCosts.map((extra) => (
              <div
                key={extra.itemId}
                className="flex items-center justify-between gap-2 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <GameAssetFrame
                    src={extra.icon}
                    alt={extra.label[locale]}
                    rarity="mythic"
                    size="sm"
                    shape="item"
                    showFactionBadge={false}
                  />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-sans font-bold text-foreground">
                      {extra.label[locale]}
                    </div>
                    {costReductionPct > 0 ? (
                      <div className="text-xs font-sans text-muted-foreground">
                        {isVi ? "Không giảm %" : "No % discount"}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-mono text-sm sm:text-base font-black tabular-nums text-amber-900 dark:text-amber-200">
                    {formatGameResourceCompact(extra.required)}
                  </div>
                  {extra.required >= 10_000 ? (
                    <div className="font-mono text-xs tabular-nums text-muted-foreground">
                      {extra.required.toLocaleString("en-US")}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CỘT 4: Thời Gian & Kim Cương Nâng Ngay */}
        <div
          className={cn(
            CALC_MD3.tonalGroup,
            "flex flex-col justify-between gap-2.5 md:col-span-2 lg:col-span-3 bg-slate-50/90 dark:bg-slate-800/50 ring-1 ring-slate-200/80 dark:ring-slate-700/60"
          )}
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-sans font-bold uppercase tracking-wide text-muted-foreground">
                {isVi ? "Thời Gian" : "Build Time"}
              </span>
              <Clock className="h-4 w-4 text-sky-500" aria-hidden="true" />
            </div>

            <div className="rounded-xl bg-gradient-to-b from-sky-500 to-sky-600 p-3 text-white shadow-sm">
              <div className="text-center text-xs font-sans font-black uppercase tracking-wider opacity-95">
                {isVi ? "Thời gian thực tế" : "Effective Time"}
              </div>
              <div
                data-testid={`queue-${queueIndex + 1}-effective-time`}
                className="mt-1 flex items-center justify-center gap-1.5 text-base sm:text-lg font-sans font-black tabular-nums"
              >
                <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {formatBuildDuration(plan.effectiveTimeSeconds, locale)}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-gradient-to-b from-teal-500 to-cyan-600 p-3 text-white shadow-sm">
              <div className="text-center text-xs font-sans font-black uppercase tracking-wider opacity-95">
                {isVi
                  ? `Sau trợ giúp ${helpCount}/${helpCount}`
                  : `After Help ${helpCount}/${helpCount}`}
              </div>
              <div
                data-testid={`queue-${queueIndex + 1}-helped-time`}
                className="mt-1 flex items-center justify-center gap-1.5 text-base sm:text-lg font-sans font-black tabular-nums"
              >
                <Handshake className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {formatBuildDuration(plan.helpedTimeSeconds, locale)}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-gradient-to-b from-lime-500 to-emerald-600 p-3 text-white shadow-sm">
              <div className="text-center text-xs font-sans font-black uppercase tracking-wider opacity-95">
                {isVi ? "Nâng Cấp Ngay" : "Instant Upgrade"}
              </div>
              <div
                data-testid={`queue-${queueIndex + 1}-instant-diamonds`}
                className="mt-1 flex items-center justify-center gap-1.5 font-mono text-base sm:text-lg font-black tabular-nums"
              >
                <GameAssetFrame
                  src={DIAMOND_ICON_PATH}
                  alt="Diamond"
                  rarity="legendary"
                  size="xs"
                  shape="item"
                  showFactionBadge={false}
                />
                <span>{plan.instantDiamonds.toLocaleString("en-US")}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-card p-2.5 text-xs font-sans ring-1 ring-slate-200/70 dark:ring-slate-700/60 space-y-1">
            <div className="flex items-center justify-between gap-1 text-muted-foreground">
              <span>{isVi ? "Thời gian ban đầu:" : "Original Time:"}</span>
              <span
                data-testid={`queue-${queueIndex + 1}-base-time`}
                className="font-sans font-bold tabular-nums text-foreground"
              >
                {formatBuildDuration(plan.baseTimeSeconds, locale)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-1 text-emerald-600 dark:text-emerald-400">
              <span>{isVi ? "Đã rút ngắn:" : "Time Saved:"}</span>
              <span className="font-sans font-bold tabular-nums">
                -{formatBuildDuration(plan.savedTimeSeconds, locale)}
              </span>
            </div>
          </div>
        </div>

        {/* HÀNG DƯỚI CỘT 2–3–4: Thanh kéo Level */}
        <div className="md:col-span-6 lg:col-span-9 lg:col-start-4">
          <ConstructionLevelSelector
            queueIndex={queueIndex + 1}
            maxLevel={plan.building.maxLevel}
            fromLevel={plan.fromLevel}
            toLevel={plan.toLevel}
            multiplyBrillianceSubSteps={queue.multiplyBrillianceSubSteps}
            locale={locale}
            onChangeRange={(nextFrom, nextTo) =>
              onUpdateQueue(plan.queueId, (prev) => ({
                ...prev,
                fromLevel: nextFrom,
                toLevel: nextTo,
              }))
            }
            onToggleBrillianceSubSteps={() =>
              onUpdateQueue(plan.queueId, (prev) => ({
                ...prev,
                multiplyBrillianceSubSteps: !prev.multiplyBrillianceSubSteps,
              }))
            }
          />
        </div>
      </div>
    </section>
  );
}
