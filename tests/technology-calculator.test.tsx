import fs from "node:fs";
import path from "node:path";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  getAdjacentCalculatorTools,
  getCalculatorToolBySlug,
} from "@/content/calculators/registry";
import {
  TECHNOLOGY_BRANCHES,
  TECHNOLOGY_NODES,
  DEFAULT_TECH_GLOBAL_BUFFS,
  computeTechQueueUpgradePlan,
  aggregateTechQueues,
} from "@/content/calculators/technology-data";
import { TechnologyCalculator } from "@/components/calculators/technology-calculator";
import {
  VI_DIACRITIC_REGEX,
  findMicroTextElements,
  findMonoElementsWithVietnamese,
  getMaxBorderedContainerDepth,
} from "./utils/md3-audit";

describe("8.2 Công nghệ (Technology Dual-Queue Research Planner)", () => {
  it("updates calculator 8.2 slug to 'technology' (with 'tech-brilliance' alias), status 'ready', and title '8.2 Công nghệ'", () => {
    const found = getCalculatorToolBySlug("castle-tech", "technology");
    expect(found).not.toBeNull();
    expect(found?.tool.code).toBe("8.2");
    expect(found?.tool.slug).toBe("technology");
    expect(found?.tool.status).toBe("ready");
    expect(found?.tool.title.vi).toBe("8.2 Công nghệ");
    expect(found?.tool.title.en).toBe("8.2 Technology");
    expect(VI_DIACRITIC_REGEX.test(found?.tool.title.en ?? "")).toBe(false);
    expect(VI_DIACRITIC_REGEX.test(found?.tool.fullTitle.en ?? "")).toBe(false);

    const aliasFound = getCalculatorToolBySlug("castle-tech", "tech-brilliance");
    expect(aliasFound?.tool.slug).toBe("technology");

    const adjCanonical = getAdjacentCalculatorTools("castle-tech", "technology");
    const adjAlias = getAdjacentCalculatorTools("castle-tech", "tech-brilliance");
    expect(adjCanonical.prev?.code).toBe("8.1");
    expect(adjCanonical.next?.code).toBe("8.3");
    expect(adjAlias.prev?.code).toBe("8.1");
  });

  it("loads all 9 Research Cottage branches (4 Basic + 4 Advanced + 1 Season S1) and 222 nodes with verified disk icons", () => {
    expect(TECHNOLOGY_BRANCHES.length).toBe(9);
    expect(TECHNOLOGY_BRANCHES.filter((b) => b.tier === "basic").length).toBe(4);
    expect(TECHNOLOGY_BRANCHES.filter((b) => b.tier === "advanced").length).toBe(4);
    const seasonBranches = TECHNOLOGY_BRANCHES.filter((b) => b.tier === "season");
    expect(seasonBranches.length).toBe(1);
    expect(seasonBranches[0]?.id).toBe(501);
    expect(seasonBranches[0]?.seasonNumber).toBe(1);
    expect(TECHNOLOGY_NODES.length).toBe(222);

    const publicDir = path.resolve(__dirname, "../public");
    for (const branch of TECHNOLOGY_BRANCHES) {
      expect(VI_DIACRITIC_REGEX.test(branch.name.en)).toBe(false);
      expect(VI_DIACRITIC_REGEX.test(branch.description.en)).toBe(false);
      const diskPath = path.join(publicDir, branch.icon.replace(/^\//, ""));
      expect(fs.existsSync(diskPath), `Missing branch icon: ${branch.icon}`).toBe(true);
    }

    for (const node of TECHNOLOGY_NODES) {
      expect([1, 2, 3]).toContain(node.col);
      expect(node.row).toBeGreaterThanOrEqual(1);
      expect(node.maxLevel).toBeGreaterThanOrEqual(1);
      expect(node.icon.startsWith("/images/tech/research/")).toBe(true);
      expect(VI_DIACRITIC_REGEX.test(node.name.en)).toBe(false);
      if (node.description) {
        expect(VI_DIACRITIC_REGEX.test(node.description.en)).toBe(false);
      }
      const diskPath = path.join(publicDir, node.icon.replace(/^\//, ""));
      expect(fs.existsSync(diskPath), `Missing node icon: ${node.icon}`).toBe(true);
    }
  });

  it("computes exact costs, fightforce, attributes, and multi-parent prerequisites from Meta.bytes", () => {
    // Node 213001: Tốc độ Xây I (Lv.0 -> Lv.5)
    const planSingle = computeTechQueueUpgradePlan(
      {
        queueId: "tech-q1",
        nodeId: 213001,
        fromLevel: 0,
        toLevel: 5,
      },
      { researchSpeedPct: 0, costReductionPct: 0, helpCount: 2 }
    );

    expect(planSingle.currentFightforce).toBe(0);
    expect(planSingle.deltaFightforce).toBe(700);
    expect(planSingle.discountedCosts.timber).toBe(3300);
    expect(planSingle.discountedCosts.stone).toBe(3300);
    expect(planSingle.discountedCosts.ruby).toBe(6632);
    expect(planSingle.baseTimeSeconds).toBe(300 + 360 + 480 + 600 + 780);
    expect(planSingle.effectiveTimeSeconds).toBe(2520);
    // 5 steps reduced by 2 helps * 60s = 120s each -> 2520 - 600 = 1920s
    expect(planSingle.helpedTimeSeconds).toBe(1920);
    expect(planSingle.savedTimeSeconds).toBe(600);
    expect(planSingle.attributeGains[0]?.currentValue).toBe(0);
    expect(planSingle.attributeGains[0]?.deltaValue).toBe(5);

    const planWith20Helps = computeTechQueueUpgradePlan(
      {
        queueId: "tech-q1",
        nodeId: 213001,
        fromLevel: 0,
        toLevel: 5,
      },
      { researchSpeedPct: 0, costReductionPct: 0, helpCount: 20 }
    );
    expect(planWith20Helps.helpedTimeSeconds).toBe(0);
    expect(planWith20Helps.savedTimeSeconds).toBe(2520);

    // Node 213004: Tốc độ Nghiên Cứu I (col=2 converging node requiring 213002 & 213003)
    const planConverge = computeTechQueueUpgradePlan(
      {
        queueId: "tech-q2",
        nodeId: 213004,
        fromLevel: 0,
        toLevel: 5,
      },
      DEFAULT_TECH_GLOBAL_BUFFS
    );
    expect(planConverge.prerequisites.map((p) => p.nodeId).sort()).toEqual([
      213002,
      213003,
    ]);
    expect(planConverge.requiredCottageLevel).toBe(4);

    const summary = aggregateTechQueues([planSingle, planConverge]);
    expect(summary.totalQueues).toBe(2);
    expect(summary.totalDeltaFightforce).toBe(
      planSingle.deltaFightforce + planConverge.deltaFightforce
    );
  });

  it("renders fixed 2 research queues, standardized 4-column headers without 'Cột X •', cross-queue 'Đến' button, and 3-column tree modal", () => {
    const found = getCalculatorToolBySlug("castle-tech", "technology")!;
    const { container } = render(
      <TechnologyCalculator
        zone={found.zone}
        category={found.category}
        tool={found.tool}
        locale="vi"
      />
    );

    // Fixed 2 queues (no add/remove queue buttons)
    expect(screen.getAllByTestId("technology-queue-card").length).toBe(2);
    expect(screen.queryByTestId("add-technology-queue-btn")).toBeNull();
    expect(screen.queryByTestId("remove-technology-queue-btn")).toBeNull();

    // Standardized 4 column headers without "Cột 1..4 •"
    expect(screen.queryByText(/Cột 1 •/i)).toBeNull();
    expect(screen.queryByText(/Cột 2 •/i)).toBeNull();
    expect(screen.queryByText(/Cột 3 •/i)).toBeNull();
    expect(screen.queryByText(/Cột 4 •/i)).toBeNull();
    expect(screen.getAllByText("Công nghệ").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Uy Thế & Thuộc Tính").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Điều Kiện").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Thời Gian").length).toBeGreaterThanOrEqual(2);

    // Effective Time & Alliance Help Time assertions
    expect(screen.getAllByText("Thời gian thực tế").length).toBe(2);
    expect(screen.queryByText(/Nghiên cứu \(Thời gian thực tế\)/i)).toBeNull();
    expect(screen.getAllByText("Sau trợ giúp 20/20").length).toBe(2);
    expect(screen.getByTestId("tech-queue-1-helped-time")).not.toBeNull();

    fireEvent.click(screen.getByTestId("tech-buff-help-increase"));
    expect(screen.getAllByText("Sau trợ giúp 21/21").length).toBe(2);

    // Open Tech Tree Picker Modal for Queue 1
    fireEvent.click(screen.getByTestId("tech-queue-1-open-picker-btn"));
    expect(screen.getByTestId("technology-picker-modal")).not.toBeNull();
    expect(screen.getAllByTestId("tech-branch-card").length).toBe(9);
    expect(screen.getByTestId("tech-tree-3col-grid")).not.toBeNull();

    // Select converging node 213004 (Tốc độ Nghiên Cứu I) in Queue 1
    fireEvent.click(screen.getByTestId("tech-tree-node-213004"));
    expect(screen.queryByTestId("technology-picker-modal")).toBeNull();

    // Click "Đến" on prerequisite in Queue 1 -> assigns to Queue 2
    const goButtons = screen.getAllByTestId(/tech-prereq-go-btn-/);
    expect(goButtons.length).toBeGreaterThan(0);
    fireEvent.click(goButtons[0]!);

    // MD3 Guardrails
    expect(getMaxBorderedContainerDepth(container)).toBeLessThanOrEqual(1);
    expect(findMicroTextElements(container)).toEqual([]);
    expect(findMonoElementsWithVietnamese(container)).toEqual([]);
  });

  it("renders 100% English strings with zero Vietnamese diacritics when locale='en'", () => {
    const found = getCalculatorToolBySlug("castle-tech", "technology")!;
    const { container } = render(
      <TechnologyCalculator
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

  it("computes exact S1 Season Tech costs, attributes, and unlock descriptions (5010102 & 5010302)", () => {
    const s1EntryPlan = computeTechQueueUpgradePlan(
      {
        queueId: "tech-s1-1",
        nodeId: 5010102,
        fromLevel: 0,
        toLevel: 5,
      },
      { researchSpeedPct: 0, costReductionPct: 0, helpCount: 0 }
    );
    expect(s1EntryPlan.branch.id).toBe(501);
    expect(s1EntryPlan.branch.tier).toBe("season");
    expect(s1EntryPlan.requiredCottageLevel).toBe(20);
    expect(s1EntryPlan.deltaFightforce).toBe(300);
    expect(s1EntryPlan.discountedCosts.timber).toBe(115850);
    expect(s1EntryPlan.discountedCosts.stone).toBe(115850);
    expect(s1EntryPlan.discountedCosts.ruby).toBe(167915);
    expect(s1EntryPlan.baseTimeSeconds).toBe(20827);
    expect(s1EntryPlan.attributeGains.map((a) => [a.attrId, a.deltaValue])).toEqual([
      [1148, 10],
      [1151, 50],
    ]);

    const s1UnlockPlan = computeTechQueueUpgradePlan(
      {
        queueId: "tech-s1-2",
        nodeId: 5010302,
        fromLevel: 0,
        toLevel: 2,
      },
      DEFAULT_TECH_GLOBAL_BUFFS
    );
    expect(s1UnlockPlan.attributeGains).toEqual([]);
    expect(s1UnlockPlan.node.description?.vi.length).toBeGreaterThan(0);
    expect(s1UnlockPlan.node.description?.en.length).toBeGreaterThan(0);
    expect(s1UnlockPlan.prerequisites.map((p) => p.nodeId).sort()).toEqual([
      5010201,
      5010203,
    ]);
  });

  it("renders Tier 3 Season S1 branch, distinguishes duplicate search names with branch badges, and displays unlock description for 5010302", () => {
    const found = getCalculatorToolBySlug("castle-tech", "technology")!;
    const { container } = render(
      <TechnologyCalculator
        zone={found.zone}
        category={found.category}
        tool={found.tool}
        locale="vi"
      />
    );

    fireEvent.click(screen.getByTestId("tech-queue-1-open-picker-btn"));
    expect(screen.getAllByTestId("tech-branch-card").length).toBe(9);
    expect(screen.getByText(/Tầng Mùa Giải/i)).not.toBeNull();

    fireEvent.click(screen.getByTestId("tech-branch-label-501"));
    expect(screen.getByTestId("tech-tree-node-5010102")).not.toBeNull();

    const searchInput = screen.getByTestId("tech-picker-search-input");
    fireEvent.change(searchInput, { target: { value: "Tốc độ Nghiên Cứu I" } });
    expect(screen.getByTestId("tech-search-branch-badge-5010201")).not.toBeNull();
    expect(screen.getByTestId("tech-search-branch-badge-213004")).not.toBeNull();

    fireEvent.change(searchInput, { target: { value: "" } });
    fireEvent.click(screen.getByTestId("tech-branch-label-501"));
    fireEvent.click(screen.getByTestId("tech-tree-node-5010302"));
    expect(screen.getByTestId("tech-queue-1-unlock-desc")).not.toBeNull();
    expect(getMaxBorderedContainerDepth(container)).toBeLessThanOrEqual(1);
    expect(findMicroTextElements(container)).toEqual([]);
    expect(findMonoElementsWithVietnamese(container)).toEqual([]);
  });
});
