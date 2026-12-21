"use client";

import React from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CalculatorLocale } from "@/content/calculators/types";
import {
  DEFAULT_ALLIANCE_HELP_COUNT,
  MAX_ALLIANCE_HELP_COUNT,
  type ConstructionGlobalBuffs,
} from "@/content/calculators/construction-data";
import {
  CALC_MD3,
  CalculatorStepperButton,
} from "./calculator-md3-primitives";

export interface ConstructionGlobalBuffsCardProps {
  readonly buffs: ConstructionGlobalBuffs;
  readonly locale: CalculatorLocale;
  readonly onChangeBuffs: React.Dispatch<
    React.SetStateAction<ConstructionGlobalBuffs>
  >;
}

interface BuffFieldConfig {
  readonly key: "freeMinutes" | "privilegeMinutes" | "speedBonusPct" | "costReductionPct" | "helpCount";
  readonly testPrefix: string;
  readonly title: { readonly vi: string; readonly en: string };
  readonly ariaLabel: { readonly vi: string; readonly en: string };
  readonly unit: { readonly vi: string; readonly en: string };
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly badgeClassName: string;
  readonly formatBadge: (val: number) => string;
}

const BUFF_FIELD_CONFIGS: readonly BuffFieldConfig[] = [
  {
    key: "freeMinutes",
    testPrefix: "buff-free-minutes",
    title: { vi: "Thời gian miễn phí", en: "Free Build Time" },
    ariaLabel: {
      vi: "Thời gian miễn phí (phút)",
      en: "Free build time (minutes)",
    },
    unit: { vi: "phút", en: "min" },
    min: 0,
    max: 1440,
    step: 1,
    badgeClassName: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    formatBadge: (val) => `${val}m`,
  },
  {
    key: "privilegeMinutes",
    testPrefix: "buff-privilege-minutes",
    title: {
      vi: "Đặc Quyền Xây Dựng Miễn Phí",
      en: "Privilege Free Build Time",
    },
    ariaLabel: {
      vi: "Đặc quyền xây dựng miễn phí (phút)",
      en: "Privilege free build time (minutes)",
    },
    unit: { vi: "phút", en: "min" },
    min: 0,
    max: 1440,
    step: 5,
    badgeClassName: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    formatBadge: (val) => `${val}m`,
  },
  {
    key: "speedBonusPct",
    testPrefix: "buff-speed-bonus",
    title: { vi: "Bonus tốc độ", en: "Construction Speed Bonus" },
    ariaLabel: { vi: "Bonus tốc độ (%)", en: "Speed bonus (%)" },
    unit: { vi: "%", en: "%" },
    min: 0,
    max: 2000,
    step: 5,
    badgeClassName: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    formatBadge: (val) => `+${val}%`,
  },
  {
    key: "costReductionPct",
    testPrefix: "buff-cost-reduction",
    title: {
      vi: "Giảm chi phí tài nguyên XD",
      en: "Resource Cost Reduction",
    },
    ariaLabel: {
      vi: "Giảm chi phí tài nguyên (%)",
      en: "Cost reduction (%)",
    },
    unit: { vi: "%", en: "%" },
    min: 0,
    max: 80,
    step: 1,
    badgeClassName: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    formatBadge: (val) => `-${val}%`,
  },
  {
    key: "helpCount",
    testPrefix: "buff-help-count",
    title: { vi: "Số lượng trợ giúp", en: "Alliance Helps" },
    ariaLabel: { vi: "Số lượng trợ giúp (lượt)", en: "Alliance helps (count)" },
    unit: { vi: "lượt", en: "helps" },
    min: 0,
    max: MAX_ALLIANCE_HELP_COUNT,
    step: 1,
    badgeClassName: "bg-teal-500/15 text-teal-700 dark:text-teal-300",
    formatBadge: (val) => `${val}/${val}`,
  },
];

function getBuffValue(
  buffs: ConstructionGlobalBuffs,
  key: BuffFieldConfig["key"]
): number {
  if (key === "helpCount") {
    return buffs.helpCount ?? DEFAULT_ALLIANCE_HELP_COUNT;
  }
  return buffs[key];
}

export function ConstructionGlobalBuffsCard({
  buffs,
  locale,
  onChangeBuffs,
}: ConstructionGlobalBuffsCardProps): React.JSX.Element {
  const isVi = locale === "vi";

  const updateField = (
    cfg: BuffFieldConfig,
    rawNext: number
  ): void => {
    const clamped = Math.max(
      cfg.min,
      Math.min(cfg.max, Math.floor(Number.isFinite(rawNext) ? rawNext : 0))
    );
    onChangeBuffs((prev) => ({
      ...prev,
      [cfg.key]: clamped,
    }));
  };

  return (
    <section
      data-testid="construction-global-buffs-card"
      className={cn(CALC_MD3.surfaceCard, "space-y-4")}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Info className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className={CALC_MD3.sectionTitle}>
              {isVi
                ? "Thông Số Thời Gian & Đặc Quyền Xây Dựng (Popup chữ i)"
                : "Construction Time Buffs & Privileges (Info Popup i)"}
            </h2>
            <p className="text-xs font-sans text-muted-foreground">
              {isVi
                ? "Áp dụng chung cho toàn bộ các đội xây dựng bên dưới"
                : "Applied globally across all active construction queues below"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {BUFF_FIELD_CONFIGS.map((cfg) => {
          const val = getBuffValue(buffs, cfg.key);
          return (
            <div
              key={cfg.key}
              className={cn(
                CALC_MD3.tonalGroup,
                "flex flex-col justify-between gap-2.5 bg-slate-50/90 dark:bg-slate-800/50 ring-1 ring-slate-200/80 dark:ring-slate-700/60"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-sans font-bold text-muted-foreground">
                  {cfg.title[locale]}
                </span>
                <span
                  className={cn(
                    "rounded-md px-2 py-0.5 font-mono text-xs font-bold",
                    cfg.badgeClassName
                  )}
                >
                  {cfg.formatBadge(val)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <CalculatorStepperButton
                  direction="decrease"
                  testId={`${cfg.testPrefix}-decrease`}
                  ariaLabel={cfg.ariaLabel[locale]}
                  disabled={val <= cfg.min}
                  onClick={() => updateField(cfg, val - cfg.step)}
                />
                <div className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-card px-3 h-11 min-h-[44px]">
                  <input
                    type="number"
                    min={cfg.min}
                    max={cfg.max}
                    data-testid={
                      cfg.key === "helpCount"
                        ? "buff-help-count-input"
                        : undefined
                    }
                    value={val}
                    aria-label={cfg.ariaLabel[locale]}
                    onChange={(e) =>
                      updateField(cfg, Number(e.target.value) || 0)
                    }
                    className="w-16 bg-transparent text-center font-mono text-base font-black text-foreground focus:outline-none"
                  />
                  <span
                    className={
                      cfg.unit.en === "%"
                        ? "font-mono text-sm font-bold text-muted-foreground"
                        : "text-xs font-sans font-semibold text-muted-foreground"
                    }
                  >
                    {cfg.unit[locale]}
                  </span>
                </div>
                <CalculatorStepperButton
                  direction="increase"
                  testId={`${cfg.testPrefix}-increase`}
                  ariaLabel={cfg.ariaLabel[locale]}
                  disabled={val >= cfg.max}
                  onClick={() => updateField(cfg, val + cfg.step)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
