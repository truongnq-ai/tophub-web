"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Layers,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import {
  PET_CATALOG,
  calculatePetBreakthroughUpgrade,
  clampPetBreakRange,
  getPetBreakMilestones,
  getPetById,
  getPetMilestoneLabel,
  getPetSkillMilestonesSummary,
  type PetBreakProfileId,
  type PetDefinition,
  type PetFaction,
} from "@/content/calculators/pets-data";
import { CALCULATOR_MATERIALS } from "@/content/calculators/registry";
import type {
  CalculatorCategory,
  CalculatorLocale,
  CalculatorToolItem,
  CalculatorZone,
} from "@/content/calculators/types";
import { GameAssetFrame } from "@/components/guides/media/game-asset-frame";
import { Input } from "@/components/ui/input";
import {
  cn,
  formatCompactNumber,
  formatExactNumber,
  parseCompactNumberInput,
} from "@/lib/utils";
import {
  CALC_MD3,
  CalculatorToolHeader,
} from "./calculator-md3-primitives";
import { CalculatorInfoPopover } from "./calculator-info-popover";
import { PetBreakthroughStarTrack } from "./pet-breakthrough-star-track";

export interface PetBreakthroughCalculatorProps {
  readonly zone?: CalculatorZone;
  readonly category: CalculatorCategory;
  readonly tool: CalculatorToolItem;
  readonly locale: CalculatorLocale;
}

const DEFAULT_PET_ID = 840007;
const DEFAULT_FROM_BREAK = 5;
const DEFAULT_TO_BREAK = 16;
const STORAGE_KEY = "tophub:calc:pet-breakthrough:v2";

interface FactionMeta {
  readonly id: PetFaction;
  readonly labelVi: string;
  readonly labelEn: string;
  readonly badgeClass: string;
}

const FACTION_METADATA: readonly FactionMeta[] = [
  {
    id: "league",
    labelVi: "Liên Minh",
    labelEn: "League",
    badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  },
  {
    id: "horde",
    labelVi: "Bộ Tộc",
    labelEn: "Horde",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
  {
    id: "nature",
    labelVi: "Thiên Nhiên",
    labelEn: "Nature",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  {
    id: "special",
    labelVi: "Đặc Biệt",
    labelEn: "Special",
    badgeClass: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  },
];

function toFrameFaction(
  faction: PetFaction
): "league" | "horde" | "nature" | "neutral" {
  return faction === "special" ? "neutral" : faction;
}

function formatRarityLabel(
  rarity: PetDefinition["rarity"],
  isVi: boolean
): string {
  switch (rarity) {
    case "rare":
      return isVi ? "Hiếm (Lam)" : "Rare";
    case "epic":
      return isVi ? "Sử Thi (Tím)" : "Epic";
    case "legendary":
      return isVi ? "Huyền Thoại (Cam)" : "Legendary";
    case "mythic":
      return isVi ? "Thần Thoại (Đỏ)" : "Mythic";
  }
}

function getProfileSummaryLabel(
  profile: PetBreakProfileId,
  isVi: boolean
): string {
  switch (profile) {
    case "rare_standard":
      return isVi ? "Hệ Hiếm (17 bậc)" : "Rare Track (17 steps)";
    case "epic_standard":
      return isVi ? "Hệ Sử Thi chuẩn (18 bậc)" : "Standard Epic Track (18 steps)";
    case "epic_fodder_only":
      return isVi ? "Chỉ dùng Phôi bất kỳ" : "Fodder-Only Track";
  }
}

interface PersistedState {
  petId: number;
  fromBreak: number;
  toBreak: number;
  ownedSameInput: string;
  ownedAnyInput: string;
  ownedEssenceInput: string;
}

export function PetBreakthroughCalculator({
  tool,
  locale,
}: PetBreakthroughCalculatorProps): React.JSX.Element {
  const isVi = locale === "vi";

  const [petId, setPetId] = useState<number>(DEFAULT_PET_ID);
  const [fromBreak, setFromBreak] = useState<number>(DEFAULT_FROM_BREAK);
  const [toBreak, setToBreak] = useState<number>(DEFAULT_TO_BREAK);
  const [ownedSameInput, setOwnedSameInput] = useState<string>("");
  const [ownedAnyInput, setOwnedAnyInput] = useState<string>("");
  const [ownedEssenceInput, setOwnedEssenceInput] = useState<string>("");

  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(false);
  const [pickerStep, setPickerStep] = useState<1 | 2>(1);
  const [pickerFaction, setPickerFaction] = useState<PetFaction>("horde");
  const [isInfoOpen, setIsInfoOpen] = useState<boolean>(false);
  const [hasHydratedStorage, setHasHydratedStorage] = useState<boolean>(false);

  // Hydrate persisted inputs after mount to preserve SSR determinism
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        const pet = getPetById(Number(parsed.petId)) ?? getPetById(DEFAULT_PET_ID);
        if (pet) {
          setPetId(pet.id);
          const clamped = clampPetBreakRange(
            pet,
            Number.isFinite(parsed.fromBreak) ? Number(parsed.fromBreak) : pet.originBreak,
            Number.isFinite(parsed.toBreak) ? Number(parsed.toBreak) : pet.maxBreak
          );
          setFromBreak(clamped.fromBreak);
          setToBreak(clamped.toBreak);
          setPickerFaction(pet.faction);
        }
        if (typeof parsed.ownedSameInput === "string") setOwnedSameInput(parsed.ownedSameInput);
        if (typeof parsed.ownedAnyInput === "string") setOwnedAnyInput(parsed.ownedAnyInput);
        if (typeof parsed.ownedEssenceInput === "string") {
          setOwnedEssenceInput(parsed.ownedEssenceInput);
        }
      }
    } catch {
      // Ignore storage access errors in private browsing / sandboxed tests
    } finally {
      setHasHydratedStorage(true);
    }
  }, []);

  useEffect(() => {
    if (!hasHydratedStorage) return;
    try {
      const payload: PersistedState = {
        petId,
        fromBreak,
        toBreak,
        ownedSameInput,
        ownedAnyInput,
        ownedEssenceInput,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    hasHydratedStorage,
    petId,
    fromBreak,
    toBreak,
    ownedSameInput,
    ownedAnyInput,
    ownedEssenceInput,
  ]);

  useEffect(() => {
    if (!isPickerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsPickerOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isPickerOpen]);

  const selectedPet = useMemo(
    () => getPetById(petId) ?? getPetById(DEFAULT_PET_ID) ?? PET_CATALOG[0],
    [petId]
  );

  const ownedSame = useMemo(
    () => Math.max(0, Math.floor(parseCompactNumberInput(ownedSameInput))),
    [ownedSameInput]
  );
  const ownedAny = useMemo(
    () => Math.max(0, Math.floor(parseCompactNumberInput(ownedAnyInput))),
    [ownedAnyInput]
  );
  const ownedEssence = useMemo(
    () => Math.max(0, Math.floor(parseCompactNumberInput(ownedEssenceInput))),
    [ownedEssenceInput]
  );

  const result = useMemo(
    () =>
      calculatePetBreakthroughUpgrade({
        petId: selectedPet.id,
        fromBreak,
        toBreak,
        ownedSame,
        ownedAny,
        ownedEssence,
      }),
    [selectedPet.id, fromBreak, toBreak, ownedSame, ownedAny, ownedEssence]
  );

  const milestones = useMemo(
    () => getPetBreakMilestones(selectedPet),
    [selectedPet]
  );

  const fromMilestoneMeta = useMemo(
    () => milestones.find((m) => m.breakIndex === result.fromBreak) ?? milestones[0],
    [milestones, result.fromBreak]
  );
  const toMilestoneMeta = useMemo(
    () =>
      milestones.find((m) => m.breakIndex === result.toBreak) ??
      milestones[milestones.length - 1],
    [milestones, result.toBreak]
  );

  const toMilestoneLabel = useMemo(
    () => getPetMilestoneLabel(result.toBreak, selectedPet.breakProfile, locale),
    [result.toBreak, selectedPet.breakProfile, locale]
  );

  const skillMilestones = useMemo(
    () =>
      getPetSkillMilestonesSummary(
        selectedPet.breakProfile,
        selectedPet.skills,
        locale
      ),
    [selectedPet.breakProfile, selectedPet.skills, locale]
  );

  const unlockedMilestonesInRange = useMemo(
    () =>
      skillMilestones.filter(
        (m) => m.breakIndex > result.fromBreak && m.breakIndex <= result.toBreak
      ).length,
    [skillMilestones, result.fromBreak, result.toBreak]
  );

  const factionGroups = useMemo(
    () =>
      FACTION_METADATA.map((factionMeta) => ({
        ...factionMeta,
        pets: PET_CATALOG.filter((p) => p.faction === factionMeta.id),
      })),
    []
  );

  const activeFactionPets = useMemo(
    () => PET_CATALOG.filter((p) => p.faction === pickerFaction),
    [pickerFaction]
  );

  const activeTargetForm = useMemo(
    () =>
      selectedPet.forms.find((f) => f.formNumber === result.targetForm) ??
      selectedPet.forms[0],
    [selectedPet.forms, result.targetForm]
  );

  const petDisplayName = isVi ? selectedPet.nameVi : selectedPet.nameEn;
  const formDisplayName = activeTargetForm
    ? isVi
      ? activeTargetForm.nameVi
      : activeTargetForm.nameEn
    : petDisplayName;
  const factionDisplayName = isVi ? selectedPet.factionVi : selectedPet.factionEn;
  const targetAvatarPath = activeTargetForm?.headPath || selectedPet.avatarPath;
  const frameFaction = toFrameFaction(selectedPet.faction);

  const handleOpenPicker = useCallback(() => {
    setPickerFaction(selectedPet.faction);
    setPickerStep(1);
    setIsPickerOpen(true);
  }, [selectedPet.faction]);

  const handleSelectPet = useCallback(
    (nextPet: PetDefinition) => {
      const clamped = clampPetBreakRange(nextPet, nextPet.originBreak, toBreak);
      setPetId(nextPet.id);
      setFromBreak(clamped.fromBreak);
      setToBreak(clamped.toBreak);
      setIsPickerOpen(false);
    },
    [toBreak]
  );

  const handleReset = useCallback(() => {
    setPetId(DEFAULT_PET_ID);
    setFromBreak(DEFAULT_FROM_BREAK);
    setToBreak(DEFAULT_TO_BREAK);
    setOwnedSameInput("");
    setOwnedAnyInput("");
    setOwnedEssenceInput("");
    setIsPickerOpen(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const resourceRows = useMemo(() => {
    const sameMat = CALCULATOR_MATERIALS.samePetCopy;
    const anyMat = CALCULATOR_MATERIALS.anyPetFodder;
    const essenceMat = CALCULATOR_MATERIALS.petEssence;

    return [
      {
        key: "same" as const,
        mat: sameMat,
        label: isVi ? sameMat.nameVi : sameMat.nameEn,
        subLabel:
          selectedPet.breakProfile === "epic_fodder_only"
            ? isVi
              ? "Không cần bản sao cùng loài"
              : "Not required for this pet"
            : isVi
              ? `Bản sao ${selectedPet.nameVi}`
              : `${selectedPet.nameEn} copies`,
        required: result.requiredSameCopies,
        owned: ownedSame,
        ownedInput: ownedSameInput,
        missing: result.missingSameCopies,
        onInputChange: setOwnedSameInput,
      },
      {
        key: "any" as const,
        mat: anyMat,
        label: isVi ? anyMat.nameVi : anyMat.nameEn,
        subLabel:
          selectedPet.breakProfile === "rare_standard"
            ? isVi
              ? "Thú cưng hệ Hiếm (Lam) trở lên"
              : "Any Rare+ pet copy"
            : isVi
              ? "Thú cưng Sử Thi (Tím) / Phôi"
              : "Any Epic pet / fodder copy",
        required: result.requiredAnyFodder,
        owned: ownedAny,
        ownedInput: ownedAnyInput,
        missing: result.missingAnyFodder,
        onInputChange: setOwnedAnyInput,
      },
      {
        key: "essence" as const,
        mat: essenceMat,
        label: isVi ? essenceMat.nameVi : essenceMat.nameEn,
        subLabel: isVi
          ? "Dùng chung cho tiến cấp & đột phá"
          : "Shared for leveling & breakthrough",
        required: result.requiredEssence,
        owned: ownedEssence,
        ownedInput: ownedEssenceInput,
        missing: result.missingEssence,
        onInputChange: setOwnedEssenceInput,
      },
    ];
  }, [
    isVi,
    selectedPet.breakProfile,
    selectedPet.nameVi,
    selectedPet.nameEn,
    result.requiredSameCopies,
    result.requiredAnyFodder,
    result.requiredEssence,
    result.missingSameCopies,
    result.missingAnyFodder,
    result.missingEssence,
    ownedSame,
    ownedAny,
    ownedEssence,
    ownedSameInput,
    ownedAnyInput,
    ownedEssenceInput,
  ]);

  const infoContent = (
    <div className="space-y-4 text-xs leading-relaxed">
      {/* 1. Rules & Meta Source */}
      <div className={cn(CALC_MD3.tonalTile, "p-3 space-y-2")}>
        <p className="font-heading text-xs font-bold text-foreground">
          {isVi ? "Cơ chế & Hoàn trả 100%" : "Mechanics & 100% Rebirth Refund"}
        </p>
        <ul className="space-y-1.5 text-xs text-muted-foreground list-disc pl-4">
          <li>
            {isVi
              ? "Hồi Sinh (Rebirth) trả lại 100% Tinh Chất, Bản sao cùng loài và Phôi đã dùng — tự do chuyển tài nguyên sang thú cưng khác."
              : "Rebirth refunds 100% of Pet Essence, Same Copies, and Fodder consumed."}
          </li>
          <li>
            {isVi
              ? "Toàn bộ mốc cấp sao, hình thái F1–F4 và kỹ năng được đồng bộ chuẩn từ dữ liệu game Meta & Locale."
              : "All star tiers, F1–F4 evolution forms, and skill gates match game Meta data."}
          </li>
          <li>
            {isVi
              ? "Tia Lửa & Dart không dùng bản sao cùng loài (0 bản sao, tổng 268 phôi bất kỳ)."
              : "Spark & Dart require 0 same-species copies (268 any fodder total)."}
          </li>
        </ul>
      </div>

      {/* 2. Skill & Form Milestones */}
      <div className="space-y-2" data-testid="pet-info-skill-milestones">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-heading text-xs font-bold text-foreground flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>
              {isVi
                ? "Mốc Mở Khóa Kỹ Năng & Hình Thái"
                : "Skill & Form Unlock Milestones"}
            </span>
          </h4>
          <span className="text-xs text-muted-foreground">
            {getProfileSummaryLabel(selectedPet.breakProfile, isVi)}
          </span>
        </div>

        <div className="space-y-1.5">
          {skillMilestones.map((item) => {
            const isWithinSelectedRange =
              item.breakIndex > result.fromBreak &&
              item.breakIndex <= result.toBreak;
            return (
              <div
                key={item.breakIndex}
                className={cn(
                  "rounded-xl px-3 py-2 transition-colors",
                  isWithinSelectedRange
                    ? "bg-amber-500/12 ring-1 ring-amber-500/35"
                    : "bg-muted/40 dark:bg-muted/25"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground">
                    {item.milestoneLabel}
                  </span>
                  <span className="rounded-md bg-background/80 px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                    {`F${item.formNumber}`}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {item.eventSummary}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Step-by-Step Breakdown Table */}
      <div className="space-y-2" data-testid="pet-info-breakdown-table">
        <h4 className="font-heading text-xs font-bold text-foreground flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 text-amber-500" />
          <span>
            {isVi
              ? `Chi tiết từng bậc (${result.breakdown.length} bước)`
              : `Step Breakdown (${result.breakdown.length} steps)`}
          </span>
        </h4>

        {result.breakdown.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {isVi
              ? "Chọn mốc đích cao hơn mốc bắt đầu để xem chi tiết."
              : "Choose a higher target milestone to inspect step costs."}
          </p>
        ) : (
          <div className="max-h-60 overflow-y-auto rounded-xl bg-muted/30">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-muted text-muted-foreground">
                <tr>
                  <th className="px-2.5 py-2 font-semibold">
                    {isVi ? "Mốc" : "Milestone"}
                  </th>
                  <th className="px-2 py-2 font-semibold text-right">
                    {isVi ? "Cùng" : "Same"}
                  </th>
                  <th className="px-2 py-2 font-semibold text-right">
                    {isVi ? "Phôi" : "Any"}
                  </th>
                  <th className="px-2 py-2 font-semibold text-right">
                    {isVi ? "Tinh Chất" : "Essence"}
                  </th>
                  <th className="px-2 py-2 font-semibold text-right">
                    {isVi ? "Kế thừa" : "Stat"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {result.breakdown.map((row) => (
                  <tr key={row.breakIndex} className="hover:bg-background/60">
                    <td className="px-2.5 py-1.5 font-medium text-foreground whitespace-nowrap">
                      {isVi ? row.milestoneLabelVi : row.milestoneLabelEn}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums text-foreground">
                      {row.stepSame > 0 ? `+${row.stepSame}` : "-"}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums text-foreground">
                      {row.stepAny > 0 ? `+${row.stepAny}` : "-"}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums text-foreground">
                      {row.stepEssence > 0
                        ? formatCompactNumber(row.stepEssence)
                        : "-"}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                      {`${row.inheritancePct.toFixed(0)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative space-y-6">
      <CalculatorToolHeader
        code={tool.code}
        title={tool.title[locale]}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className={cn(
                CALC_MD3.chipButton,
                "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isVi ? "Đặt lại" : "Reset"}</span>
            </button>
            <CalculatorInfoPopover
              locale={locale}
              open={isInfoOpen}
              onOpenChange={setIsInfoOpen}
              triggerTestId="pet-breakthrough-info-trigger"
              title={
                isVi
                  ? "Cẩm Nang Đột Phá & Mốc Kỹ Năng"
                  : "Breakthrough Guide & Skill Milestones"
              }
              subtitle={petDisplayName}
              triggerLabel={
                isVi
                  ? "Mở thông tin hướng dẫn và mốc kỹ năng"
                  : "Open breakthrough guide and skill milestones"
              }
            >
              {infoContent}
            </CalculatorInfoPopover>
          </div>
        }
      />

      {/* Single-Layer MD3 Surface Card (Border depth <= 1) */}
      <section className={cn(CALC_MD3.surfaceCard, "space-y-5")}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Zone 2: Central Pet Identity & Evolution Preview */}
          <div
            className={cn(
              CALC_MD3.tonalGroup,
              "lg:col-span-4 p-4 flex flex-col justify-between gap-4"
            )}
          >
            <div className="space-y-3">
              <button
                type="button"
                data-testid="pet-picker-trigger"
                onClick={handleOpenPicker}
                aria-expanded={isPickerOpen}
                className="min-h-[44px] w-full flex items-center gap-3.5 rounded-2xl bg-background/80 p-3 text-left transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40 cursor-pointer"
              >
                <GameAssetFrame
                  src={targetAvatarPath}
                  alt={petDisplayName}
                  size="xl"
                  shape="item"
                  rarity={selectedPet.rarity}
                  faction={frameFaction}
                  showFactionBadge
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-heading text-base font-extrabold text-foreground">
                      {petDisplayName}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {`${factionDisplayName} • ${formatRarityLabel(selectedPet.rarity, isVi)}`}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                      {`F${result.targetForm} • ${formDisplayName}`}
                    </span>
                  </div>
                </div>
              </button>

              {selectedPet.breakProfile === "epic_fodder_only" && (
                <div
                  data-testid="pet-fodder-only-badge"
                  className="rounded-xl bg-amber-500/12 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-2"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-amber-500" />
                  <span>
                    {isVi
                      ? "Thú cưng đặc biệt: Chỉ dùng Phôi bất kỳ (0 bản sao)"
                      : "Special pet: Fodder-only (0 same copies required)"}
                  </span>
                </div>
              )}

              {/* Stat & Level Cap Delta */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className={cn(CALC_MD3.tonalTile, "p-3 space-y-1")}>
                  <span className="block text-xs text-muted-foreground">
                    {isVi ? "Kế thừa chỉ số" : "Stat Transfer"}
                  </span>
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="font-mono text-sm font-extrabold tabular-nums text-foreground">
                      {`${result.currentInheritancePct.toFixed(0)}% → ${result.targetInheritancePct.toFixed(0)}%`}
                    </span>
                  </div>
                  <span className="inline-block font-mono text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {`+${result.statGainPct.toFixed(0)}%`}
                  </span>
                </div>

                <div className={cn(CALC_MD3.tonalTile, "p-3 space-y-1")}>
                  <span className="block text-xs text-muted-foreground">
                    {isVi ? "Trần cấp độ" : "Level Cap"}
                  </span>
                  <div className="font-mono text-sm font-extrabold tabular-nums text-foreground">
                    {`Lv.${fromMilestoneMeta.maxPetLevel} → Lv.${toMilestoneMeta.maxPetLevel}`}
                  </div>
                  <span className="block text-xs font-medium text-amber-700 dark:text-amber-300">
                    {toMilestoneLabel.full}
                  </span>
                </div>
              </div>
            </div>

            {/* Inline trigger for (i) Skill & Form Milestones */}
            <button
              type="button"
              data-testid="pet-open-skill-guide-btn"
              onClick={() => setIsInfoOpen(true)}
              className="min-h-[44px] w-full flex items-center justify-between gap-2 rounded-xl bg-amber-500/12 px-3.5 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>
                  {isVi
                    ? "Mốc Kỹ Năng & Hình Thái"
                    : "Skill & Form Milestones"}
                </span>
              </span>
              <span className="rounded-md bg-background/80 px-2 py-0.5 font-mono text-xs font-bold text-foreground tabular-nums">
                {`${unlockedMilestonesInRange}/${skillMilestones.length}`}
              </span>
            </button>
          </div>

          {/* Zone 3: Dual-Point Clean Star Track */}
          <div className="lg:col-span-8 flex flex-col">
            <PetBreakthroughStarTrack
              minBreak={selectedPet.originBreak}
              maxBreak={selectedPet.maxBreak}
              fromBreak={result.fromBreak}
              toBreak={result.toBreak}
              profile={selectedPet.breakProfile}
              locale={locale}
              onChangeRange={(nextFrom, nextTo) => {
                setFromBreak(nextFrom);
                setToBreak(nextTo);
              }}
              onOpenSkillGuide={() => setIsInfoOpen(true)}
            />
          </div>
        </div>

        {/* Zone 4: Unified 3 Resource Rows (Required | Bag Owned K/M | Status) */}
        <div className={cn(CALC_MD3.tonalGroup, "p-4 space-y-3")}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-sm sm:text-base font-bold text-foreground">
              {isVi
                ? "Tài Nguyên Đột Phá & Kho Túi"
                : "Breakthrough Materials & Inventory"}
            </h2>
            <span className="text-xs text-muted-foreground">
              {isVi
                ? "Hỗ trợ nhập nhanh K / M (ví dụ: 10k, 1.5m)"
                : "Supports quick K / M shorthand (e.g. 10k, 1.5m)"}
            </span>
          </div>

          <div className="divide-y divide-border/40 rounded-2xl bg-background/75">
            {resourceRows.map((row) => {
              const surplus = Math.max(0, row.owned - row.required);
              const isReady = row.missing === 0;
              return (
                <div
                  key={row.key}
                  className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 p-3.5"
                >
                  {/* Material Asset + Name */}
                  <div className="sm:col-span-4 flex items-center gap-3 min-w-0">
                    <GameAssetFrame
                      src={row.mat.iconPath}
                      alt={row.label}
                      size="md"
                      shape="item"
                      rarity={row.mat.rarity}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {row.label}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {row.subLabel}
                      </p>
                    </div>
                  </div>

                  {/* Required Total */}
                  <div
                    data-testid={`pet-required-${row.key}`}
                    className="sm:col-span-3 flex sm:flex-col items-baseline sm:items-end justify-between gap-1"
                  >
                    <span className="text-xs text-muted-foreground sm:hidden">
                      {isVi ? "Tổng cần" : "Required"}
                    </span>
                    <div className="text-right">
                      <span className="block font-mono text-lg font-extrabold tabular-nums text-foreground leading-none">
                        {formatCompactNumber(row.required)}
                      </span>
                      <span className="mt-0.5 block font-mono text-xs tabular-nums text-muted-foreground">
                        {formatExactNumber(row.required)}
                      </span>
                    </div>
                  </div>

                  {/* Bag Input (K/M) */}
                  <div className="sm:col-span-3">
                    <label
                      htmlFor={`pet-owned-${row.key}`}
                      className="sr-only"
                    >
                      {isVi ? `${row.label} đang có` : `Owned ${row.label}`}
                    </label>
                    <Input
                      id={`pet-owned-${row.key}`}
                      data-testid={`pet-owned-${row.key}-input`}
                      type="text"
                      inputMode="decimal"
                      value={row.ownedInput}
                      onChange={(e) => row.onInputChange(e.target.value)}
                      placeholder={row.key === "essence" ? "10k" : "0"}
                      aria-label={
                        isVi ? `${row.label} đang có` : `Owned ${row.label}`
                      }
                      className={CALC_MD3.dataInput}
                    />
                  </div>

                  {/* Missing / Ready Status */}
                  <div
                    data-testid={`pet-status-${row.key}`}
                    className="sm:col-span-2 flex justify-end"
                  >
                    {isReady ? (
                      <div className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>
                          {row.required === 0
                            ? isVi
                              ? "Đủ"
                              : "Ready"
                            : isVi
                              ? "Đủ"
                              : "Ready"}
                        </span>
                        {surplus > 0 && (
                          <span className="font-mono font-bold tabular-nums">
                            {`+${formatCompactNumber(surplus)}`}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-rose-500/12 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{isVi ? "Thiếu" : "Need"}</span>
                        <span className="font-mono font-bold tabular-nums">
                          {formatCompactNumber(row.missing)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2-Step Sequential Pet Picker Overlay */}
      {isPickerOpen && (
        <div
          data-md3-overlay="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setIsPickerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isVi ? "Chọn Thú Cưng" : "Select Pet"}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              CALC_MD3.overlayCard,
              "w-full max-w-xl p-4 sm:p-5 space-y-4 max-h-[85vh] overflow-y-auto"
            )}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/50">
              <div className="flex items-center gap-2 min-w-0">
                {pickerStep === 2 && (
                  <button
                    type="button"
                    onClick={() => setPickerStep(1)}
                    aria-label={isVi ? "Quay lại chọn hệ" : "Back to factions"}
                    className={cn(
                      CALC_MD3.iconButton,
                      "bg-muted/60 text-foreground hover:bg-muted"
                    )}
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-amber-600 dark:text-amber-400">
                    {pickerStep === 1
                      ? isVi
                        ? "Bước 1/2 • Chọn Hệ Thú Cưng"
                        : "Step 1/2 • Choose Faction"
                      : isVi
                        ? "Bước 2/2 • Chọn Thú Cưng"
                        : "Step 2/2 • Choose Pet"}
                  </span>
                  <h3 className="font-heading text-base font-bold text-foreground truncate">
                    {pickerStep === 1
                      ? isVi
                        ? "Danh Mục Hệ Thú Cưng"
                        : "Pet Faction Directory"
                      : isVi
                        ? FACTION_METADATA.find((f) => f.id === pickerFaction)?.labelVi
                        : FACTION_METADATA.find((f) => f.id === pickerFaction)?.labelEn}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsPickerOpen(false)}
                aria-label={isVi ? "Đóng bộ chọn" : "Close picker"}
                className={cn(
                  CALC_MD3.iconButton,
                  "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {pickerStep === 1 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {factionGroups.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => {
                      setPickerFaction(group.id);
                      setPickerStep(2);
                    }}
                    className={cn(
                      CALC_MD3.tonalTile,
                      "min-h-[60px] flex items-center justify-between gap-3 p-4 text-left hover:bg-muted transition-colors cursor-pointer"
                    )}
                  >
                    <div>
                      <span className="block font-heading text-sm font-bold text-foreground">
                        {isVi ? group.labelVi : group.labelEn}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {isVi ? "Chạm để xem danh sách" : "Tap to browse pets"}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "rounded-lg px-2.5 py-1 font-mono text-xs font-bold tabular-nums",
                        group.badgeClass
                      )}
                    >
                      {group.pets.length}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeFactionPets.map((pet) => {
                  const isSelected = pet.id === selectedPet.id;
                  const pName = isVi ? pet.nameVi : pet.nameEn;
                  return (
                    <button
                      key={pet.id}
                      type="button"
                      onClick={() => handleSelectPet(pet)}
                      className={cn(
                        "min-h-[60px] flex items-center gap-3 rounded-xl p-2.5 text-left transition-colors cursor-pointer",
                        isSelected ? CALC_MD3.tileSelected : CALC_MD3.tonalTile
                      )}
                    >
                      <GameAssetFrame
                        src={pet.avatarPath}
                        alt={pName}
                        size="md"
                        shape="item"
                        rarity={pet.rarity}
                        faction={toFrameFaction(pet.faction)}
                        showFactionBadge
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-heading text-sm font-bold text-foreground">
                            {pName}
                          </span>
                          {pet.isNew && (
                            <span className="shrink-0 rounded-sm bg-emerald-500/20 px-1.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                              NEW
                            </span>
                          )}
                        </div>
                        <span className="block text-xs text-muted-foreground truncate">
                          {pet.breakProfile === "epic_fodder_only"
                            ? isVi
                              ? "Chỉ dùng Phôi"
                              : "Fodder-only"
                            : formatRarityLabel(pet.rarity, isVi)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
