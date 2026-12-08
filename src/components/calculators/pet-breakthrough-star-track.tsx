"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import { Info, Sparkles } from "lucide-react";
import {
  getPetBreakMilestones,
  getPetMilestoneLabel,
  type PetBreakProfileId,
} from "@/content/calculators/pets-data";
import type { CalculatorLocale } from "@/content/calculators/types";
import { cn } from "@/lib/utils";
import {
  CALC_MD3,
  CalculatorStepperButton,
} from "./calculator-md3-primitives";

export interface PetBreakthroughStarTrackProps {
  readonly minBreak: number;
  readonly maxBreak: number;
  readonly fromBreak: number;
  readonly toBreak: number;
  readonly profile: PetBreakProfileId;
  readonly locale: CalculatorLocale;
  readonly onChangeRange: (nextFrom: number, nextTo: number) => void;
  readonly onOpenSkillGuide?: () => void;
}

interface QuickChipDef {
  readonly breakIndex: number;
  readonly labelVi: string;
  readonly labelEn: string;
}

const RARE_QUICK_CHIPS: readonly QuickChipDef[] = [
  { breakIndex: 4, labelVi: "F2 • Lam 4★", labelEn: "F2 • Rare 4★" },
  { breakIndex: 5, labelVi: "Mở Skill 2", labelEn: "Unlock Skill 2" },
  { breakIndex: 8, labelVi: "F3 • Tím 3★", labelEn: "F3 • Epic 3★" },
  { breakIndex: 11, labelVi: "Mở Skill 3", labelEn: "Unlock Skill 3" },
  { breakIndex: 17, labelVi: "F4 • Đỏ 0★", labelEn: "F4 • Mythic 0★" },
];

const EPIC_QUICK_CHIPS: readonly QuickChipDef[] = [
  { breakIndex: 9, labelVi: "F2 • Tím 4★", labelEn: "F2 • Epic 4★" },
  { breakIndex: 11, labelVi: "Mở Skill 3", labelEn: "Unlock Skill 3" },
  { breakIndex: 13, labelVi: "F3 • Cam 2★", labelEn: "F3 • Leg 2★" },
  { breakIndex: 16, labelVi: "Cam 5★", labelEn: "Leg 5★" },
  { breakIndex: 17, labelVi: "Mở Skill 4", labelEn: "Unlock Skill 4" },
  { breakIndex: 23, labelVi: "F4 • Đỉnh Cao", labelEn: "F4 • Apex" },
];

const TIER_TICK_INDICES: Readonly<Record<PetBreakProfileId, readonly number[]>> = {
  rare_standard: [4, 5, 8, 11, 17],
  epic_standard: [9, 11, 13, 17, 23],
  epic_fodder_only: [9, 11, 13, 17, 23],
};

function getTierBadgeStyle(
  tierKey: "rare" | "epic" | "legendary" | "mythic" | "apex"
): string {
  switch (tierKey) {
    case "rare":
      return "bg-sky-500/15 text-sky-700 dark:text-sky-300";
    case "epic":
      return "bg-purple-500/15 text-purple-700 dark:text-purple-300";
    case "legendary":
      return "bg-amber-500/15 text-amber-800 dark:text-amber-300";
    case "mythic":
    case "apex":
      return "bg-rose-500/15 text-rose-700 dark:text-rose-300";
  }
}

export function PetBreakthroughStarTrack({
  minBreak,
  maxBreak,
  fromBreak,
  toBreak,
  profile,
  locale,
  onChangeRange,
  onOpenSkillGuide,
}: PetBreakthroughStarTrackProps): React.JSX.Element {
  const isVi = locale === "vi";
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingThumbRef = useRef<"from" | "to" | null>(null);
  const [activeThumb, setActiveThumb] = useState<"from" | "to" | null>(null);

  const safeMin = Math.max(0, Math.min(minBreak, 22));
  const safeMax = Math.max(safeMin + 1, Math.min(maxBreak, 23));
  const safeFrom = Math.max(safeMin, Math.min(safeMax - 1, Math.floor(fromBreak)));
  const safeTo = Math.max(safeFrom + 1, Math.min(safeMax, Math.floor(toBreak)));

  const totalSteps = Math.max(1, safeMax - safeMin);
  const progressStartPct = ((safeFrom - safeMin) / totalSteps) * 100;
  const progressEndPct = ((safeTo - safeMin) / totalSteps) * 100;

  const milestones = useMemo(() => getPetBreakMilestones(profile), [profile]);

  const currentRow = useMemo(
    () => milestones.find((m) => m.breakIndex === safeFrom) ?? milestones[0],
    [milestones, safeFrom]
  );
  const targetRow = useMemo(
    () => milestones.find((m) => m.breakIndex === safeTo) ?? milestones[milestones.length - 1],
    [milestones, safeTo]
  );

  const fromLabel = useMemo(
    () => getPetMilestoneLabel(safeFrom, profile, locale),
    [safeFrom, profile, locale]
  );
  const toLabel = useMemo(
    () => getPetMilestoneLabel(safeTo, profile, locale),
    [safeTo, profile, locale]
  );
  const minAxisLabel = useMemo(
    () => getPetMilestoneLabel(safeMin, profile, locale),
    [safeMin, profile, locale]
  );
  const midBreak = Math.round((safeMin + safeMax) / 2);
  const midAxisLabel = useMemo(
    () => getPetMilestoneLabel(midBreak, profile, locale),
    [midBreak, profile, locale]
  );
  const maxAxisLabel = useMemo(
    () => getPetMilestoneLabel(safeMax, profile, locale),
    [safeMax, profile, locale]
  );

  const quickChips = useMemo(
    () =>
      (profile === "rare_standard" ? RARE_QUICK_CHIPS : EPIC_QUICK_CHIPS).filter(
        (c) => c.breakIndex > safeMin && c.breakIndex <= safeMax
      ),
    [profile, safeMin, safeMax]
  );

  const tickMarkers = useMemo(
    () =>
      (TIER_TICK_INDICES[profile] ?? [])
        .filter((idx) => idx > safeMin && idx < safeMax)
        .map((idx) => ({
          idx,
          pct: ((idx - safeMin) / totalSteps) * 100,
        })),
    [profile, safeMin, safeMax, totalSteps]
  );

  const handleFromChange = useCallback(
    (raw: number) => {
      const nextFrom = Math.max(safeMin, Math.min(safeTo - 1, Math.floor(raw)));
      onChangeRange(nextFrom, safeTo);
    },
    [safeMin, safeTo, onChangeRange]
  );

  const handleToChange = useCallback(
    (raw: number) => {
      const nextTo = Math.max(safeFrom + 1, Math.min(safeMax, Math.floor(raw)));
      onChangeRange(safeFrom, nextTo);
    },
    [safeFrom, safeMax, onChangeRange]
  );

  const resolveStepFromClientX = useCallback(
    (clientX: number): number | null => {
      if (!Number.isFinite(clientX)) return null;
      const el = trackRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (!Number.isFinite(rect.width) || rect.width <= 0) return null;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      return Math.round(safeMin + ratio * totalSteps);
    },
    [safeMin, totalSteps]
  );

  const applyThumbStep = useCallback(
    (thumb: "from" | "to", step: number) => {
      if (thumb === "from") {
        handleFromChange(step);
      } else {
        handleToChange(step);
      }
    },
    [handleFromChange, handleToChange]
  );

  const handleTrackPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const step = resolveStepFromClientX(event.clientX);
      if (step === null) return;
      const distFrom = Math.abs(step - safeFrom);
      const distTo = Math.abs(step - safeTo);
      const chosen: "from" | "to" =
        step <= safeFrom ? "from" : step >= safeTo ? "to" : distFrom < distTo ? "from" : "to";

      draggingThumbRef.current = chosen;
      setActiveThumb(chosen);
      event.currentTarget.setPointerCapture?.(event.pointerId);
      applyThumbStep(chosen, step);
    },
    [resolveStepFromClientX, safeFrom, safeTo, applyThumbStep]
  );

  const handleHandlePointerDown = useCallback(
    (thumb: "from" | "to", event: React.PointerEvent<HTMLDivElement>) => {
      event.stopPropagation();
      draggingThumbRef.current = thumb;
      setActiveThumb(thumb);
      trackRef.current?.setPointerCapture?.(event.pointerId);
    },
    []
  );

  const handleTrackPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const dragging = draggingThumbRef.current;
      if (!dragging) return;
      const step = resolveStepFromClientX(event.clientX);
      if (step === null) return;
      applyThumbStep(dragging, step);
    },
    [resolveStepFromClientX, applyThumbStep]
  );

  const handleTrackPointerEnd = useCallback(() => {
    draggingThumbRef.current = null;
    setActiveThumb(null);
  }, []);

  const handleSliderKeyDown = useCallback(
    (thumb: "from" | "to", event: React.KeyboardEvent<HTMLDivElement>) => {
      const currentVal = thumb === "from" ? safeFrom : safeTo;
      let nextVal: number | null = null;

      if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
        nextVal = currentVal - 1;
      } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        nextVal = currentVal + 1;
      } else if (event.key === "Home") {
        nextVal = thumb === "from" ? safeMin : safeFrom + 1;
      } else if (event.key === "End") {
        nextVal = thumb === "from" ? safeTo - 1 : safeMax;
      }

      if (nextVal !== null) {
        event.preventDefault();
        applyThumbStep(thumb, nextVal);
      }
    },
    [safeFrom, safeTo, safeMin, safeMax, applyThumbStep]
  );

  const handleQuickChipClick = useCallback(
    (targetStep: number) => {
      const clampedTarget = Math.max(safeMin + 1, Math.min(safeMax, targetStep));
      const nextFrom =
        clampedTarget <= safeFrom ? Math.max(safeMin, clampedTarget - 1) : safeFrom;
      onChangeRange(nextFrom, clampedTarget);
    },
    [safeMin, safeMax, safeFrom, onChangeRange]
  );

  const isSingleStep = safeTo === safeFrom + 1;

  return (
    <div
      data-testid="pet-breakthrough-star-track"
      className={cn(CALC_MD3.tonalGroup, "space-y-4")}
    >
      {/* 1. Header: Milestone Range Summary + Quick +1 Step */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="space-y-1">
          <h2 className="font-heading text-base font-bold text-foreground">
            {isVi ? "Khoảng Mốc Đột Phá Sao" : "Star Breakthrough Range"}
          </h2>
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-sans">
            <span className={cn("rounded-lg px-2 py-0.5 font-bold", getTierBadgeStyle(fromLabel.tierKey))}>
              {fromLabel.full}
            </span>
            <span className="text-muted-foreground">➔</span>
            <span className={cn("rounded-lg px-2 py-0.5 font-bold", getTierBadgeStyle(toLabel.tierKey))}>
              {toLabel.full}
            </span>
            <span className="rounded-lg bg-background/70 px-2 py-0.5 text-foreground">
              <span className="font-mono font-bold tabular-nums">+{safeTo - safeFrom}</span>{" "}
              {isVi ? "nấc" : "steps"}
            </span>
            {currentRow && targetRow ? (
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {currentRow.inheritancePct}% ➔ {targetRow.inheritancePct}%
              </span>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          data-testid="pet-star-track-single-step"
          onClick={() => {
            if (isSingleStep && safeTo < safeMax) {
              onChangeRange(safeFrom + 1, safeTo + 1);
            } else {
              onChangeRange(safeFrom, Math.min(safeMax, safeFrom + 1));
            }
          }}
          className={cn(
            CALC_MD3.chipButton,
            "text-xs",
            isSingleStep
              ? "bg-amber-500 text-slate-950 font-bold shadow-sm"
              : "bg-background/80 text-muted-foreground hover:bg-amber-500/15 hover:text-foreground"
          )}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{isVi ? "+1 Nấc Kế Tiếp" : "+1 Next Step"}</span>
        </button>
      </div>

      {/* 2. Clean Unified Dual-Dot Range Slider (Colored segment strictly between Start & Target) */}
      <div className="space-y-1.5 px-1">
        <div
          ref={trackRef}
          data-testid="pet-star-track-rail"
          onPointerDown={handleTrackPointerDown}
          onPointerMove={handleTrackPointerMove}
          onPointerUp={handleTrackPointerEnd}
          onPointerCancel={handleTrackPointerEnd}
          className="relative flex h-11 w-full select-none items-center touch-none cursor-pointer"
        >
          {/* Base Neutral Track */}
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            {/* Active Colored Range Between Start and Target Only */}
            <div
              data-testid="pet-star-track-progress-fill"
              className="absolute top-0 h-full rounded-full bg-gradient-to-r from-purple-500 via-amber-500 to-rose-500 transition-[left,width] duration-75"
              style={{
                left: `${progressStartPct}%`,
                width: `${Math.max(0, progressEndPct - progressStartPct)}%`,
              }}
            />
          </div>

          {/* Subtle Tier Transition Ticks */}
          {tickMarkers.map((tick) => (
            <span
              key={tick.idx}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/20"
              style={{ left: `${tick.pct}%` }}
            />
          ))}

          {/* Start Handle (Dot) */}
          <div
            role="slider"
            tabIndex={0}
            data-testid="pet-star-track-from-handle"
            aria-label={isVi ? "Điểm bắt đầu đột phá" : "Start breakthrough milestone"}
            aria-valuemin={safeMin}
            aria-valuemax={safeTo - 1}
            aria-valuenow={safeFrom}
            aria-valuetext={fromLabel.full}
            onPointerDown={(e) => handleHandlePointerDown("from", e)}
            onKeyDown={(e) => handleSliderKeyDown("from", e)}
            style={{ left: `${progressStartPct}%` }}
            className="absolute top-1/2 z-10 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded-full"
          >
            <span
              className={cn(
                "block h-5 w-5 rounded-full bg-white ring-[3px] ring-purple-500 shadow-md transition-transform dark:bg-slate-950",
                activeThumb === "from" ? "scale-125" : "hover:scale-110"
              )}
            />
          </div>

          {/* Target Handle (Dot) */}
          <div
            role="slider"
            tabIndex={0}
            data-testid="pet-star-track-to-handle"
            aria-label={isVi ? "Điểm mục tiêu đột phá" : "Target breakthrough milestone"}
            aria-valuemin={safeFrom + 1}
            aria-valuemax={safeMax}
            aria-valuenow={safeTo}
            aria-valuetext={toLabel.full}
            onPointerDown={(e) => handleHandlePointerDown("to", e)}
            onKeyDown={(e) => handleSliderKeyDown("to", e)}
            style={{ left: `${progressEndPct}%` }}
            className="absolute top-1/2 z-20 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-full"
          >
            <span
              className={cn(
                "block h-5 w-5 rounded-full bg-amber-500 ring-[3px] ring-white shadow-md transition-transform dark:ring-slate-950",
                activeThumb === "to" ? "scale-125" : "hover:scale-110"
              )}
            />
          </div>
        </div>

        {/* Clean 3-Point Axis Labels */}
        <div className="flex items-center justify-between text-xs font-sans text-muted-foreground">
          <span>{minAxisLabel.short}</span>
          <span className="hidden sm:inline">{midAxisLabel.short}</span>
          <span className="font-semibold text-foreground">{maxAxisLabel.short}</span>
        </div>
      </div>

      {/* 3. Two 44px Stepper Controls (Current & Target) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-background/70 p-2.5 ring-1 ring-purple-500/25">
          <div className="min-w-0">
            <span className="block text-xs font-sans font-semibold text-muted-foreground">
              {isVi ? "Mốc hiện tại" : "Current Milestone"}
            </span>
            <span
              data-testid="pet-from-milestone-label"
              className="mt-0.5 block truncate text-sm font-heading font-bold text-foreground"
            >
              {fromLabel.full}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <CalculatorStepperButton
              direction="decrease"
              testId="pet-from-break-decrease"
              ariaLabel={isVi ? "Giảm mốc hiện tại" : "Decrease current milestone"}
              disabled={safeFrom <= safeMin}
              onClick={() => handleFromChange(safeFrom - 1)}
            />
            <CalculatorStepperButton
              direction="increase"
              testId="pet-from-break-increase"
              ariaLabel={isVi ? "Tăng mốc hiện tại" : "Increase current milestone"}
              disabled={safeFrom >= safeTo - 1}
              onClick={() => handleFromChange(safeFrom + 1)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/10 p-2.5 ring-1 ring-amber-500/35">
          <div className="min-w-0">
            <span className="block text-xs font-sans font-semibold text-amber-700 dark:text-amber-300">
              {isVi ? "Mốc mục tiêu" : "Target Milestone"}
            </span>
            <span
              data-testid="pet-to-milestone-label"
              className="mt-0.5 block truncate text-sm font-heading font-bold text-foreground"
            >
              {toLabel.full}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <CalculatorStepperButton
              direction="decrease"
              testId="pet-to-break-decrease"
              ariaLabel={isVi ? "Giảm mốc mục tiêu" : "Decrease target milestone"}
              disabled={safeTo <= safeFrom + 1}
              onClick={() => handleToChange(safeTo - 1)}
            />
            <CalculatorStepperButton
              direction="increase"
              testId="pet-to-break-increase"
              ariaLabel={isVi ? "Tăng mốc mục tiêu" : "Increase target milestone"}
              disabled={safeTo >= safeMax}
              onClick={() => handleToChange(safeTo + 1)}
            />
          </div>
        </div>
      </div>

      {/* 4. Quick Skill & Form Milestone Chips + Popup (i) Trigger */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-sans font-semibold text-muted-foreground">
          {isVi ? "Mốc kỹ năng & hình thái:" : "Skill & form gates:"}
        </span>
        {quickChips.map((chip) => {
          const isActive = safeTo === chip.breakIndex;
          return (
            <button
              key={chip.breakIndex}
              type="button"
              data-testid={`pet-milestone-chip-${chip.breakIndex}`}
              onClick={() => handleQuickChipClick(chip.breakIndex)}
              className={cn(
                CALC_MD3.chipButton,
                "px-2.5 text-xs font-sans",
                isActive
                  ? "bg-amber-500 text-slate-950 font-bold shadow-sm"
                  : "bg-background/70 text-muted-foreground hover:bg-background hover:text-foreground"
              )}
            >
              {isVi ? chip.labelVi : chip.labelEn}
            </button>
          );
        })}

        {onOpenSkillGuide ? (
          <button
            type="button"
            data-testid="pet-star-track-skill-guide-btn"
            onClick={onOpenSkillGuide}
            className={cn(
              CALC_MD3.chipButton,
              "px-2.5 text-xs font-sans bg-sky-500/15 text-sky-700 hover:bg-sky-500/25 dark:text-sky-300"
            )}
          >
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isVi ? "Chi tiết mốc Skill" : "Skill milestones"}</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
