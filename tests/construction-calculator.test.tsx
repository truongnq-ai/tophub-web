import React from "react";
import fs from "node:fs";
import path from "node:path";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  getAdjacentCalculatorTools,
  getCalculatorToolBySlug,
} from "@/content/calculators/registry";
import {
  CONSTRUCTION_ATTRIBUTES,
  CONSTRUCTION_BUILDINGS,
  CONSTRUCTION_EXTRA_RESOURCE_META,
  DEFAULT_CONSTRUCTION_GLOBAL_BUFFS,
  aggregateConstructionQueues,
  applyAllianceHelpsToStep,
  computeQueueUpgradePlan,
  formatBuildDuration,
} from "@/content/calculators/construction-data";
import { ConstructionCalculator } from "@/components/calculators/construction-calculator";
import {
  VI_DIACRITIC_REGEX,
  findMicroTextElements,
  findMonoElementsWithVietnamese,
  getMaxBorderedContainerDepth,
} from "./utils/md3-audit";

describe("8.1 Xây dựng (Construction Multi-Queue Planner)", () => {
  it("updates calculator 8.1 slug to 'construction' (with 'main-castle' alias) and title '8.1 Xây dựng'", () => {
    const found = getCalculatorToolBySlug("castle-tech", "construction");
    expect(found).not.toBeNull();
    expect(found?.tool.code).toBe("8.1");
    expect(found?.tool.slug).toBe("construction");
    expect(found?.tool.status).toBe("ready");
    expect(found?.tool.title.vi).toBe("8.1 Xây dựng");
    expect(found?.tool.title.en).toBe("8.1 Construction");
    expect(VI_DIACRITIC_REGEX.test(found?.tool.title.en ?? "")).toBe(false);
    expect(VI_DIACRITIC_REGEX.test(found?.tool.fullTitle.en ?? "")).toBe(false);

    const aliasFound = getCalculatorToolBySlug("castle-tech", "main-castle");
    expect(aliasFound?.tool.slug).toBe("construction");

    const adjCanonical = getAdjacentCalculatorTools("castle-tech", "construction");
    const adjAlias = getAdjacentCalculatorTools("castle-tech", "main-castle");
    expect(adjCanonical.next?.code).toBe("8.2");
    expect(adjAlias.next?.code).toBe("8.2");
  });

  it("loads 44 permanent Main City buildings with verified disk icons and clean English strings", () => {
    expect(CONSTRUCTION_BUILDINGS.length).toBe(44);
    expect(CONSTRUCTION_BUILDINGS.every((b) => b.scope === "permanent")).toBe(
      true
    );

    const castle = CONSTRUCTION_BUILDINGS.find((b) => b.id === 117);
    const tavern = CONSTRUCTION_BUILDINGS.find((b) => b.id === 115);
    const sawmill = CONSTRUCTION_BUILDINGS.find((b) => b.id === 106);
    const stoneMine = CONSTRUCTION_BUILDINGS.find((b) => b.id === 107);
    const rubyMine = CONSTRUCTION_BUILDINGS.find((b) => b.id === 152);
    const ranch = CONSTRUCTION_BUILDINGS.find((b) => b.id === 110);
    const radiance = CONSTRUCTION_BUILDINGS.find((b) => b.id === 169);
    const lordHall = CONSTRUCTION_BUILDINGS.find((b) => b.id === 145);

    expect(castle?.maxLevel).toBe(80);
    expect(tavern?.maxLevel).toBe(40);
    expect(sawmill?.maxLevel).toBe(55);
    expect(stoneMine?.maxLevel).toBe(55);
    expect(rubyMine?.maxLevel).toBe(55);
    expect(ranch?.maxLevel).toBe(55);
    expect(radiance?.maxLevel).toBe(15);
    expect(lordHall?.maxLevel).toBe(40);

    const publicDir = path.resolve(__dirname, "../public");
    for (const b of CONSTRUCTION_BUILDINGS) {
      expect(VI_DIACRITIC_REGEX.test(b.name.en), `Dirty EN name: ${b.id}`).toBe(false);
      expect(VI_DIACRITIC_REGEX.test(b.description.en), `Dirty EN desc: ${b.id}`).toBe(false);
      const diskPath = path.join(publicDir, b.icon.replace(/^\//, ""));
      expect(fs.existsSync(diskPath), `Missing building icon: ${b.icon}`).toBe(
        true
      );
    }
    for (const attr of Object.values(CONSTRUCTION_ATTRIBUTES)) {
      expect(VI_DIACRITIC_REGEX.test(attr.en), `Dirty EN attr: ${attr.id}`).toBe(false);
    }
    expect(CONSTRUCTION_EXTRA_RESOURCE_META).toBeDefined();
    for (const meta of Object.values(CONSTRUCTION_EXTRA_RESOURCE_META)) {
      expect(
        VI_DIACRITIC_REGEX.test(meta.label.en),
        `Dirty EN extra item: ${meta.label.en}`
      ).toBe(false);
      const diskPath = path.join(publicDir, meta.icon.replace(/^\//, ""));
      expect(
        fs.existsSync(diskPath),
        `Missing extra item icon: ${meta.icon}`
      ).toBe(true);
    }
  });

  it("applies per-step alliance help formula (1% current progress, min 60s per help) accurately", () => {
    // 1. Long step (> 6000s): 1% compounding reduction per help
    expect(applyAllianceHelpsToStep(115983, 20)).toBe(94873);
    expect(applyAllianceHelpsToStep(115983, 21)).toBe(93925);
    // 2. Medium step (<= 6000s): minimum 60s reduction per help
    expect(applyAllianceHelpsToStep(3600, 20)).toBe(2400);
    // 3. Short step: clamps at 0 without going negative
    expect(applyAllianceHelpsToStep(500, 20)).toBe(0);
    // 4. Zero helps: returns exact effective time
    expect(applyAllianceHelpsToStep(115983, 0)).toBe(115983);
  });

  it("matches 100% of the in-game numbers for Quán Rượu Lv.33 ➔ Lv.34 without warehouse state", () => {
    const plan = computeQueueUpgradePlan(
      {
        queueId: "q-test",
        buildingId: 115,
        fromLevel: 33,
        toLevel: 34,
        multiplyBrillianceSubSteps: true,
        useNewServerPrerequisites: true,
      },
      DEFAULT_CONSTRUCTION_GLOBAL_BUFFS
    );

    expect(plan.currentFightforce).toBe(64300);
    expect(plan.deltaFightforce).toBe(7200);

    const cdAttr = plan.attributeGains.find((a) => a.attrId === 1124);
    const hpAttr = plan.attributeGains.find((a) => a.attrId === 104);
    expect(cdAttr?.currentValue).toBe(396);
    expect(cdAttr?.deltaValue).toBe(12);
    expect(hpAttr?.currentValue).toBe(1550);
    expect(hpAttr?.deltaValue).toBe(150);

    expect(plan.prerequisites).toEqual([
      expect.objectContaining({ buildingId: 117, requiredLevel: 34 }),
    ]);

    expect(plan.discountedCosts.timber).toBe(34_960_000);
    expect(plan.discountedCosts.stone).toBe(17_480_000);
    expect(plan.discountedCosts.ruby).toBe(1_909_500);

    expect(plan.baseTimeSeconds).toBe(253638);
    expect(formatBuildDuration(plan.baseTimeSeconds, "vi")).toBe("2Ngày 22:27:18");
    expect(plan.effectiveTimeSeconds).toBe(115983);
    expect(formatBuildDuration(plan.effectiveTimeSeconds, "vi")).toBe("1Ngày 08:13:03");
    expect(plan.helpedTimeSeconds).toBe(94873);
    expect(formatBuildDuration(plan.helpedTimeSeconds, "vi")).toBe("1Ngày 02:21:13");
    expect(plan.savedTimeSeconds).toBe(253638 - 94873);
    expect(formatBuildDuration(plan.savedTimeSeconds, "vi")).toBe("1Ngày 20:06:05");
    expect(plan.instantDiamonds).toBe(38661);
  });

  it("renders default 2 construction queues, standardized 4-column headers without 'Cột X •', omits the warehouse inventory panel, and passes MD3 guardrails", () => {
    const found = getCalculatorToolBySlug("castle-tech", "construction")!;
    const { container } = render(
      <ConstructionCalculator
        zone={found.zone}
        category={found.category}
        tool={found.tool}
        locale="vi"
      />
    );

    expect(screen.getAllByTestId("construction-queue-card").length).toBe(2);
    expect(screen.queryByText(/Kho tài nguyên hiện có/i)).toBeNull();
    expect(screen.queryByText(/Nhập Kho Tài Nguyên/i)).toBeNull();

    // Standardized 4 column headers without "Cột 1..4 •" prefixes
    expect(screen.queryByText(/Cột 1 •/i)).toBeNull();
    expect(screen.queryByText(/Cột 2 •/i)).toBeNull();
    expect(screen.queryByText(/Cột 3 •/i)).toBeNull();
    expect(screen.queryByText(/Cột 4 •/i)).toBeNull();
    expect(screen.getAllByText("Công trình").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Uy Thế & Thuộc Tính").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Điều Kiện").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Thời Gian").length).toBeGreaterThanOrEqual(2);

    // Effective Time & Alliance Help Time assertions
    expect(screen.getAllByText("Thời gian thực tế").length).toBe(2);
    expect(screen.queryByText(/Bắt đầu \(Thời gian thực tế\)/i)).toBeNull();
    expect(screen.getAllByText("Sau trợ giúp 20/20").length).toBe(2);
    expect(screen.getByTestId("queue-1-helped-time").textContent).toBe(
      "1Ngày 02:21:13"
    );

    fireEvent.click(screen.getByTestId("buff-help-count-increase"));
    expect(screen.getAllByText("Sau trợ giúp 21/21").length).toBe(2);
    expect(screen.getByTestId("queue-1-helped-time").textContent).toBe(
      "1Ngày 02:05:25"
    );

    const addBtn = screen.getByTestId("add-construction-queue-btn");
    fireEvent.click(addBtn);
    expect(screen.getAllByTestId("construction-queue-card").length).toBe(3);

    const removeBtn = screen.getByTestId("remove-construction-queue-btn");
    fireEvent.click(removeBtn);
    expect(screen.getAllByTestId("construction-queue-card").length).toBe(2);

    expect(getMaxBorderedContainerDepth(container)).toBeLessThanOrEqual(1);
    expect(findMicroTextElements(container)).toEqual([]);
    expect(findMonoElementsWithVietnamese(container)).toEqual([]);
  });

  it("renders 100% English strings with zero Vietnamese diacritics when locale='en'", () => {
    const found = getCalculatorToolBySlug("castle-tech", "construction")!;
    const { container } = render(
      <ConstructionCalculator
        zone={found.zone}
        category={found.category}
        tool={found.tool}
        locale="en"
      />
    );

    const text = container.textContent ?? "";
    expect(VI_DIACRITIC_REGEX.test(text)).toBe(false);
    expect(screen.getAllByText("Effective Time").length).toBe(2);
    expect(screen.getAllByText("After Help 20/20").length).toBe(2);
    expect(getMaxBorderedContainerDepth(container)).toBeLessThanOrEqual(1);
  });

  it("reflects updated Meta.bytes v1.0.44471 data for Castle Lv.60-79 prereqs, Hero Cap 235->250, and Ruby Mine Lv.40-55 Brilliance", () => {
    const castlePlan = computeQueueUpgradePlan(
      {
        queueId: "q-castle-60",
        buildingId: 117,
        fromLevel: 60,
        toLevel: 80,
        multiplyBrillianceSubSteps: true,
        useNewServerPrerequisites: false,
      },
      DEFAULT_CONSTRUCTION_GLOBAL_BUFFS
    );
    expect(
      castlePlan.prerequisites.map((p) => p.buildingId).sort((a, b) => a - b)
    ).toEqual([128, 129]);
    const capAttr = castlePlan.attributeGains.find((a) => a.attrId === 1098);
    expect(capAttr?.currentValue).toBe(235);
    expect(capAttr?.targetValue).toBe(250);

    const rubyPlan = computeQueueUpgradePlan(
      {
        queueId: "q-ruby-55",
        buildingId: 152,
        fromLevel: 40,
        toLevel: 55,
        multiplyBrillianceSubSteps: true,
        useNewServerPrerequisites: false,
      },
      DEFAULT_CONSTRUCTION_GLOBAL_BUFFS
    );
    expect(rubyPlan.hasBrillianceSteps).toBe(true);
    expect(rubyPlan.discountedCosts.dragonEssence).toBe(2000);
    const outputAttr = rubyPlan.attributeGains.find((a) => a.attrId === 9001);
    expect(outputAttr?.currentValue).toBe(80);
    expect(outputAttr?.targetValue).toBe(170);
  });

  it("computes and aggregates extraCosts without applying Timber/Stone/Ruby discount for Lord Hall (145)", () => {
    const plan = computeQueueUpgradePlan(
      {
        queueId: "q-lord-hall",
        buildingId: 145,
        fromLevel: 1,
        toLevel: 40,
        multiplyBrillianceSubSteps: true,
        useNewServerPrerequisites: false,
      },
      { ...DEFAULT_CONSTRUCTION_GLOBAL_BUFFS, costReductionPct: 10 }
    );
    const medalCost = plan.extraCosts.find((c) => c.itemId === 12210200);
    expect(medalCost?.baseRequired).toBe(260900);
    expect(medalCost?.required).toBe(260900);

    const summary = aggregateConstructionQueues([plan]);
    expect(
      summary.totalExtraCosts.find((c) => c.itemId === 12210200)?.required
    ).toBe(260900);
  });

  it("displays dynamic Brilliance tier label (HH3) instead of hardcoded HH8 on Lv.55 buildings", () => {
    const found = getCalculatorToolBySlug("castle-tech", "construction")!;
    render(
      <ConstructionCalculator
        zone={found.zone}
        category={found.category}
        tool={found.tool}
        locale="vi"
      />
    );
    fireEvent.click(screen.getByTestId("queue-1-change-building-btn"));
    fireEvent.click(screen.getByText("Khu Đốn Gỗ"));
    expect(screen.getByText("Max Lv.55 (HH3)")).toBeTruthy();
    expect(screen.queryByText("Max Lv.55 (HH8)")).toBeNull();
  });
});
