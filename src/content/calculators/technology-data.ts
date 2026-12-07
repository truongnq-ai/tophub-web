/**
 * AUTO-GENERATED FROM LOCAL UNITY CACHE (Meta.bytes v1.0.44016 & Locale_vi.bytes v1.0.44045)
 * Script: tophub-companion/scripts/export-technology-calculator-data.ts
 * Branches: 9 Research Cottage Trees (222 Nodes, 1205 Level Steps)
 */

import type { CalculatorLocale } from "./types";
import {
  ALLIANCE_HELP_MIN_SECONDS,
  ALLIANCE_HELP_RATE,
  CONSTRUCTION_RESOURCE_META,
  DEFAULT_ALLIANCE_HELP_COUNT,
  DIAMOND_ICON_PATH,
  MAX_ALLIANCE_HELP_COUNT,
  applyAllianceHelpsToStep,
  formatAttributeValue,
  formatBuildDuration,
  formatGameResourceCompact,
} from "./construction-data";

export {
  ALLIANCE_HELP_MIN_SECONDS,
  ALLIANCE_HELP_RATE,
  CONSTRUCTION_RESOURCE_META,
  DEFAULT_ALLIANCE_HELP_COUNT,
  DIAMOND_ICON_PATH,
  MAX_ALLIANCE_HELP_COUNT,
  applyAllianceHelpsToStep,
  formatAttributeValue,
  formatBuildDuration,
  formatGameResourceCompact,
};

export const RESEARCH_COTTAGE_BUILDING_ID = 136;
export const RESEARCH_COTTAGE_ICON_PATH = "/images/buildings/Building_Icon16.webp";

export type TechnologyBranchTier = "basic" | "advanced" | "season";
export type TechnologyResourceKey = "timber" | "stone" | "ruby";

export interface TechnologyBranchMeta {
  readonly id: number;
  readonly tier: TechnologyBranchTier;
  readonly seasonNumber?: number;
  readonly order: number;
  readonly name: Record<CalculatorLocale, string>;
  readonly description: Record<CalculatorLocale, string>;
  readonly icon: string;
  readonly nodeCount: number;
  readonly maxTotalLevels: number;
}

export interface TechnologyPrereqRef {
  readonly nodeId: number;
  readonly requiredLevel: number;
}

export interface TechnologyLevelStep {
  readonly lv: number;
  readonly cottageLv: number;
  readonly timeSec: number;
  readonly fightforce: number;
  readonly timber: number;
  readonly stone: number;
  readonly ruby: number;
  readonly prerequisites: readonly TechnologyPrereqRef[];
  readonly attr1Id: number;
  readonly attr1Delta: number;
  readonly attr2Id: number;
  readonly attr2Delta: number;
}

export interface TechnologyNodeMeta {
  readonly id: number;
  readonly branchId: number;
  readonly row: number;
  readonly col: 1 | 2 | 3;
  readonly maxLevel: number;
  readonly icon: string;
  readonly name: Record<CalculatorLocale, string>;
  readonly description?: Record<CalculatorLocale, string>;
  readonly levels: readonly TechnologyLevelStep[];
}

export type CompactTechLevelTuple = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  readonly (readonly [number, number])[],
  number,
  number,
  number,
  number,
];

interface CompactTechNodeEntry {
  readonly id: number;
  readonly branchId: number;
  readonly row: number;
  readonly col: 1 | 2 | 3;
  readonly maxLevel: number;
  readonly icon: string;
  readonly name: Record<CalculatorLocale, string>;
  readonly description?: Record<CalculatorLocale, string>;
  readonly levels: readonly CompactTechLevelTuple[];
}

function hydrateTechnologyNodes(
  raw: readonly CompactTechNodeEntry[]
): readonly TechnologyNodeMeta[] {
  return raw.map((n) => ({
    id: n.id,
    branchId: n.branchId,
    row: n.row,
    col: n.col,
    maxLevel: n.maxLevel,
    icon: n.icon,
    name: n.name,
    ...(n.description ? { description: n.description } : {}),
    levels: n.levels.map((t) => ({
      lv: t[0],
      cottageLv: t[1],
      timeSec: t[2],
      fightforce: t[3],
      timber: t[4],
      stone: t[5],
      ruby: t[6],
      prerequisites: t[7].map(([nodeId, requiredLevel]) => ({
        nodeId,
        requiredLevel,
      })),
      attr1Id: t[8],
      attr1Delta: t[9],
      attr2Id: t[10],
      attr2Delta: t[11],
    })),
  }));
}

export interface TechnologyGlobalBuffs {
  readonly researchSpeedPct: number;
  readonly costReductionPct: number;
  readonly helpCount?: number;
}

export interface TechnologyQueueState {
  readonly queueId: string;
  readonly nodeId: number;
  readonly fromLevel: number;
  readonly toLevel: number;
}

export interface TechnologyAttributeGain {
  readonly attrId: number;
  readonly label: Record<CalculatorLocale, string>;
  readonly isPercent: boolean;
  readonly currentValue: number;
  readonly targetValue: number;
  readonly deltaValue: number;
}

export interface TechnologyPrerequisiteStatus {
  readonly nodeId: number;
  readonly nodeName: Record<CalculatorLocale, string>;
  readonly nodeIcon: string;
  readonly branchId: number;
  readonly requiredLevel: number;
}

export interface TechnologyResourceStatus {
  readonly key: TechnologyResourceKey;
  readonly label: Record<CalculatorLocale, string>;
  readonly icon: string;
  readonly baseRequired: number;
  readonly required: number;
}

export interface TechnologyQueueUpgradePlan {
  readonly queueId: string;
  readonly node: TechnologyNodeMeta;
  readonly branch: TechnologyBranchMeta;
  readonly fromLevel: number;
  readonly toLevel: number;
  readonly currentFightforce: number;
  readonly targetFightforce: number;
  readonly deltaFightforce: number;
  readonly attributeGains: readonly TechnologyAttributeGain[];
  readonly requiredCottageLevel: number;
  readonly prerequisites: readonly TechnologyPrerequisiteStatus[];
  readonly baseCosts: Record<TechnologyResourceKey, number>;
  readonly discountedCosts: Record<TechnologyResourceKey, number>;
  readonly resourceStatuses: readonly TechnologyResourceStatus[];
  readonly baseTimeSeconds: number;
  readonly effectiveTimeSeconds: number;
  readonly helpedTimeSeconds: number;
  readonly savedTimeSeconds: number;
  readonly instantDiamonds: number;
}

export interface TechnologyGlobalSummary {
  readonly totalQueues: number;
  readonly totalBaseCosts: Record<TechnologyResourceKey, number>;
  readonly totalDiscountedCosts: Record<TechnologyResourceKey, number>;
  readonly totalDeltaFightforce: number;
  readonly totalInstantDiamonds: number;
  readonly parallelTimeSeconds: number;
  readonly totalSpeedupTimeSeconds: number;
  readonly maxRequiredCottageLevel: number;
}

export const DEFAULT_TECH_GLOBAL_BUFFS: TechnologyGlobalBuffs = {
  researchSpeedPct: 80,
  costReductionPct: 5,
  helpCount: DEFAULT_ALLIANCE_HELP_COUNT,
};

export const DEFAULT_TECH_QUEUES: readonly TechnologyQueueState[] = [
  {
    queueId: "tech-queue-1",
    nodeId: 213001,
    fromLevel: 0,
    toLevel: 5,
  },
  {
    queueId: "tech-queue-2",
    nodeId: 213004,
    fromLevel: 0,
    toLevel: 5,
  },
];

export const TECHNOLOGY_ATTRIBUTE_META: Record<
  number,
  {
    readonly label: Record<CalculatorLocale, string>;
    readonly isPercent: boolean;
  }
> = {
  "18": {
    "label": {
      "vi": "Tăng ST",
      "en": "Damage Increase"
    },
    "isPercent": true
  },
  "19": {
    "label": {
      "vi": "Giảm ST",
      "en": "Damage Reduction"
    },
    "isPercent": true
  },
  "45": {
    "label": {
      "vi": "Sát Thương PvP (khi Công Thành)",
      "en": "PvP Siege Damage"
    },
    "isPercent": true
  },
  "48": {
    "label": {
      "vi": "Giảm Sát Thương khi thủ thành Thế Giới",
      "en": "World Garrison DMG Reduction"
    },
    "isPercent": true
  },
  "57": {
    "label": {
      "vi": "Điểm Công Thành",
      "en": "Siege Points"
    },
    "isPercent": false
  },
  "68": {
    "label": {
      "vi": "Tăng ST (có hiệu lực với Thủ Lĩnh Mạo Hiểm)",
      "en": "Boss Damage Increase (Adventure)"
    },
    "isPercent": true
  },
  "69": {
    "label": {
      "vi": "Giảm ST (có hiệu lực với Thủ Lĩnh Mạo Hiểm)",
      "en": "Boss Damage Reduction (Adventure)"
    },
    "isPercent": true
  },
  "103": {
    "label": {
      "vi": "ATK Anh Hùng",
      "en": "Hero ATK"
    },
    "isPercent": true
  },
  "104": {
    "label": {
      "vi": "HP Anh Hùng",
      "en": "Hero HP"
    },
    "isPercent": true
  },
  "158": {
    "label": {
      "vi": "Tấn Công trong lúc cướp (khi Công Thành)",
      "en": "Siege Plunder ATK"
    },
    "isPercent": true
  },
  "159": {
    "label": {
      "vi": "HP trong lúc cướp (khi Công Thành)",
      "en": "Siege Plunder HP"
    },
    "isPercent": true
  },
  "1002": {
    "label": {
      "vi": "Tăng tốc độ hành quân PvE",
      "en": "PvE March Speed"
    },
    "isPercent": true
  },
  "1004": {
    "label": {
      "vi": "Tốc độ thu thập Gỗ",
      "en": "Timber Gathering Speed"
    },
    "isPercent": true
  },
  "1005": {
    "label": {
      "vi": "Tốc độ thu thập Đá",
      "en": "Stone Gathering Speed"
    },
    "isPercent": true
  },
  "1006": {
    "label": {
      "vi": "Tốc độ thu thập Ruby",
      "en": "Ruby Gathering Speed"
    },
    "isPercent": true
  },
  "1012": {
    "label": {
      "vi": "Bonus sản lượng Khu Đốn Gỗ",
      "en": "Lumber Mill Output Bonus"
    },
    "isPercent": true
  },
  "1014": {
    "label": {
      "vi": "Bonus sản lượng Khu Mỏ Đá",
      "en": "Quarry Output Bonus"
    },
    "isPercent": true
  },
  "1015": {
    "label": {
      "vi": "Thời Gian Xây Miễn Phí (giây)",
      "en": "Free Construction Time (sec)"
    },
    "isPercent": false
  },
  "1016": {
    "label": {
      "vi": "Tốc độ huấn luyện lính",
      "en": "Troop Training Speed"
    },
    "isPercent": true
  },
  "1017": {
    "label": {
      "vi": "Giới Hạn Huấn Luyện",
      "en": "Training Capacity"
    },
    "isPercent": false
  },
  "1018": {
    "label": {
      "vi": "Sức chứa lính (của mỗi phe)",
      "en": "Barracks Troop Capacity (per Faction)"
    },
    "isPercent": false
  },
  "1019": {
    "label": {
      "vi": "Giới Hạn Xuất Chinh",
      "en": "March Size Capacity"
    },
    "isPercent": false
  },
  "1022": {
    "label": {
      "vi": "Tốc độ trị liệu",
      "en": "Hospital Healing Speed"
    },
    "isPercent": true
  },
  "1032": {
    "label": {
      "vi": "Giới hạn sức chứa Bệnh Viện",
      "en": "Hospital Capacity"
    },
    "isPercent": false
  },
  "1033": {
    "label": {
      "vi": "Tốc độ nghiên cứu Công Nghệ",
      "en": "Tech Research Speed"
    },
    "isPercent": true
  },
  "1034": {
    "label": {
      "vi": "Tốc độ xây dựng",
      "en": "Construction Speed"
    },
    "isPercent": true
  },
  "1051": {
    "label": {
      "vi": "Số lượng thành viên tối đa trong Đại hội",
      "en": "Max Rally Members"
    },
    "isPercent": false
  },
  "1052": {
    "label": {
      "vi": "Tăng tải trọng của tất cả quân",
      "en": "All Troop Load Capacity"
    },
    "isPercent": true
  },
  "1060": {
    "label": {
      "vi": "Gia Tốc Công Nghệ Miễn Phí (giây)",
      "en": "Free Tech Speedup Time (sec)"
    },
    "isPercent": false
  },
  "1070": {
    "label": {
      "vi": "Số lần được trợ giúp",
      "en": "Guild Help Times"
    },
    "isPercent": false
  },
  "1072": {
    "label": {
      "vi": "Tăng Sản Lượng (Gỗ/Đá/Ruby/Thịt/H.Chương)",
      "en": "Resource Output Bonus (Timber/Stone/Ruby/Meat)"
    },
    "isPercent": true
  },
  "1076": {
    "label": {
      "vi": "Bonus tốc độ hành quân pvp",
      "en": "PvP March Speed Bonus"
    },
    "isPercent": true
  },
  "1079": {
    "label": {
      "vi": "Tăng điểm thu thập Quân Bị Hội và đánh Dã Quái (không phải Tập Kết)",
      "en": "GAR Gathering & Monster Hunt Points"
    },
    "isPercent": true
  },
  "1080": {
    "label": {
      "vi": "Tăng Điểm Công Trình Quân Bị Hội",
      "en": "GAR Construction Points Bonus"
    },
    "isPercent": true
  },
  "1081": {
    "label": {
      "vi": "Tăng Điểm Đào tạo Cuộc đua Vũ khí của Hội.",
      "en": "GAR Troop Training Points Bonus"
    },
    "isPercent": true
  },
  "1082": {
    "label": {
      "vi": "Tăng Điểm Chiêu Mộ Quân Bị Hội",
      "en": "GAR Hero Recruitment Points Bonus"
    },
    "isPercent": true
  },
  "1083": {
    "label": {
      "vi": "Tăng Điểm Công Nghệ Quân Bị Hội",
      "en": "GAR Technology Points Bonus"
    },
    "isPercent": true
  },
  "1085": {
    "label": {
      "vi": "Tăng điểm diệt địch của Hội",
      "en": "GAR Enemy Elimination Points Bonus"
    },
    "isPercent": true
  },
  "1086": {
    "label": {
      "vi": "Tăng Lv Huấn Luyện Lính Liên Minh",
      "en": "League Soldier Level Bonus"
    },
    "isPercent": false
  },
  "1087": {
    "label": {
      "vi": "Tăng Lv Huấn Luyện Lính Bộ Tộc",
      "en": "Horde Soldier Level Bonus"
    },
    "isPercent": false
  },
  "1088": {
    "label": {
      "vi": "Tăng Lv Huấn Luyện Lính Thiên Nhiên",
      "en": "Nature Soldier Level Bonus"
    },
    "isPercent": false
  },
  "1096": {
    "label": {
      "vi": "Số lượng kho bảo vệ",
      "en": "Warehouse Protected Resource Bonus"
    },
    "isPercent": true
  },
  "1118": {
    "label": {
      "vi": "Giảm Tỷ Lệ Lính Tử Trận (Khi Tấn Công)",
      "en": "Siege Attack Fatality Reduction"
    },
    "isPercent": true
  },
  "1121": {
    "label": {
      "vi": "Giảm tiêu hao xây dựng thành phố",
      "en": "City Construction Cost Reduction"
    },
    "isPercent": true
  },
  "1122": {
    "label": {
      "vi": "Giảm tiêu hao trị liệu",
      "en": "Hospital Healing Cost Reduction"
    },
    "isPercent": true
  },
  "1123": {
    "label": {
      "vi": "Tăng sản lượng Mỏ Ruby",
      "en": "Ruby Mine Output Bonus"
    },
    "isPercent": true
  },
  "1138": {
    "label": {
      "vi": "Vinh Quang Hội nhận được tăng",
      "en": "Guild Glory Gain Bonus"
    },
    "isPercent": true
  },
  "1148": {
    "label": {
      "vi": "Giảm khấu trừ nước Gió Bão Sa Mạc",
      "en": "Sandstorm Water Loss Reduction"
    },
    "isPercent": true
  },
  "1150": {
    "label": {
      "vi": "Exp nhận khi cống hiến cho Đại Cổ Thụ tăng",
      "en": "Great Tree Donation EXP Bonus"
    },
    "isPercent": true
  },
  "1151": {
    "label": {
      "vi": "Khi cấp độ công trình dưới 40, thì Tốc Độ Xây sẽ được tăng lên.",
      "en": "Construction Speed (Buildings Below Lv.40)"
    },
    "isPercent": true
  },
  "3018": {
    "label": {
      "vi": "Tăng ST của Anh Hùng Liên Minh",
      "en": "League Hero DMG Increase"
    },
    "isPercent": true
  },
  "3019": {
    "label": {
      "vi": "Giảm ST của Anh Hùng Liên Minh",
      "en": "League Hero DMG Reduction"
    },
    "isPercent": true
  },
  "3103": {
    "label": {
      "vi": "Tấn Công của Anh Hùng Liên Minh",
      "en": "League Hero ATK"
    },
    "isPercent": true
  },
  "3104": {
    "label": {
      "vi": "HP của Anh Hùng Liên Minh",
      "en": "League Hero HP"
    },
    "isPercent": true
  },
  "4018": {
    "label": {
      "vi": "Tăng ST của Anh Hùng Bộ Tộc",
      "en": "Horde Hero DMG Increase"
    },
    "isPercent": true
  },
  "4019": {
    "label": {
      "vi": "Giảm ST của Anh Hùng Bộ Tộc",
      "en": "Horde Hero DMG Reduction"
    },
    "isPercent": true
  },
  "4103": {
    "label": {
      "vi": "Tấn Công của Anh Hùng Bộ Tộc",
      "en": "Horde Hero ATK"
    },
    "isPercent": true
  },
  "4104": {
    "label": {
      "vi": "HP của Anh Hùng Bộ Tộc",
      "en": "Horde Hero HP"
    },
    "isPercent": true
  },
  "5018": {
    "label": {
      "vi": "Tăng ST của Anh Hùng Thiên Nhiên",
      "en": "Nature Hero DMG Increase"
    },
    "isPercent": true
  },
  "5019": {
    "label": {
      "vi": "Giảm ST của Anh Hùng Thiên Nhiên",
      "en": "Nature Hero DMG Reduction"
    },
    "isPercent": true
  },
  "5103": {
    "label": {
      "vi": "Tấn Công của Anh Hùng Thiên Nhiên",
      "en": "Nature Hero ATK"
    },
    "isPercent": true
  },
  "5104": {
    "label": {
      "vi": "HP của Anh Hùng Thiên Nhiên",
      "en": "Nature Hero HP"
    },
    "isPercent": true
  },
  "10103": {
    "label": {
      "vi": "Tấn Công của tất cả Lính",
      "en": "All Soldier ATK"
    },
    "isPercent": true
  },
  "10104": {
    "label": {
      "vi": "HP của tất cả Lính",
      "en": "All Soldier HP"
    },
    "isPercent": true
  },
  "10158": {
    "label": {
      "vi": "Tấn Công của tất cả Lính",
      "en": "All Soldier ATK (Global)"
    },
    "isPercent": true
  },
  "10159": {
    "label": {
      "vi": "HP của tất cả Lính",
      "en": "All Soldier HP (Global)"
    },
    "isPercent": true
  },
  "21007": {
    "label": {
      "vi": "+ATK Lính nếu tất cả anh hùng cùng phe",
      "en": "All Soldier ATK (Same-Faction Lineup)"
    },
    "isPercent": true
  },
  "21008": {
    "label": {
      "vi": "+HP Lính nếu tất cả anh hùng cùng phe",
      "en": "All Soldier HP (Same-Faction Lineup)"
    },
    "isPercent": true
  },
  "21009": {
    "label": {
      "vi": "+ATK Anh Hùng nếu tất cả anh hùng cùng phe",
      "en": "All Hero ATK (Same-Faction Lineup)"
    },
    "isPercent": true
  },
  "21010": {
    "label": {
      "vi": "+HP anh hùng nếu tất cả anh hùng cùng phe",
      "en": "All Hero HP (Same-Faction Lineup)"
    },
    "isPercent": true
  },
  "21023": {
    "label": {
      "vi": "+ATK Lính LM nếu tất cả anh hùng cùng phe",
      "en": "League Soldier ATK (Same-Faction Lineup)"
    },
    "isPercent": true
  },
  "21024": {
    "label": {
      "vi": "+HP Lính LM nếu tất cả anh hùng cùng phe",
      "en": "League Soldier HP (Same-Faction Lineup)"
    },
    "isPercent": true
  },
  "21025": {
    "label": {
      "vi": "+ATK Lính BT nếu tất cả anh hùng cùng phe",
      "en": "Horde Soldier ATK (Same-Faction Lineup)"
    },
    "isPercent": true
  },
  "21026": {
    "label": {
      "vi": "+HP Lính BT nếu tất cả anh hùng cùng phe",
      "en": "Horde Soldier HP (Same-Faction Lineup)"
    },
    "isPercent": true
  },
  "21027": {
    "label": {
      "vi": "+ATK Lính TN nếu tất cả anh hùng cùng phe",
      "en": "Nature Soldier ATK (Same-Faction Lineup)"
    },
    "isPercent": true
  },
  "21028": {
    "label": {
      "vi": "+HP Lính TN nếu tất cả anh hùng cùng phe",
      "en": "Nature Soldier HP (Same-Faction Lineup)"
    },
    "isPercent": true
  },
  "1100103": {
    "label": {
      "vi": "Tỷ lệ Tấn Công Mạo Hiểm",
      "en": "Adventure ATK Rate"
    },
    "isPercent": true
  },
  "1100104": {
    "label": {
      "vi": "Tỷ lệ HP Mạo Hiểm",
      "en": "Adventure HP Rate"
    },
    "isPercent": true
  },
  "1200105": {
    "label": {
      "vi": "Tăng ST lên Bạo Chúa Sa Mạc, Vua Hoang Vu",
      "en": "DMG vs Desert Tyrant & Wasteland King"
    },
    "isPercent": true
  },
  "1200113": {
    "label": {
      "vi": "Tăng Sát Thương Tập Kết",
      "en": "Rally DMG Increase"
    },
    "isPercent": true
  },
  "1200114": {
    "label": {
      "vi": "Giảm Sát Thương Tập Kết",
      "en": "Rally DMG Reduction"
    },
    "isPercent": true
  }
};

export const TECHNOLOGY_BRANCHES: readonly TechnologyBranchMeta[] = [
  {
    "id": 202,
    "tier": "basic",
    "order": 1,
    "name": {
      "vi": "Nghiên Cứu Chiến Đấu",
      "en": "Combat Research"
    },
    "description": {
      "vi": "Tăng chỉ số chiến đấu nền tảng và tốc độ hành quân mạo hiểm.",
      "en": "Fundamental combat attributes and adventure march speed."
    },
    "icon": "/images/tech/research/tech_1400.webp",
    "nodeCount": 28,
    "maxTotalLevels": 64
  },
  {
    "id": 216,
    "tier": "basic",
    "order": 2,
    "name": {
      "vi": "Kinh Tế",
      "en": "Economy"
    },
    "description": {
      "vi": "Tăng sản lượng và tốc độ thu thập Gỗ, Đá, Ruby cùng bảo vệ kho.",
      "en": "Boost Timber, Stone, and Ruby production, gathering speed, and warehouse protection."
    },
    "icon": "/images/tech/research/tech_300.webp",
    "nodeCount": 29,
    "maxTotalLevels": 129
  },
  {
    "id": 213,
    "tier": "basic",
    "order": 3,
    "name": {
      "vi": "Phát Triển",
      "en": "Growth"
    },
    "description": {
      "vi": "Rút ngắn thời gian xây dựng, nghiên cứu khoa kỹ, huấn luyện và trị liệu.",
      "en": "Accelerate construction, technology research, troop training, and hospital healing."
    },
    "icon": "/images/tech/research/tech_100.webp",
    "nodeCount": 30,
    "maxTotalLevels": 146
  },
  {
    "id": 217,
    "tier": "basic",
    "order": 4,
    "name": {
      "vi": "Tăng Cường Đội",
      "en": "Queue Boost"
    },
    "description": {
      "vi": "Mở rộng giới hạn xuất chinh, tải trọng quân đoàn và HP/ATK toàn đội.",
      "en": "Expand march capacity, troop load, and overall queue ATK/HP."
    },
    "icon": "/images/tech/research/tech_1100.webp",
    "nodeCount": 21,
    "maxTotalLevels": 101
  },
  {
    "id": 11,
    "tier": "advanced",
    "order": 5,
    "name": {
      "vi": "Biểu Dương Quân Bị",
      "en": "Arms Race Commendation"
    },
    "description": {
      "vi": "Nhân đôi điểm sự kiện Chạy Đua Vũ Trang Hội (GAR) và mở khóa rương mốc.",
      "en": "Amplify Guild Arms Race (GAR) event points and unlock milestone reward chests."
    },
    "icon": "/images/tech/research/tech_1200.webp",
    "nodeCount": 16,
    "maxTotalLevels": 124
  },
  {
    "id": 12,
    "tier": "advanced",
    "order": 6,
    "name": {
      "vi": "Cuộc Chiến Quân Bị",
      "en": "Arms Race Preparation"
    },
    "description": {
      "vi": "Cường hóa sức mạnh công thành, tập kết và giảm tỷ lệ tử trận trong KvK/GAR.",
      "en": "Strengthen siege attack, rally power, and reduce battle fatalities in KvK/GAR."
    },
    "icon": "/images/tech/research/tech_1300.webp",
    "nodeCount": 18,
    "maxTotalLevels": 138
  },
  {
    "id": 215,
    "tier": "advanced",
    "order": 7,
    "name": {
      "vi": "Lính",
      "en": "Soldiers"
    },
    "description": {
      "vi": "Tăng cấp bậc lính Liên Minh, Bộ Tộc, Thiên Nhiên (+1 Lv) và chỉ số toàn quân.",
      "en": "Upgrade League, Horde, and Nature soldier tiers (+1 Lv) and global troop stats."
    },
    "icon": "/images/tech/research/tech_203.webp",
    "nodeCount": 20,
    "maxTotalLevels": 100
  },
  {
    "id": 214,
    "tier": "advanced",
    "order": 8,
    "name": {
      "vi": "Anh Hùng",
      "en": "Heroes"
    },
    "description": {
      "vi": "Gia tăng ATK, HP và Tăng/Giảm Sát Thương chuyên sâu cho Anh Hùng 3 phe.",
      "en": "Boost ATK, HP, and specialized DMG Increase/Reduction for all 3 Hero Factions."
    },
    "icon": "/images/tech/research/tech_type_hero.webp",
    "nodeCount": 28,
    "maxTotalLevels": 140
  },
  {
    "id": 501,
    "tier": "season",
    "seasonNumber": 1,
    "order": 9,
    "name": {
      "vi": "Hắc Ảnh Đại Cổ Thụ",
      "en": "Dark Shadow Great Tree"
    },
    "description": {
      "vi": "Công nghệ Mùa Giải S1: giảm tiêu hao nước Bão Sa Mạc, tăng tốc độ xây/NC và cường hóa đội thuần 1 phe.",
      "en": "Season 1 Tech: reduce Sandstorm water drain, boost build/research speed, and empower same-faction lineups."
    },
    "icon": "/images/tech/research/tech_type_tree_season.webp",
    "nodeCount": 32,
    "maxTotalLevels": 263
  }
];

const RAW_TECHNOLOGY_NODES: readonly CompactTechNodeEntry[] = [{"id":202001,"branchId":202,"row":1,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_501.webp","name":{"vi":"Chuyên Hóa Tấn Công I","en":"Attack Specialization I"},"levels":[[1,1,300,300,250,250,500,[],1100103,1,0,0]]},{"id":202002,"branchId":202,"row":2,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_502.webp","name":{"vi":"Cường Hóa Sinh Mệnh I","en":"Enhanced Vitality I"},"levels":[[1,1,300,300,400,400,800,[],1100104,1,0,0]]},{"id":202021,"branchId":202,"row":2,"col":3,"maxLevel":3,"icon":"/images/tech/research/tech_2013.webp","name":{"vi":"Thời Gian Miễn Phí","en":"Free Build Time"},"levels":[[1,5,300,300,900,900,1800,[],1015,60,0,0],[2,5,300,600,900,900,1800,[],1015,60,0,0],[3,5,300,900,900,900,1800,[],1015,60,0,0]]},{"id":202003,"branchId":202,"row":3,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_705.webp","name":{"vi":"Cường Hóa Tăng ST I","en":"Enhanced DMG Boost I"},"levels":[[1,1,300,300,600,600,1200,[],68,1,0,0]]},{"id":202005,"branchId":202,"row":4,"col":1,"maxLevel":1,"icon":"/images/tech/research/tech_2001.webp","name":{"vi":"Sức Mạnh Anh Hùng","en":"Hero Might"},"levels":[[1,3,300,500,1400,1400,2700,[],103,5,0,0]]},{"id":202004,"branchId":202,"row":4,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_707.webp","name":{"vi":"Cường Hóa Giảm ST I","en":"Enhanced DMG Reduction I"},"levels":[[1,1,300,300,900,900,1800,[],69,1,0,0]]},{"id":202025,"branchId":202,"row":4,"col":3,"maxLevel":1,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Mở Rộng Trại Lính I","en":"Barracks Expansion I"},"levels":[[1,3,300,500,1400,1400,2700,[],1017,5,0,0]]},{"id":202006,"branchId":202,"row":5,"col":2,"maxLevel":2,"icon":"/images/tech/research/tech_501.webp","name":{"vi":"Chuyên Hóa Tấn Công II","en":"Attack Specialization II"},"levels":[[1,5,1200,600,2100,2100,4100,[],1100103,1,0,0],[2,5,1200,700,2100,2100,4100,[],1100103,1,0,0]]},{"id":202022,"branchId":202,"row":6,"col":1,"maxLevel":3,"icon":"/images/tech/research/tech_205.webp","name":{"vi":"Số lần được trợ giúp","en":"Guild Help Count"},"levels":[[1,8,1200,600,3200,3200,6200,[],1070,1,0,0],[2,8,1200,800,3200,3200,6200,[],1070,1,0,0],[3,8,1200,1000,3200,3200,6200,[],1070,1,0,0]]},{"id":202007,"branchId":202,"row":6,"col":2,"maxLevel":2,"icon":"/images/tech/research/tech_502.webp","name":{"vi":"Cường Hóa Sinh Mệnh II","en":"Enhanced Vitality II"},"levels":[[1,5,1200,600,3200,3200,6200,[],1100104,1,0,0],[2,5,1200,700,3200,3200,6200,[],1100104,1,0,0]]},{"id":202008,"branchId":202,"row":7,"col":2,"maxLevel":2,"icon":"/images/tech/research/tech_705.webp","name":{"vi":"Cường Hóa Tăng ST II","en":"Enhanced DMG Boost II"},"levels":[[1,5,1200,600,4800,4800,9300,[],68,1,0,0],[2,5,1200,700,4800,4800,9300,[],68,1,0,0]]},{"id":202026,"branchId":202,"row":8,"col":1,"maxLevel":1,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Mở Rộng Trại Lính II","en":"Barracks Expansion II"},"levels":[[1,5,1200,900,10800,10800,21000,[],1017,5,0,0]]},{"id":202009,"branchId":202,"row":8,"col":2,"maxLevel":2,"icon":"/images/tech/research/tech_707.webp","name":{"vi":"Phòng Thủ Giảm ST II","en":"Defensive DMG Reduction II"},"levels":[[1,5,1200,600,7200,7200,14000,[],69,1,0,0],[2,5,1200,700,7200,7200,14000,[],69,1,0,0]]},{"id":202010,"branchId":202,"row":8,"col":3,"maxLevel":1,"icon":"/images/tech/research/tech_2002.webp","name":{"vi":"Hồn Anh Hùng","en":"Hero Soul"},"levels":[[1,7,1200,900,10800,10800,21000,[],104,5,0,0]]},{"id":202011,"branchId":202,"row":9,"col":2,"maxLevel":3,"icon":"/images/tech/research/tech_501.webp","name":{"vi":"Chuyên Hóa Tấn Công III","en":"Attack Specialization III"},"levels":[[1,8,2400,1000,16200,16200,31500,[],1100103,1,0,0],[2,8,2400,1200,16200,16200,31500,[],1100103,1,0,0],[3,8,2400,1400,16200,16200,31500,[],1100103,1,0,0]]},{"id":202012,"branchId":202,"row":10,"col":2,"maxLevel":3,"icon":"/images/tech/research/tech_502.webp","name":{"vi":"Cường Hóa HP III","en":"Enhanced HP III"},"levels":[[1,8,2400,1000,24300,24300,47300,[],1100104,1,0,0],[2,8,2400,1200,24300,24300,47300,[],1100104,1,0,0],[3,8,2400,1400,24300,24300,47300,[],1100104,1,0,0]]},{"id":202023,"branchId":202,"row":10,"col":3,"maxLevel":3,"icon":"/images/tech/research/tech_101.webp","name":{"vi":"Tốc độ Xây I","en":"Construction Speed I"},"levels":[[1,10,2400,1000,16200,16200,31500,[],1034,1,0,0],[2,10,2400,1200,16200,16200,31500,[],1034,1,0,0],[3,10,2400,1400,16200,16200,31500,[],1034,1,0,0]]},{"id":202013,"branchId":202,"row":11,"col":2,"maxLevel":3,"icon":"/images/tech/research/tech_705.webp","name":{"vi":"Cường Hóa Tăng ST III","en":"Enhanced DMG Boost III"},"levels":[[1,8,2400,1000,36500,36500,71000,[],68,1,0,0],[2,8,2400,1200,36500,36500,71000,[],68,1,0,0],[3,8,2400,1400,36500,36500,71000,[],68,1,0,0]]},{"id":202015,"branchId":202,"row":12,"col":1,"maxLevel":1,"icon":"/images/tech/research/tech_203.webp","name":{"vi":"Sức Mạnh Lính","en":"Troop Might"},"levels":[[1,10,4800,1300,65800,65800,127800,[],10103,5,0,0]]},{"id":202014,"branchId":202,"row":12,"col":2,"maxLevel":3,"icon":"/images/tech/research/tech_707.webp","name":{"vi":"Phòng Thủ Giảm ST III","en":"Defensive DMG Reduction III"},"levels":[[1,8,2400,1000,54800,54800,106500,[],69,1,0,0],[2,8,2400,1200,54800,54800,106500,[],69,1,0,0],[3,8,2400,1400,54800,54800,106500,[],69,1,0,0]]},{"id":202027,"branchId":202,"row":12,"col":3,"maxLevel":1,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Mở Rộng Trại Lính III","en":"Barracks Expansion III"},"levels":[[1,10,4800,1300,65800,65800,127800,[],1017,5,0,0]]},{"id":202016,"branchId":202,"row":13,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_501.webp","name":{"vi":"Chuyên Hóa Tấn Công IV","en":"Attack Specialization IV"},"levels":[[1,12,4800,1500,79000,79000,153400,[],1100103,1,0,0],[2,12,4800,1650,79000,79000,153400,[],1100103,1,0,0],[3,12,4800,1800,79000,79000,153400,[],1100103,1,0,0],[4,12,4800,1950,79000,79000,153400,[],1100103,1,0,0],[5,12,4800,2200,79000,79000,153400,[],1100103,1,0,0]]},{"id":202024,"branchId":202,"row":14,"col":1,"maxLevel":3,"icon":"/images/tech/research/tech_2013.webp","name":{"vi":"Thời gian miễn phí Công Nghệ","en":"Free Tech Research Time"},"levels":[[1,12,4800,1500,94800,94800,184100,[],1060,60,0,0],[2,12,4800,1900,94800,94800,184100,[],1060,60,0,0],[3,12,4800,2400,94800,94800,184100,[],1060,60,0,0]]},{"id":202017,"branchId":202,"row":14,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_502.webp","name":{"vi":"Cường Hóa Sinh Mệnh IV","en":"Enhanced Vitality IV"},"levels":[[1,12,4800,1500,94800,94800,184100,[],1100104,1,0,0],[2,12,4800,1650,94800,94800,184100,[],1100104,1,0,0],[3,12,4800,1800,94800,94800,184100,[],1100104,1,0,0],[4,12,4800,1950,94800,94800,184100,[],1100104,1,0,0],[5,12,4800,2200,94800,94800,184100,[],1100104,1,0,0]]},{"id":202018,"branchId":202,"row":15,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_705.webp","name":{"vi":"Cường Hóa Tăng ST IV","en":"Enhanced DMG Boost IV"},"levels":[[1,12,4800,1500,113800,113800,220900,[],68,1,0,0],[2,12,4800,1650,113800,113800,220900,[],68,1,0,0],[3,12,4800,1800,113800,113800,220900,[],68,1,0,0],[4,12,4800,1950,113800,113800,220900,[],68,1,0,0],[5,12,4800,2200,113800,113800,220900,[],68,1,0,0]]},{"id":202028,"branchId":202,"row":16,"col":1,"maxLevel":1,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Mở Rộng Trại Lính IV","en":"Barracks Expansion IV"},"levels":[[1,13,6000,2400,163900,163900,318100,[],1017,5,0,0]]},{"id":202019,"branchId":202,"row":16,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_707.webp","name":{"vi":"Phòng Thủ Giảm ST IV","en":"Defensive DMG Reduction IV"},"levels":[[1,12,4800,1500,136600,136600,265100,[],69,1,0,0],[2,12,4800,1650,136600,136600,265100,[],69,1,0,0],[3,12,4800,1800,136600,136600,265100,[],69,1,0,0],[4,12,4800,1950,136600,136600,265100,[],69,1,0,0],[5,12,4800,2200,136600,136600,265100,[],69,1,0,0]]},{"id":202020,"branchId":202,"row":16,"col":3,"maxLevel":1,"icon":"/images/tech/research/tech_204.webp","name":{"vi":"Hồn Lính","en":"Troop Soul"},"levels":[[1,15,6000,2400,163900,163900,318100,[],10104,5,0,0]]},{"id":216001,"branchId":216,"row":1,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_2019.webp","name":{"vi":"Sản Lượng Gỗ","en":"Timber Output"},"levels":[[1,1,300,100,250,250,500,[],1012,2,0,0],[2,1,360,200,400,400,766,[],1012,2,0,0],[3,1,480,300,550,550,1133,[],1012,2,0,0],[4,1,600,500,850,850,1700,[],1012,2,0,0],[5,1,780,700,1250,1250,2533,[],1012,2,0,0]]},{"id":216002,"branchId":216,"row":1,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_2020.webp","name":{"vi":"Sản lượng Đá","en":"Stone Output"},"levels":[[1,2,480,100,550,550,1133,[],1014,2,0,0],[2,2,600,300,850,850,1700,[],1014,2,0,0],[3,2,780,500,1250,1250,2533,[],1014,2,0,0],[4,2,960,700,2550,2550,5066,[],1014,2,0,0],[5,2,1260,1100,7600,7600,15200,[],1014,2,0,0]]},{"id":216003,"branchId":216,"row":1,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_2021.webp","name":{"vi":"Sản lượng Ruby","en":"Ruby Output"},"levels":[[1,3,480,100,550,550,1133,[],1123,2,0,0],[2,3,600,300,850,850,1700,[],1123,2,0,0],[3,3,780,500,1250,1250,2533,[],1123,2,0,0],[4,3,960,700,2550,2550,5066,[],1123,2,0,0],[5,3,1260,1100,7600,7600,15200,[],1123,2,0,0]]},{"id":216004,"branchId":216,"row":2,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_302.webp","name":{"vi":"Thu Thập Gỗ","en":"Timber Gathering"},"levels":[[1,4,780,200,1250,1250,2533,[[216001,1]],1004,2,0,0],[2,4,960,400,2550,2550,5066,[],1004,2,0,0],[3,4,1260,800,7600,7600,15200,[[216001,3]],1004,2,0,0],[4,4,1620,1300,15200,15200,30366,[],1004,2,0,0],[5,4,2100,1900,24300,24300,48600,[],1004,2,0,0]]},{"id":216005,"branchId":216,"row":2,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_303.webp","name":{"vi":"Thu Thập Đá","en":"Stone Gathering"},"levels":[[1,5,780,200,1250,1250,2533,[[216002,1]],1005,2,0,0],[2,5,960,400,2550,2550,5066,[],1005,2,0,0],[3,5,1260,800,7600,7600,15200,[[216002,3]],1005,2,0,0],[4,5,1620,1300,15200,15200,30366,[],1005,2,0,0],[5,5,2100,1900,24300,24300,48600,[],1005,2,0,0]]},{"id":216006,"branchId":216,"row":2,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_301.webp","name":{"vi":"Thu Thập Ruby","en":"Ruby Gathering"},"levels":[[1,6,780,200,1250,1250,2533,[[216003,1]],1006,2,0,0],[2,6,960,400,2550,2550,5066,[],1006,2,0,0],[3,6,1260,800,7600,7600,15200,[[216003,3]],1006,2,0,0],[4,6,1620,1300,15200,15200,30366,[],1006,2,0,0],[5,6,2100,1900,24300,24300,48600,[],1006,2,0,0]]},{"id":216007,"branchId":216,"row":3,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_1411.webp","name":{"vi":"Sản Lượng Tài Nguyên I","en":"Resource Output I"},"levels":[[1,7,1620,1300,15200,15200,30366,[[216004,1],[216005,1],[216006,1]],1072,5,0,0]]},{"id":216008,"branchId":216,"row":4,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_2019.webp","name":{"vi":"Sản Lượng Gỗ","en":"Timber Output"},"levels":[[1,7,1620,500,15200,15200,30366,[[216007,1]],1012,3,0,0],[2,7,2100,1100,24300,24300,48600,[],1012,3,0,0],[3,7,2760,1900,38900,38900,77766,[],1012,3,0,0],[4,7,4080,2800,46650,46650,93300,[],1012,3,0,0],[5,8,6120,4100,116650,116650,233266,[],1012,3,0,0]]},{"id":216009,"branchId":216,"row":4,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_2020.webp","name":{"vi":"Sản lượng Đá","en":"Stone Output"},"levels":[[1,8,2760,800,38900,38900,77766,[[216007,1]],1014,3,0,0],[2,8,4080,1700,46650,46650,93300,[],1014,3,0,0],[3,8,6120,3000,116650,116650,233266,[],1014,3,0,0],[4,8,9180,4700,198300,198300,396566,[],1014,3,0,0],[5,9,17400,6500,218100,218100,436233,[],1014,3,0,0]]},{"id":216010,"branchId":216,"row":4,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_2021.webp","name":{"vi":"Sản lượng Ruby","en":"Ruby Output"},"levels":[[1,9,2760,800,38900,38900,77766,[[216007,1]],1123,2,0,0],[2,9,4080,1700,46650,46650,93300,[],1123,2,0,0],[3,9,6120,3000,116650,116650,233266,[],1123,2,0,0],[4,9,9180,4700,198300,198300,396566,[],1123,2,0,0],[5,10,17400,6500,218100,218100,436233,[],1123,2,0,0]]},{"id":216011,"branchId":216,"row":5,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_302.webp","name":{"vi":"Thu Thập Gỗ","en":"Timber Gathering"},"levels":[[1,10,4080,900,46650,46650,93300,[[216008,1]],1004,3,0,0],[2,10,6120,2200,116650,116650,233266,[],1004,3,0,0],[3,10,9180,3900,198300,198300,396566,[[216008,3]],1004,3,0,0],[4,10,17400,5700,218100,218100,436233,[],1004,3,0,0],[5,11,34800,7800,305350,305350,610733,[],1004,3,0,0]]},{"id":216012,"branchId":216,"row":5,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_303.webp","name":{"vi":"Thu Thập Đá","en":"Stone Gathering"},"levels":[[1,11,6120,1300,116650,116650,233266,[[216009,1]],1005,3,0,0],[2,11,9180,3000,198300,198300,396566,[],1005,3,0,0],[3,11,17400,4800,218100,218100,436233,[[216009,3]],1005,3,0,0],[4,11,34800,6900,305350,305350,610733,[],1005,3,0,0],[5,12,66060,9400,427500,427500,855033,[],1005,3,0,0]]},{"id":216013,"branchId":216,"row":5,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_301.webp","name":{"vi":"Thu Thập Ruby","en":"Ruby Gathering"},"levels":[[1,12,6120,1300,116650,116650,233266,[[216010,1]],1006,3,0,0],[2,12,9180,3000,198300,198300,396566,[],1006,3,0,0],[3,12,17400,4800,218100,218100,436233,[[216010,3]],1006,3,0,0],[4,12,34800,6900,305350,305350,610733,[],1006,3,0,0],[5,13,66060,9400,427500,427500,855033,[],1006,3,0,0]]},{"id":216014,"branchId":216,"row":6,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_1411.webp","name":{"vi":"Sản Lượng Tài Nguyên II","en":"Resource Output II"},"levels":[[1,13,34800,6900,305350,305350,610733,[[216011,1],[216012,1],[216013,1]],1072,10,0,0]]},{"id":216015,"branchId":216,"row":7,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_2019.webp","name":{"vi":"Sản Lượng Gỗ","en":"Timber Output"},"levels":[[1,13,9180,1700,218100,218100,261739,[[216014,1]],1012,2,0,0],[2,13,34800,3800,305350,305350,366439,[],1012,2,0,0],[3,13,118920,7100,427500,427500,513019,[],1012,2,0,0],[4,14,323400,12100,442500,442500,580200,[],1012,2,0,0],[5,14,679140,19400,461320,461320,682200,[],1012,2,0,0]]},{"id":216016,"branchId":216,"row":7,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_2020.webp","name":{"vi":"Sản lượng Đá","en":"Stone Output"},"levels":[[1,14,9180,1700,198300,198300,237939,[[216014,1]],1014,2,0,0],[2,14,34800,3800,305350,305350,366439,[],1014,2,0,0],[3,14,118920,7100,760950,760950,913159,[],1014,2,0,0],[4,15,323400,12100,1731200,1731200,2077440,[],1014,2,0,0],[5,15,679140,19400,3739400,3739400,4487259,[],1014,2,0,0]]},{"id":216017,"branchId":216,"row":7,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_2021.webp","name":{"vi":"Sản lượng Ruby","en":"Ruby Output"},"levels":[[1,15,9180,1700,198300,198300,237939,[[216014,1]],1123,2,0,0],[2,15,34800,3800,305350,305350,366439,[],1123,2,0,0],[3,15,118920,7100,760950,760950,913159,[],1123,2,0,0],[4,16,323400,12100,1731200,1731200,2077440,[],1123,2,0,0],[5,16,679140,19400,3739400,3739400,4487259,[],1123,2,0,0]]},{"id":216018,"branchId":216,"row":8,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_302.webp","name":{"vi":"Thu Thập Gỗ","en":"Timber Gathering"},"levels":[[1,16,17400,1800,198300,198300,237939,[[216015,1]],1004,2,0,0],[2,16,66060,4300,305350,305350,366439,[],1004,2,0,0],[3,16,202140,8100,760950,760950,913159,[[216015,3]],1004,2,0,0],[4,17,485100,13500,1731200,1731200,2077440,[],1004,2,0,0],[5,17,950820,22100,3739400,3739400,4487259,[],1004,2,0,0]]},{"id":216019,"branchId":216,"row":8,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_303.webp","name":{"vi":"Thu Thập Đá","en":"Stone Gathering"},"levels":[[1,17,17400,1800,218100,218100,261739,[[216016,1]],1005,2,0,0],[2,17,66060,4300,427500,427500,513019,[],1005,2,0,0],[3,17,202140,8100,989250,989250,1187100,[[216016,3]],1005,2,0,0],[4,18,485100,13500,2077450,2077450,2492919,[],1005,2,0,0],[5,18,950820,22100,5235150,5235150,6282159,[],1005,2,0,0]]},{"id":216020,"branchId":216,"row":8,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_301.webp","name":{"vi":"Thu Thập Ruby","en":"Ruby Gathering"},"levels":[[1,18,17400,1800,218100,218100,261739,[[216017,1]],1006,2,0,0],[2,18,66060,4300,427500,427500,513019,[],1006,2,0,0],[3,18,202140,8100,989250,989250,1187100,[[216017,3]],1006,2,0,0],[4,19,485100,13500,2077450,2077450,2492919,[],1006,2,0,0],[5,19,950820,22100,5235150,5235150,6282159,[],1006,2,0,0]]},{"id":216021,"branchId":216,"row":9,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_1411.webp","name":{"vi":"Sản Lượng Tài Nguyên III","en":"Resource Output III"},"levels":[[1,19,485100,13500,2077450,2077450,2492919,[[216018,1],[216019,1],[216020,1]],1072,15,0,0]]},{"id":216022,"branchId":216,"row":10,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_2019.webp","name":{"vi":"Sản Lượng Gỗ","en":"Timber Output"},"levels":[[1,19,34800,2100,218100,218100,261739,[[216021,1]],1012,2,0,0],[2,19,118920,5400,760950,760950,913159,[],1012,2,0,0],[3,20,323400,10400,2077450,2077450,2492919,[],1012,2,0,0],[4,20,679140,17700,5235150,5235150,6282159,[],1012,2,0,0],[5,20,1236060,27500,8507100,8507100,10208520,[],1012,2,0,0]]},{"id":216023,"branchId":216,"row":10,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_2020.webp","name":{"vi":"Sản lượng Đá","en":"Stone Output"},"levels":[[1,20,34800,2100,305350,305350,366439,[[216021,1]],1014,2,0,0],[2,20,118920,5400,760950,760950,913159,[],1014,2,0,0],[3,21,323400,10400,1731200,1731200,2077440,[],1014,2,0,0],[4,21,679140,17700,3739400,3739400,4487259,[],1014,2,0,0],[5,21,1236060,27500,6805700,6805700,8166819,[],1014,2,0,0]]},{"id":216024,"branchId":216,"row":10,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_2021.webp","name":{"vi":"Sản lượng Ruby","en":"Ruby Output"},"levels":[[1,21,34800,2100,305350,305350,366439,[[216021,1]],1123,2,0,0],[2,21,118920,5400,760950,760950,913159,[],1123,2,0,0],[3,22,323400,10400,1731200,1731200,2077440,[],1123,2,0,0],[4,22,679140,17700,3739400,3739400,4487259,[],1123,2,0,0],[5,22,1236060,27500,6805700,6805700,8166819,[],1123,2,0,0]]},{"id":216025,"branchId":216,"row":11,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_302.webp","name":{"vi":"Thu Thập Gỗ","en":"Timber Gathering"},"levels":[[1,22,66060,2500,305350,305350,366439,[[216022,1]],1004,2,0,0],[2,22,202140,6300,760950,760950,913159,[],1004,2,0,0],[3,23,485100,11700,1731200,1731200,2077440,[[216022,3]],1004,2,0,0],[4,23,950820,20300,3739400,3739400,4487259,[],1004,2,0,0],[5,23,1606860,31300,6805700,6805700,8166819,[],1004,2,0,0]]},{"id":216026,"branchId":216,"row":11,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_303.webp","name":{"vi":"Thu Thập Đá","en":"Stone Gathering"},"levels":[[1,23,66060,2500,427500,427500,513019,[[216023,1]],1005,2,0,0],[2,23,202140,6300,989250,989250,1187100,[],1005,2,0,0],[3,24,485100,11700,2077450,2077450,2492919,[[216023,3]],1005,2,0,0],[4,24,950820,20300,5235150,5235150,6282159,[],1005,2,0,0],[5,24,1606860,31300,8507100,8507100,10208520,[],1005,2,0,0]]},{"id":216027,"branchId":216,"row":11,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_301.webp","name":{"vi":"Thu Thập Ruby","en":"Ruby Gathering"},"levels":[[1,24,66060,2500,427500,427500,513019,[[216024,1]],1006,2,0,0],[2,24,202140,6300,989250,989250,1187100,[],1006,2,0,0],[3,25,485100,11700,2077450,2077450,2492919,[[216024,3]],1006,2,0,0],[4,25,950820,20300,5235150,5235150,6282159,[],1006,2,0,0],[5,25,1606860,31300,8507100,8507100,10208520,[],1006,2,0,0]]},{"id":216028,"branchId":216,"row":12,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_1101.webp","name":{"vi":"Bảo Vệ Kho","en":"Warehouse Protection"},"levels":[[1,25,202140,3800,427500,427500,513019,[[216025,1],[216026,1],[216027,1]],1096,1,0,0],[2,25,485100,9200,989250,989250,1187100,[],1096,1,0,0],[3,26,950820,17800,2077450,2077450,2492919,[[216025,3],[216026,3],[216027,3]],1096,1,0,0],[4,26,1606860,28800,5235150,5235150,6282159,[],1096,1,0,0],[5,26,2313900,44800,8507100,8507100,10208520,[],1096,1,0,0]]},{"id":216029,"branchId":216,"row":13,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_216029.webp","name":{"vi":"Tuyên Dương Đội Trưởng","en":"Captain Commendation"},"description":{"vi":"Mở khóa phần thưởng độc quyền dành cho Đội Trưởng Thương Đội Kho Báu","en":"Unlocks exclusive Caravan Captain rewards"},"levels":[[1,30,2545290,20000,8507100,8507100,10208520,[[216028,5]],0,0,0,0]]},{"id":213001,"branchId":213,"row":1,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_101.webp","name":{"vi":"Tốc độ Xây I","en":"Construction Speed I"},"levels":[[1,1,300,100,250,250,500,[],1034,1,0,0],[2,1,360,200,400,400,766,[],1034,1,0,0],[3,1,480,300,550,550,1133,[],1034,1,0,0],[4,1,600,500,850,850,1700,[],1034,1,0,0],[5,1,780,700,1250,1250,2533,[],1034,1,0,0]]},{"id":213002,"branchId":213,"row":2,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_504.webp","name":{"vi":"Sức chứa trị liệu","en":"Hospital Capacity"},"levels":[[1,2,480,100,550,550,1133,[[213001,1]],1032,50,0,0],[2,2,600,300,850,850,1700,[],1032,50,0,0],[3,2,780,500,1250,1250,2533,[],1032,50,0,0],[4,2,960,700,2550,2550,5066,[],1032,50,0,0],[5,2,1260,1100,7600,7600,15200,[],1032,50,0,0]]},{"id":213003,"branchId":213,"row":2,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Mở Rộng Trại Lính I","en":"Barracks Expansion I"},"levels":[[1,3,480,100,550,550,1133,[[213001,1]],1017,8,0,0],[2,3,600,300,850,850,1700,[],1017,8,0,0],[3,3,780,500,1250,1250,2533,[],1017,8,0,0],[4,3,960,700,2550,2550,5066,[],1017,8,0,0],[5,3,1260,1100,7600,7600,15200,[],1017,8,0,0]]},{"id":213004,"branchId":213,"row":3,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_102.webp","name":{"vi":"Tốc độ Nghiên Cứu I","en":"Research Speed I"},"levels":[[1,4,780,200,1250,1250,2533,[[213002,1],[213003,1]],1033,2,0,0],[2,4,960,400,2550,2550,5066,[],1033,2,0,0],[3,4,1260,800,7600,7600,15200,[],1033,2,0,0],[4,4,1620,1300,15200,15200,30366,[],1033,2,0,0],[5,4,2100,1900,24300,24300,48600,[],1033,2,0,0]]},{"id":213005,"branchId":213,"row":4,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_207.webp","name":{"vi":"Băng bó nhanh I","en":"Rapid Bandaging I"},"levels":[[1,5,780,200,1250,1250,2533,[[213004,1]],1022,1,0,0],[2,5,960,400,2550,2550,5066,[],1022,1,0,0],[3,5,1260,800,7600,7600,15200,[],1022,1,0,0],[4,5,1620,1300,15200,15200,30366,[],1022,1,0,0],[5,5,2100,1900,24300,24300,48600,[],1022,1,0,0]]},{"id":213006,"branchId":213,"row":4,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_510.webp","name":{"vi":"Tốc Độ Huấn Luyện Lính","en":"Troop Training Speed"},"levels":[[1,6,780,200,1250,1250,2533,[[213004,1]],1016,1,0,0],[2,6,960,400,2550,2550,5066,[],1016,1,0,0],[3,6,1260,800,7600,7600,15200,[],1016,1,0,0],[4,6,1620,1300,15200,15200,30366,[],1016,1,0,0],[5,6,2100,1900,24300,24300,48600,[],1016,1,0,0]]},{"id":213007,"branchId":213,"row":5,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_108.webp","name":{"vi":"Cải Tiến Công Cụ I","en":"Tool Improvement I"},"levels":[[1,7,960,200,2550,2550,5066,[[213005,1],[213006,1]],1121,1,0,0],[2,7,1620,700,15200,15200,30366,[],1121,1,0,0],[3,7,2760,1500,38900,38900,77766,[],1121,1,0,0],[4,7,6120,2800,116650,116650,233266,[],1121,1,0,0],[5,7,17400,4600,218100,218100,436233,[],1121,1,0,0]]},{"id":213008,"branchId":213,"row":6,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_101.webp","name":{"vi":"Tốc độ Xây II","en":"Construction Speed II"},"levels":[[1,8,1620,500,15200,15200,30366,[[213007,1]],1034,1,0,0],[2,8,2100,1100,24300,24300,48600,[],1034,1,0,0],[3,8,2760,1900,38900,38900,77766,[],1034,1,0,0],[4,8,4080,2800,46650,46650,93300,[],1034,1,0,0],[5,8,6120,4100,116650,116650,233266,[],1034,1,0,0]]},{"id":213009,"branchId":213,"row":7,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_504.webp","name":{"vi":"Sức chứa trị liệu","en":"Hospital Capacity"},"levels":[[1,9,2760,800,38900,38900,77766,[[213008,1]],1032,50,0,0],[2,9,4080,1700,46650,46650,93300,[],1032,50,0,0],[3,9,6120,3000,116650,116650,233266,[],1032,50,0,0],[4,9,9180,4700,198300,198300,396566,[],1032,50,0,0],[5,9,17400,6500,218100,218100,436233,[],1032,50,0,0]]},{"id":213010,"branchId":213,"row":7,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Mở Rộng Trại Lính II","en":"Barracks Expansion II"},"levels":[[1,10,2760,800,38900,38900,77766,[[213008,1]],1017,8,0,0],[2,10,4080,1700,46650,46650,93300,[],1017,8,0,0],[3,10,6120,3000,116650,116650,233266,[],1017,8,0,0],[4,10,9180,4700,198300,198300,396566,[],1017,8,0,0],[5,10,17400,6500,218100,218100,436233,[],1017,8,0,0]]},{"id":213011,"branchId":213,"row":8,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_102.webp","name":{"vi":"Tốc Độ Nghiên Cứu II","en":"Research Speed II"},"levels":[[1,11,4080,900,46650,46650,93300,[[213009,1],[213010,1]],1033,2,0,0],[2,11,6120,2200,116650,116650,233266,[],1033,2,0,0],[3,11,9180,3900,198300,198300,396566,[],1033,2,0,0],[4,11,17400,5700,218100,218100,436233,[],1033,2,0,0],[5,11,34800,7800,305350,305350,610733,[],1033,2,0,0]]},{"id":213012,"branchId":213,"row":9,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_207.webp","name":{"vi":"Băng bó nhanh II","en":"Rapid Bandaging II"},"levels":[[1,12,6120,1300,116650,116650,233266,[[213011,1]],1022,1,0,0],[2,12,9180,3000,198300,198300,396566,[],1022,1,0,0],[3,12,17400,4800,218100,218100,436233,[],1022,1,0,0],[4,12,34800,6900,305350,305350,610733,[],1022,1,0,0],[5,12,66060,9400,427500,427500,855033,[],1022,1,0,0]]},{"id":213013,"branchId":213,"row":9,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_510.webp","name":{"vi":"Tốc Độ Huấn Luyện Lính","en":"Troop Training Speed"},"levels":[[1,13,6120,1300,116650,116650,233266,[[213011,1]],1016,1,0,0],[2,13,9180,3000,198300,198300,396566,[],1016,1,0,0],[3,13,17400,4800,218100,218100,436233,[],1016,1,0,0],[4,13,34800,6900,305350,305350,610733,[],1016,1,0,0],[5,13,66060,9400,427500,427500,855033,[],1016,1,0,0]]},{"id":213014,"branchId":213,"row":10,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_603.webp","name":{"vi":"Sức chứa Sân Tập I","en":"Training Ground Capacity I"},"levels":[[1,14,6120,1700,218100,218100,261739,[[213012,1],[213013,1]],1018,30,0,0],[2,14,9180,3000,305350,305350,366439,[],1018,30,0,0],[3,14,17400,4700,427500,427500,513019,[],1018,30,0,0],[4,14,34800,6500,442500,442500,580200,[],1018,30,0,0],[5,14,66060,9800,461320,461320,682200,[],1018,30,0,0]]},{"id":213015,"branchId":213,"row":11,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_101.webp","name":{"vi":"Tốc độ Xây III","en":"Construction Speed III"},"levels":[[1,15,9180,1700,198300,198300,237939,[[213014,1]],1034,1,0,0],[2,15,34800,3800,305350,305350,366439,[],1034,1,0,0],[3,15,118920,7100,760950,760950,913159,[],1034,1,0,0],[4,15,323400,12100,1731200,1731200,2077440,[],1034,1,0,0],[5,15,679140,19400,3739400,3739400,4487259,[],1034,1,0,0]]},{"id":213016,"branchId":213,"row":12,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_504.webp","name":{"vi":"Sức chứa trị liệu","en":"Hospital Capacity"},"levels":[[1,16,9180,1700,198300,198300,237939,[[213015,1]],1032,50,0,0],[2,16,34800,3800,305350,305350,366439,[],1032,50,0,0],[3,16,118920,7100,760950,760950,913159,[],1032,50,0,0],[4,16,323400,12100,1731200,1731200,2077440,[],1032,50,0,0],[5,16,679140,19400,3739400,3739400,4487259,[],1032,50,0,0]]},{"id":213017,"branchId":213,"row":12,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Mở Rộng Trại Lính III","en":"Barracks Expansion III"},"levels":[[1,17,9180,1700,198300,198300,237939,[[213015,1]],1017,8,0,0],[2,17,34800,3800,305350,305350,366439,[],1017,8,0,0],[3,17,118920,7100,760950,760950,913159,[],1017,8,0,0],[4,17,323400,12100,1731200,1731200,2077440,[],1017,8,0,0],[5,17,679140,19400,3739400,3739400,4487259,[],1017,8,0,0]]},{"id":213018,"branchId":213,"row":13,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_102.webp","name":{"vi":"Tốc Độ Nghiên Cứu III","en":"Research Speed III"},"levels":[[1,18,17400,1800,218100,218100,261739,[[213016,1],[213017,1]],1033,2,0,0],[2,18,66060,4300,427500,427500,513019,[],1033,2,0,0],[3,18,202140,8100,989250,989250,1187100,[],1033,2,0,0],[4,18,485100,13500,2077450,2077450,2492919,[],1033,2,0,0],[5,18,950820,22100,5235150,5235150,6282159,[],1033,2,0,0]]},{"id":213019,"branchId":213,"row":14,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_207.webp","name":{"vi":"Băng bó nhanh III","en":"Rapid Bandaging III"},"levels":[[1,19,17400,1800,218100,218100,261739,[[213018,1]],1022,1,0,0],[2,19,66060,4300,427500,427500,513019,[],1022,1,0,0],[3,19,202140,8100,989250,989250,1187100,[],1022,1,0,0],[4,19,485100,13500,2077450,2077450,2492919,[],1022,1,0,0],[5,19,950820,22100,5235150,5235150,6282159,[],1022,1,0,0]]},{"id":213020,"branchId":213,"row":14,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_510.webp","name":{"vi":"Tốc Độ Huấn Luyện Lính","en":"Troop Training Speed"},"levels":[[1,20,17400,1800,218100,218100,261739,[[213018,1]],1016,1,0,0],[2,20,66060,4300,427500,427500,513019,[],1016,1,0,0],[3,20,202140,8100,989250,989250,1187100,[],1016,1,0,0],[4,20,485100,13500,2077450,2077450,2492919,[],1016,1,0,0],[5,20,950820,22100,5235150,5235150,6282159,[],1016,1,0,0]]},{"id":213021,"branchId":213,"row":15,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_1407.webp","name":{"vi":"Tiêu Hao Trị Liệu I","en":"Healing Cost Reduction I"},"levels":[[1,21,17400,1800,218100,218100,261739,[[213019,1],[213020,1]],1122,1,0,0],[2,21,118920,5100,760950,760950,913159,[],1122,1,0,0],[3,21,485100,10500,2077450,2077450,2492919,[],1122,1,0,0],[4,21,950820,19100,5235150,5235150,6282159,[],1122,1,0,0],[5,21,1606860,30100,8507100,8507100,10208520,[],1122,1,0,0]]},{"id":213022,"branchId":213,"row":16,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_101.webp","name":{"vi":"Tốc độ Xây IV","en":"Construction Speed IV"},"levels":[[1,22,34800,2100,305350,305350,366439,[[213021,1]],1034,1,0,0],[2,22,118920,5400,760950,760950,913159,[],1034,1,0,0],[3,22,323400,10400,1731200,1731200,2077440,[],1034,1,0,0],[4,22,679140,17700,3739400,3739400,4487259,[],1034,1,0,0],[5,22,1236060,27500,6805700,6805700,8166819,[],1034,1,0,0]]},{"id":213023,"branchId":213,"row":17,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_504.webp","name":{"vi":"Sức chứa trị liệu","en":"Hospital Capacity"},"levels":[[1,23,34800,2100,305350,305350,366439,[[213022,1]],1032,50,0,0],[2,23,118920,5400,760950,760950,913159,[],1032,50,0,0],[3,23,323400,10400,1731200,1731200,2077440,[],1032,50,0,0],[4,23,679140,17700,3739400,3739400,4487259,[],1032,50,0,0],[5,23,1236060,27500,6805700,6805700,8166819,[],1032,50,0,0]]},{"id":213024,"branchId":213,"row":17,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Mở Rộng Trại Lính IV","en":"Barracks Expansion IV"},"levels":[[1,24,34800,2100,305350,305350,366439,[[213022,1]],1017,8,0,0],[2,24,118920,5400,760950,760950,913159,[],1017,8,0,0],[3,24,323400,10400,1731200,1731200,2077440,[],1017,8,0,0],[4,24,679140,17700,3739400,3739400,4487259,[],1017,8,0,0],[5,24,1236060,27500,6805700,6805700,8166819,[],1017,8,0,0]]},{"id":213025,"branchId":213,"row":18,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_102.webp","name":{"vi":"Tốc độ Nghiên Cứu IV","en":"Research Speed IV"},"levels":[[1,25,66060,2500,427500,427500,513019,[[213023,1],[213024,1]],1033,2,0,0],[2,25,202140,6300,989250,989250,1187100,[],1033,2,0,0],[3,25,485100,11700,2077450,2077450,2492919,[],1033,2,0,0],[4,25,950820,20300,5235150,5235150,6282159,[],1033,2,0,0],[5,25,1606860,31300,8507100,8507100,10208520,[],1033,2,0,0]]},{"id":213026,"branchId":213,"row":19,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_207.webp","name":{"vi":"Băng bó nhanh IV","en":"Rapid Bandaging IV"},"levels":[[1,26,66060,2500,427500,427500,513019,[[213025,1]],1022,1,0,0],[2,26,202140,6300,989250,989250,1187100,[],1022,1,0,0],[3,26,485100,11700,2077450,2077450,2492919,[],1022,1,0,0],[4,26,950820,20300,5235150,5235150,6282159,[],1022,1,0,0],[5,26,1606860,31300,8507100,8507100,10208520,[],1022,1,0,0]]},{"id":213027,"branchId":213,"row":19,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_510.webp","name":{"vi":"Tốc Độ Huấn Luyện Lính","en":"Troop Training Speed"},"levels":[[1,27,66060,2500,427500,427500,513019,[[213025,1]],1016,1,0,0],[2,27,202140,6300,989250,989250,1187100,[],1016,1,0,0],[3,27,485100,11700,2077450,2077450,2492919,[],1016,1,0,0],[4,27,950820,20300,5235150,5235150,6282159,[],1016,1,0,0],[5,27,1606860,31300,8507100,8507100,10208520,[],1016,1,0,0]]},{"id":213028,"branchId":213,"row":20,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_603.webp","name":{"vi":"Sức chứa Sân Tập II","en":"Training Ground Capacity II"},"levels":[[1,28,118920,3300,760950,760950,913159,[[213026,1],[213027,1]],1018,30,0,0],[2,28,323400,8300,1731200,1731200,2077440,[],1018,30,0,0],[3,28,679140,15600,3739400,3739400,4487259,[],1018,30,0,0],[4,28,1236060,25400,6805700,6805700,8166819,[],1018,30,0,0],[5,28,1928220,37700,10633900,10633900,12760659,[],1018,30,0,0]]},{"id":213029,"branchId":213,"row":21,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_1410.webp","name":{"vi":"Công thành tử trận chuyển thành bị thương","en":"Siege Fatalities to Wounded"},"levels":[[1,29,202140,3800,989250,989250,1187100,[[213028,1]],1118,1,0,0],[2,29,485100,9200,2077450,2077450,2492919,[],1118,1,0,0],[3,29,950820,17800,5235150,5235150,6282159,[],1118,1,0,0],[4,29,1606860,28800,8507100,8507100,10208520,[],1118,1,0,0],[5,29,2313900,44800,18077600,18077600,21693120,[],1118,1,0,0]]},{"id":213030,"branchId":213,"row":22,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_jiaochang.webp","name":{"vi":"Bổ Sung Sân Tập","en":"Training Ground Expansion"},"description":{"vi":"Mở khóa Sân Tập 4","en":"Unlocks Training Ground 4"},"levels":[[1,29,205452,44800,18077600,18077600,21693120,[[213029,1]],0,0,0,0]]},{"id":217001,"branchId":217,"row":1,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_509.webp","name":{"vi":"Giới Hạn Xuất Chinh I","en":"March Capacity I"},"levels":[[1,1,1920,300,500,500,850,[],1019,10,0,0],[2,1,2520,800,1300,1300,2210,[],1019,10,0,0],[3,1,3240,1500,2500,2500,4250,[],1019,10,0,0],[4,1,4200,2400,3900,3900,6630,[],1019,10,0,0],[5,1,5460,3500,7000,7000,11900,[],1019,10,0,0]]},{"id":217002,"branchId":217,"row":2,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Tấn Công của Lính I","en":"Troop Attack I"},"levels":[[1,1,1920,300,500,500,850,[[217001,1]],10103,2,0,0],[2,1,2520,800,1300,1300,2210,[],10103,2,0,0],[3,1,3240,1500,2500,2500,4250,[[217001,3]],10103,2,0,0],[4,1,4200,2400,3900,3900,6630,[],10103,2,0,0],[5,1,5460,3500,7000,7000,11900,[],10103,2,0,0]]},{"id":217003,"branchId":217,"row":2,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"Lính HP I","en":"Troop HP I"},"levels":[[1,1,1920,300,500,500,850,[[217001,1]],10104,2,0,0],[2,1,2520,800,1300,1300,2210,[],10104,2,0,0],[3,1,3240,1500,2500,2500,4250,[[217001,3]],10104,2,0,0],[4,1,4200,2400,3900,3900,6630,[],10104,2,0,0],[5,1,5460,3500,7000,7000,11900,[],10104,2,0,0]]},{"id":217004,"branchId":217,"row":3,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_505.webp","name":{"vi":"Sát thương công thành của đội ngũ I","en":"Queue Siege Damage I"},"levels":[[1,5,1920,300,500,500,850,[[217002,1]],45,2,0,0],[2,5,2520,800,1300,1300,2210,[],45,2,0,0],[3,5,3240,1500,2500,2500,4250,[[217002,3]],45,2,0,0],[4,5,4200,2400,3900,3900,6630,[],45,2,0,0],[5,5,5460,3500,7000,7000,11900,[],45,2,0,0]]},{"id":217005,"branchId":217,"row":3,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_507.webp","name":{"vi":"Giảm Sát Thương Đội Thủ Thành I","en":"Garrison DMG Reduction I"},"levels":[[1,5,5460,1100,7000,7000,11900,[[217003,1]],48,2,0,0],[2,5,8160,2300,8000,8000,13600,[],48,2,0,0],[3,5,12240,4200,19000,19000,32300,[[217003,3]],48,2,0,0],[4,5,18300,6600,32000,32000,54400,[],48,2,0,0],[5,5,34800,9100,35000,35000,59500,[],48,2,0,0]]},{"id":217006,"branchId":217,"row":4,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_509.webp","name":{"vi":"Giới Hạn Xuất Chinh II","en":"March Capacity II"},"levels":[[1,5,5460,1100,7000,7000,11900,[[217004,1],[217005,1]],1019,10,0,0],[2,5,8160,2300,8000,8000,13600,[],1019,10,0,0],[3,5,12240,4200,19000,19000,32300,[[217004,3],[217005,3]],1019,10,0,0],[4,5,18300,6600,32000,32000,54400,[],1019,10,0,0],[5,5,34800,9100,35000,35000,59500,[],1019,10,0,0]]},{"id":217007,"branchId":217,"row":5,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_310.webp","name":{"vi":"Tốc Độ Hành Quân","en":"March Speed"},"levels":[[1,5,5460,1100,7000,7000,11900,[[217006,1]],1002,2,0,0],[2,5,8160,2300,8000,8000,13600,[],1002,2,0,0],[3,5,12240,4200,19000,19000,32300,[[217006,3]],1002,2,0,0],[4,5,18300,6600,32000,32000,54400,[],1002,2,0,0],[5,5,34800,9100,35000,35000,59500,[],1002,2,0,0]]},{"id":217008,"branchId":217,"row":5,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_307.webp","name":{"vi":"Tải trọng quân đội","en":"Troop Load Capacity"},"levels":[[1,8,5460,1100,7000,7000,11900,[[217006,1]],1052,2,0,0],[2,8,8160,2300,8000,8000,13600,[],1052,2,0,0],[3,8,12240,4200,19000,19000,32300,[[217006,3]],1052,2,0,0],[4,8,18300,6600,32000,32000,54400,[],1052,2,0,0],[5,8,34800,9100,35000,35000,59500,[],1052,2,0,0]]},{"id":217009,"branchId":217,"row":6,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_1004.webp","name":{"vi":"Mở khóa Rút Về","en":"Unlock Recall"},"description":{"vi":"Mở khóa tính năng Rút Về","en":"Unlocks the Recall feature"},"levels":[[1,15,18300,6600,19000,19000,32300,[[217007,1],[217008,1]],0,0,0,0]]},{"id":217010,"branchId":217,"row":7,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Tấn Công của Lính II","en":"Troop Attack II"},"levels":[[1,15,34800,2500,35000,35000,59500,[[217009,1]],10103,2,0,0],[2,15,69540,5500,50000,50000,85000,[],10103,2,0,0],[3,15,132120,9000,70000,70000,119000,[],10103,2,0,0],[4,15,132120,12500,70000,70000,119000,[],10103,2,0,0],[5,18,237840,17200,130000,130000,221000,[],10103,2,0,0]]},{"id":217011,"branchId":217,"row":7,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"Lính HP II","en":"Troop HP II"},"levels":[[1,18,34800,2500,35000,35000,59500,[[217009,1]],10104,2,0,0],[2,18,69540,5500,50000,50000,85000,[],10104,2,0,0],[3,18,132120,9000,70000,70000,119000,[],10104,2,0,0],[4,18,132120,12500,70000,70000,119000,[],10104,2,0,0],[5,22,237840,17200,130000,130000,221000,[],10104,2,0,0]]},{"id":217012,"branchId":217,"row":8,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Sát thương công thành của đội ngũ II","en":"Queue Siege Damage II"},"levels":[[1,22,34800,2500,35000,35000,59500,[[217010,1]],45,2,0,0],[2,22,69540,5500,50000,50000,85000,[],45,2,0,0],[3,22,132120,9000,70000,70000,119000,[[217010,3]],45,2,0,0],[4,22,132120,12500,70000,70000,119000,[],45,2,0,0],[5,25,237840,17200,130000,130000,221000,[],45,2,0,0]]},{"id":217013,"branchId":217,"row":8,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"Giảm Sát Thương Đội Thủ Thành II","en":"Garrison DMG Reduction II"},"levels":[[1,25,34800,2500,35000,35000,59500,[[217011,1]],48,2,0,0],[2,25,69540,5500,50000,50000,85000,[],48,2,0,0],[3,25,132120,9000,70000,70000,119000,[[217011,3]],48,2,0,0],[4,25,132120,12500,70000,70000,119000,[],48,2,0,0],[5,28,237840,17200,130000,130000,221000,[],48,2,0,0]]},{"id":217014,"branchId":217,"row":9,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_509.webp","name":{"vi":"Giới Hạn Xuất Chinh III","en":"March Capacity III"},"levels":[[1,28,237840,4700,130000,130000,221000,[[217012,1],[217013,1]],1019,10,0,0],[2,28,404280,10000,160000,160000,272000,[],1019,10,0,0],[3,28,646800,17000,280000,280000,476000,[[217012,3],[217013,3]],1019,10,0,0],[4,28,646800,24000,280000,280000,476000,[],1019,10,0,0],[5,30,970200,31700,340000,340000,578000,[],1019,10,0,0]]},{"id":217015,"branchId":217,"row":10,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_310.webp","name":{"vi":"Tốc độ đội ngũ II","en":"Queue March Speed II"},"levels":[[1,30,237840,4700,130000,130000,221000,[[217014,1]],1002,2,0,0],[2,30,404280,10000,160000,160000,272000,[],1002,2,0,0],[3,30,646800,17000,280000,280000,476000,[[217014,3]],1002,2,0,0],[4,30,646800,24000,280000,280000,476000,[],1002,2,0,0],[5,32,970200,31700,340000,340000,578000,[],1002,2,0,0]]},{"id":217016,"branchId":217,"row":10,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_307.webp","name":{"vi":"Tải trọng quân đội","en":"Troop Load Capacity"},"levels":[[1,32,237840,4700,130000,130000,221000,[[217014,1]],1052,2,0,0],[2,32,404280,10000,160000,160000,272000,[],1052,2,0,0],[3,32,646800,17000,280000,280000,476000,[[217014,3]],1052,2,0,0],[4,32,646800,24000,280000,280000,476000,[],1052,2,0,0],[5,35,970200,31700,340000,340000,578000,[],1052,2,0,0]]},{"id":217017,"branchId":217,"row":11,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Tấn Công của Lính III","en":"Troop Attack III"},"levels":[[1,35,237840,4700,130000,130000,221000,[[217015,1]],10103,2,0,0],[2,35,404280,10000,160000,160000,272000,[],10103,2,0,0],[3,35,646800,17000,280000,280000,476000,[[217015,3]],10103,2,0,0],[4,35,646800,24000,280000,280000,476000,[],10103,2,0,0],[5,35,970200,31700,340000,340000,578000,[],10103,2,0,0]]},{"id":217018,"branchId":217,"row":11,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"Lính HP III","en":"Troop HP III"},"levels":[[1,35,970200,7700,340000,340000,578000,[[217016,1]],10104,2,0,0],[2,35,1901640,19900,900000,900000,1530000,[],10104,2,0,0],[3,35,3213720,35400,1400000,1400000,2380000,[[217016,3]],10104,2,0,0],[4,35,4627740,57900,2900000,2900000,4930000,[],10104,2,0,0],[5,35,6663960,88300,6000000,6000000,10200000,[],10104,2,0,0]]},{"id":217019,"branchId":217,"row":12,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"ST Công Thành Của Đội III","en":"Queue Siege Damage III"},"levels":[[1,35,970200,7700,340000,340000,578000,[[217017,1]],45,2,0,0],[2,35,1901640,19900,900000,900000,1530000,[],45,2,0,0],[3,35,3213720,35400,1400000,1400000,2380000,[[217017,3]],45,2,0,0],[4,35,4627740,57900,2900000,2900000,4930000,[],45,2,0,0],[5,35,6663960,88300,6000000,6000000,10200000,[],45,2,0,0]]},{"id":217020,"branchId":217,"row":12,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"Giảm Sát Thương Đội Thủ Thành III","en":"Garrison DMG Reduction III"},"levels":[[1,35,1358280,10300,600000,600000,1020000,[[217018,1]],48,2,0,0],[2,35,2472120,24200,1100000,1100000,1870000,[],48,2,0,0],[3,35,3856440,41500,1800000,1800000,3060000,[[217018,3]],48,2,0,0],[4,35,5553300,68200,5000000,5000000,8500000,[],48,2,0,0],[5,35,7996740,104200,8000000,8000000,13600000,[],48,2,0,0]]},{"id":217021,"branchId":217,"row":14,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_509.webp","name":{"vi":"Giới Hạn Xuất Chinh IV","en":"March Capacity IV"},"levels":[[1,35,1901640,12200,900000,900000,1530000,[[217019,1],[217020,1]],1019,10,0,0],[2,35,3213720,27700,1400000,1400000,2380000,[],1019,10,0,0],[3,35,4627740,50200,2900000,2900000,4930000,[[217019,3],[217020,3]],1019,10,0,0],[4,35,6663960,80600,6000000,6000000,10200000,[],1019,10,0,0],[5,35,9596040,123100,11000000,11000000,18700000,[],1019,10,0,0]]},{"id":110101,"branchId":11,"row":1,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_302.webp","name":{"vi":"Tốc độ thu thập Gỗ I","en":"Timber Gathering Speed I"},"levels":[[1,10,619,50,2700,2700,2135,[],1004,2,0,0],[2,10,743,150,3250,3250,2565,[],1004,2,0,0],[3,10,866,250,3750,3750,2990,[],1004,2,0,0],[4,10,1052,350,4550,4550,3630,[],1004,2,0,0],[5,10,1238,450,5350,5350,4270,[],1004,2,0,0],[6,10,1547,600,6700,6700,5340,[],1004,2,0,0],[7,10,1918,750,8300,8300,6620,[],1004,2,0,0],[8,10,2413,950,10450,10450,8325,[],1004,2,0,0],[9,10,3032,1200,13100,13100,10460,[],1004,2,0,0],[10,10,3713,1500,16050,16050,12810,[],1004,2,0,0]]},{"id":110102,"branchId":11,"row":1,"col":2,"maxLevel":10,"icon":"/images/tech/research/tech_301.webp","name":{"vi":"Tốc độ thu thập Ruby I","en":"Ruby Gathering Speed I"},"levels":[[1,10,619,50,2700,2700,2135,[],1006,2,0,0],[2,10,743,150,3250,3250,2565,[],1006,2,0,0],[3,10,866,250,3750,3750,2990,[],1006,2,0,0],[4,10,1052,350,4550,4550,3630,[],1006,2,0,0],[5,10,1238,450,5350,5350,4270,[],1006,2,0,0],[6,10,1547,600,6700,6700,5340,[],1006,2,0,0],[7,10,1918,750,8300,8300,6620,[],1006,2,0,0],[8,10,2413,950,10450,10450,8325,[],1006,2,0,0],[9,10,3032,1200,13100,13100,10460,[],1006,2,0,0],[10,10,3713,1500,16050,16050,12810,[],1006,2,0,0]]},{"id":110103,"branchId":11,"row":1,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_303.webp","name":{"vi":"Tốc độ thu thập Đá I","en":"Stone Gathering Speed I"},"levels":[[1,10,619,50,2700,2700,2135,[],1005,2,0,0],[2,10,743,150,3250,3250,2565,[],1005,2,0,0],[3,10,866,250,3750,3750,2990,[],1005,2,0,0],[4,10,1052,350,4550,4550,3630,[],1005,2,0,0],[5,10,1238,450,5350,5350,4270,[],1005,2,0,0],[6,10,1547,600,6700,6700,5340,[],1005,2,0,0],[7,10,1918,750,8300,8300,6620,[],1005,2,0,0],[8,10,2413,950,10450,10450,8325,[],1005,2,0,0],[9,10,3032,1200,13100,13100,10460,[],1005,2,0,0],[10,10,3713,1500,16050,16050,12810,[],1005,2,0,0]]},{"id":110202,"branchId":11,"row":2,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_1101.webp","name":{"vi":"Mở khóa thưởng cấp thấp","en":"Unlock Basic Rewards"},"description":{"vi":"Mở khóa thưởng mức 4~6 của Quân Bị Hội","en":"Unlocks Guild Arms Race reward tiers 4-6"},"levels":[[1,10,34283,800,44350,44350,35475,[[110101,1],[110102,1],[110103,1]],0,0,0,0]]},{"id":110301,"branchId":11,"row":3,"col":1,"maxLevel":1,"icon":"/images/tech/research/tech_1102.webp","name":{"vi":"Nhận thêm tài nguyên","en":"Extra Resource Gain"},"description":{"vi":"Trong thời gian Quân Bị Hội nhận thêm Gỗ*500, Đá*500 (đánh hoang dã, Tập Kết, Rương boss, Treo Thưởng)","en":"Grants +500 Timber and +500 Stone from hunting, rallies, boss chests, and bounties during Guild Arms Race"},"levels":[[1,10,68567,1100,59150,59150,47300,[[110202,1]],0,0,0,0]]},{"id":110303,"branchId":11,"row":3,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_307.webp","name":{"vi":"Tải trọng quân đội","en":"Troop Load Capacity"},"levels":[[1,10,30942,500,26700,26700,21345,[[110202,1]],1052,1,0,0],[2,10,37130,1100,32050,32050,25615,[[110202,1]],1052,1,0,0],[3,10,43318,1800,37400,37400,29885,[[110202,1]],1052,1,0,0],[4,10,52601,2650,45400,45400,36285,[[110202,1]],1052,1,0,0],[5,10,61883,3650,53400,53400,42690,[[110202,1]],1052,1,0,0],[6,10,77354,4900,66700,66700,53360,[[110202,1]],1052,1,0,0],[7,10,95919,6450,82750,82750,66165,[[110202,1]],1052,1,0,0],[8,10,120673,8400,104050,104050,83240,[[110202,1]],1052,1,0,0],[9,10,151614,10850,130750,130750,104585,[[110202,1]],1052,1,0,0],[10,10,185650,13850,160100,160100,128060,[[110202,1]],1052,1,0,0]]},{"id":110401,"branchId":11,"row":4,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_510.webp","name":{"vi":"Tốc Độ Huấn Luyện Lính","en":"Troop Training Speed"},"levels":[[1,10,37130,600,32050,32050,25615,[[110301,1]],1016,2,0,0],[2,10,44556,1350,38450,38450,30735,[[110301,1]],1016,2,0,0],[3,10,51982,2200,44850,44850,35860,[[110301,1]],1016,2,0,0],[4,10,63121,3250,54450,54450,43540,[[110301,1]],1016,2,0,0],[5,10,74260,4450,64050,64050,51225,[[110301,1]],1016,2,0,0],[6,10,92825,5950,80050,80050,64030,[[110301,1]],1016,2,0,0],[7,10,115103,7800,99250,99250,79400,[[110301,1]],1016,2,0,0],[8,10,144807,10150,124900,124900,99885,[[110301,1]],1016,2,0,0],[9,10,181937,13100,156900,156900,125500,[[110301,1]],1016,2,0,0],[10,10,222780,16700,192100,192100,153670,[[110301,1]],1016,2,0,0]]},{"id":110403,"branchId":11,"row":4,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_300.webp","name":{"vi":"Tốc độ Xây I","en":"Construction Speed I"},"levels":[[1,10,37130,600,32050,32050,25615,[[110303,1]],1034,2,0,0],[2,10,44556,1350,38450,38450,30735,[[110303,2]],1034,2,0,0],[3,10,51982,2200,44850,44850,35860,[[110303,3]],1034,2,0,0],[4,10,63121,3250,54450,54450,43540,[[110303,4]],1034,2,0,0],[5,10,74260,4450,64050,64050,51225,[[110303,5]],1034,2,0,0],[6,10,92825,5950,80050,80050,64030,[[110303,6]],1034,2,0,0],[7,10,115103,7800,99250,99250,79400,[[110303,7]],1034,2,0,0],[8,10,144807,10150,124900,124900,99885,[[110303,8]],1034,2,0,0],[9,10,181937,13100,156900,156900,125500,[[110303,9]],1034,2,0,0],[10,10,222780,16700,192100,192100,153670,[[110303,10]],1034,2,0,0]]},{"id":110502,"branchId":11,"row":5,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_1103.webp","name":{"vi":"Mở khóa thưởng cao cấp","en":"Unlock Advanced Rewards"},"description":{"vi":"Mở khóa thưởng mức 7~9 của Quân Bị Hội","en":"Unlocks Guild Arms Race reward tiers 7-9"},"levels":[[1,15,119992,1950,103500,103500,82770,[[110401,8],[110403,8]],0,0,0,0]]},{"id":110602,"branchId":11,"row":6,"col":2,"maxLevel":10,"icon":"/images/tech/research/tech_1104.webp","name":{"vi":"Điểm Hoang Dã Quân Bị Hội","en":"GAR Wild Hunt Points"},"levels":[[1,15,55695,900,48050,48050,38420,[[110502,1]],1079,1.5,0,0],[2,15,66834,2000,57650,57650,46105,[[110502,1]],1079,1.5,0,0],[3,15,77973,3300,67250,67250,53785,[[110502,1]],1079,1.5,0,0],[4,15,94682,4850,81650,81650,65310,[[110502,1]],1079,1.5,0,0],[5,15,111390,6650,96050,96050,76835,[[110502,1]],1079,1.5,0,0],[6,15,139238,8900,120100,120100,96045,[[110502,1]],1079,1.5,0,0],[7,15,172655,11700,148900,148900,119095,[[110502,1]],1079,1.5,0,0],[8,15,217211,15200,187300,187300,149830,[[110502,1]],1079,1.5,0,0],[9,15,272906,19600,235350,235350,188245,[[110502,1]],1079,1.5,0,0],[10,15,334170,25000,288150,288150,230505,[[110502,1]],1079,1.5,0,0]]},{"id":110701,"branchId":11,"row":7,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_1106.webp","name":{"vi":"Điểm Công Trình Quân Bị Hội","en":"GAR Construction Points"},"levels":[[1,15,74260,1200,64050,64050,51225,[[110602,1]],1080,1.5,0,0],[2,15,89112,2650,76850,76850,61470,[[110602,2]],1080,1.5,0,0],[3,15,103964,4350,89650,89650,71715,[[110602,3]],1080,1.5,0,0],[4,15,126242,6400,108850,108850,87080,[[110602,4]],1080,1.5,0,0],[5,15,148520,8800,128100,128100,102450,[[110602,5]],1080,1.5,0,0],[6,15,185650,11800,160100,160100,128060,[[110602,6]],1080,1.5,0,0],[7,15,230206,15500,198500,198500,158795,[[110602,7]],1080,1.5,0,0],[8,15,289614,20150,249750,249750,199770,[[110602,8]],1080,1.5,0,0],[9,15,363874,26000,313750,313750,250995,[[110602,9]],1080,1.5,0,0],[10,15,445560,33150,384200,384200,307340,[[110602,10]],1080,1.5,0,0]]},{"id":110703,"branchId":11,"row":7,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_1107.webp","name":{"vi":"Điểm Công Nghệ Quân Bị Hội","en":"GAR Tech Points"},"levels":[[1,15,74260,1200,64050,64050,51225,[[110602,1]],1083,1.5,0,0],[2,15,89112,2650,76850,76850,61470,[[110602,2]],1083,1.5,0,0],[3,15,103964,4350,89650,89650,71715,[[110602,3]],1083,1.5,0,0],[4,15,126242,6400,108850,108850,87080,[[110602,4]],1083,1.5,0,0],[5,15,148520,8800,128100,128100,102450,[[110602,5]],1083,1.5,0,0],[6,15,185650,11800,160100,160100,128060,[[110602,6]],1083,1.5,0,0],[7,15,230206,15500,198500,198500,158795,[[110602,7]],1083,1.5,0,0],[8,15,289614,20150,249750,249750,199770,[[110602,8]],1083,1.5,0,0],[9,15,363874,26000,313750,313750,250995,[[110602,9]],1083,1.5,0,0],[10,15,445560,33150,384200,384200,307340,[[110602,10]],1083,1.5,0,0]]},{"id":110801,"branchId":11,"row":8,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_1108.webp","name":{"vi":"Điểm Chiêu Mộ Quân Bị Hội","en":"GAR Recruitment Points"},"levels":[[1,15,86637,1400,74750,74750,59765,[[110701,1]],1082,1.5,0,0],[2,15,103964,3100,89650,89650,71715,[[110701,2]],1082,1.5,0,0],[3,15,121291,5050,104600,104600,83665,[[110701,3]],1082,1.5,0,0],[4,15,147282,7450,127000,127000,101595,[[110701,4]],1082,1.5,0,0],[5,15,173273,10250,149450,149450,119525,[[110701,5]],1082,1.5,0,0],[6,15,216592,13750,186800,186800,149405,[[110701,6]],1082,1.5,0,0],[7,15,268574,18100,231600,231600,185260,[[110701,7]],1082,1.5,0,0],[8,15,337883,23550,291350,291350,233065,[[110701,8]],1082,1.5,0,0],[9,15,424520,30400,366050,366050,292825,[[110701,9]],1082,1.5,0,0],[10,15,519820,38750,448250,448250,358565,[[110701,10]],1082,1.5,0,0]]},{"id":110803,"branchId":11,"row":8,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Điểm Huấn Luyện Lính Quân Bị Hội","en":"GAR Troop Training Points"},"levels":[[1,15,86637,1400,74750,74750,59765,[[110703,1]],1081,1.5,0,0],[2,15,103964,3100,89650,89650,71715,[[110703,2]],1081,1.5,0,0],[3,15,121291,5050,104600,104600,83665,[[110703,3]],1081,1.5,0,0],[4,15,147282,7450,127000,127000,101595,[[110703,4]],1081,1.5,0,0],[5,15,173273,10250,149450,149450,119525,[[110703,5]],1081,1.5,0,0],[6,15,216592,13750,186800,186800,149405,[[110703,6]],1081,1.5,0,0],[7,15,268574,18100,231600,231600,185260,[[110703,7]],1081,1.5,0,0],[8,15,337883,23550,291350,291350,233065,[[110703,8]],1081,1.5,0,0],[9,15,424520,30400,366050,366050,292825,[[110703,9]],1081,1.5,0,0],[10,15,519820,38750,448250,448250,358565,[[110703,10]],1081,1.5,0,0]]},{"id":110902,"branchId":11,"row":9,"col":2,"maxLevel":10,"icon":"/images/tech/research/tech_1110.webp","name":{"vi":"Điểm Diệt Địch Của Hội","en":"GAR Enemy Kill Points"},"levels":[[1,15,92825,1500,80050,80050,64030,[[110801,8],[110803,8]],1085,1.5,0,0],[2,15,111390,3300,96050,96050,76835,[[110801,8],[110803,8]],1085,1.5,0,0],[3,15,129955,5400,112100,112100,89645,[[110801,8],[110803,8]],1085,1.5,0,0],[4,15,157803,7950,136100,136100,108850,[[110801,8],[110803,8]],1085,1.5,0,0],[5,15,185650,10950,160100,160100,128060,[[110801,8],[110803,8]],1085,1.5,0,0],[6,15,232063,14700,200100,200100,160075,[[110801,8],[110803,8]],1085,1.5,0,0],[7,15,287758,19350,248150,248150,198490,[[110801,8],[110803,8]],1085,1.5,0,0],[8,15,362018,25200,312150,312150,249715,[[110801,8],[110803,8]],1085,1.5,0,0],[9,15,454843,32500,392200,392200,313745,[[110801,8],[110803,8]],1085,1.5,0,0],[10,15,556950,41450,480250,480250,384175,[[110801,8],[110803,8]],1085,1.5,0,0]]},{"id":111002,"branchId":11,"row":10,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_1111.webp","name":{"vi":"Một lần nữa","en":"One More Time"},"description":{"vi":"Khi nhận tất cả thưởng của Quân Bị Hội có thể nhận gấp đôi","en":"Doubles all Guild Arms Race rewards upon claiming"},"levels":[[1,20,308550,4950,266050,266050,212835,[[110902,10]],0,0,0,0]]},{"id":120101,"branchId":12,"row":1,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Tấn Công của Anh Hùng I","en":"Hero Attack I"},"levels":[[1,10,2894,150,7200,7200,6195,[],103,2,0,0],[2,10,3473,350,8600,8600,7435,[],103,2,0,0],[3,10,4052,550,10050,10050,8675,[],103,2,0,0],[4,10,4920,800,12200,12200,10530,[],103,2,0,0],[5,10,5788,1100,14350,14350,12390,[],103,2,0,0],[6,10,7235,1450,17950,17950,15485,[],103,2,0,0],[7,10,8971,1900,22250,22250,19200,[],103,2,0,0],[8,10,11287,2450,27950,27950,24155,[],103,2,0,0],[9,10,14181,3150,35100,35100,30350,[],103,2,0,0],[10,10,17364,4000,43000,43000,37165,[],103,2,0,0]]},{"id":120103,"branchId":12,"row":1,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"HP Anh Hùng I","en":"Hero HP I"},"levels":[[1,10,2894,150,7200,7200,6195,[],104,2,0,0],[2,10,3473,350,8600,8600,7435,[],104,2,0,0],[3,10,4052,550,10050,10050,8675,[],104,2,0,0],[4,10,4920,800,12200,12200,10530,[],104,2,0,0],[5,10,5788,1100,14350,14350,12390,[],104,2,0,0],[6,10,7235,1450,17950,17950,15485,[],104,2,0,0],[7,10,8971,1900,22250,22250,19200,[],104,2,0,0],[8,10,11287,2450,27950,27950,24155,[],104,2,0,0],[9,10,14181,3150,35100,35100,30350,[],104,2,0,0],[10,10,17364,4000,43000,43000,37165,[],104,2,0,0]]},{"id":120201,"branchId":12,"row":2,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Tấn Công của Lính I","en":"Troop Attack I"},"levels":[[1,10,8682,250,10750,10750,9295,[[120101,1]],10103,2,0,0],[2,10,10419,500,12900,12900,11150,[[120101,2]],10103,2,0,0],[3,10,12155,800,15050,15050,13010,[[120101,3]],10103,2,0,0],[4,10,14760,1200,18300,18300,15795,[[120101,4]],10103,2,0,0],[5,10,17364,1650,21500,21500,18585,[[120101,5]],10103,2,0,0],[6,10,21705,2200,26900,26900,23230,[[120101,6]],10103,2,0,0],[7,10,26914,2850,33350,33350,28800,[[120101,7]],10103,2,0,0],[8,10,33860,3700,41950,41950,36235,[[120101,8]],10103,2,0,0],[9,10,42542,4750,52650,52650,45525,[[120101,9]],10103,2,0,0],[10,10,52093,6000,64500,64500,55745,[[120101,10]],10103,2,0,0]]},{"id":120203,"branchId":12,"row":2,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"Lính HP I","en":"Troop HP I"},"levels":[[1,10,8682,250,10750,10750,9295,[[120103,1]],10104,2,0,0],[2,10,10419,500,12900,12900,11150,[[120103,2]],10104,2,0,0],[3,10,12155,800,15050,15050,13010,[[120103,3]],10104,2,0,0],[4,10,14760,1200,18300,18300,15795,[[120103,4]],10104,2,0,0],[5,10,17364,1650,21500,21500,18585,[[120103,5]],10104,2,0,0],[6,10,21705,2200,26900,26900,23230,[[120103,6]],10104,2,0,0],[7,10,26914,2850,33350,33350,28800,[[120103,7]],10104,2,0,0],[8,10,33860,3700,41950,41950,36235,[[120103,8]],10104,2,0,0],[9,10,42542,4750,52650,52650,45525,[[120103,9]],10104,2,0,0],[10,10,52093,6000,64500,64500,55745,[[120103,10]],10104,2,0,0]]},{"id":120302,"branchId":12,"row":3,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_705.webp","name":{"vi":"Tăng Sát Thương Tập Kết","en":"Rally DMG Boost"},"levels":[[1,10,24073,400,17900,17900,15460,[[120201,8],[120203,8]],1200113,1,0,0],[2,10,31295,900,23250,23250,20095,[[120201,8],[120203,8]],1200113,1,0,0],[3,10,43332,1600,32200,32200,27825,[[120201,8],[120203,8]],1200113,1,0,0],[4,10,64998,2600,48300,48300,41735,[[120201,8],[120203,8]],1200113,1,0,0],[5,10,103516,4200,76900,76900,66465,[[120201,8],[120203,8]],1200113,1,0,0]]},{"id":120401,"branchId":12,"row":4,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Tấn công của Anh Hùng khi cướp I","en":"Hero Plunder Attack I"},"levels":[[1,10,38587,600,28700,28700,24775,[[120302,1]],158,1,0,0],[2,10,46304,1300,34400,34400,29730,[[120302,2]],158,1,0,0],[3,10,54022,2150,40150,40150,34685,[[120302,3]],158,1,0,0],[4,10,65598,3150,48750,48750,42120,[[120302,4]],158,1,0,0],[5,10,77174,4350,57350,57350,49550,[[120302,5]],158,1,0,0],[6,10,96468,5800,71650,71650,61940,[[120302,5]],158,1,0,0],[7,10,119620,7600,88850,88850,76800,[[120302,5]],158,1,0,0],[8,10,150489,9900,111750,111750,96620,[[120302,5]],158,1,0,0],[9,10,189076,12750,140400,140400,121395,[[120302,5]],158,1,0,0],[10,10,231522,16250,171950,171950,148645,[[120302,5]],158,1,0,0]]},{"id":120403,"branchId":12,"row":4,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"HP của Anh Hùng khi cướp I","en":"Hero Plunder HP I"},"levels":[[1,10,38587,600,28700,28700,24775,[[120302,1]],159,1,0,0],[2,10,46304,1300,34400,34400,29730,[[120302,2]],159,1,0,0],[3,10,54022,2150,40150,40150,34685,[[120302,3]],159,1,0,0],[4,10,65598,3150,48750,48750,42120,[[120302,4]],159,1,0,0],[5,10,77174,4350,57350,57350,49550,[[120302,5]],159,1,0,0],[6,10,96468,5800,71650,71650,61940,[[120302,5]],159,1,0,0],[7,10,119620,7600,88850,88850,76800,[[120302,5]],159,1,0,0],[8,10,150489,9900,111750,111750,96620,[[120302,5]],159,1,0,0],[9,10,189076,12750,140400,140400,121395,[[120302,5]],159,1,0,0],[10,10,231522,16250,171950,171950,148645,[[120302,5]],159,1,0,0]]},{"id":120501,"branchId":12,"row":5,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Tấn công của lính khi cướp I","en":"Troop Plunder Attack I"},"levels":[[1,15,57881,900,43000,43000,37165,[[120401,1]],10158,1,0,0],[2,15,69457,1950,51600,51600,44595,[[120401,2]],10158,1,0,0],[3,15,81033,3200,60200,60200,52030,[[120401,3]],10158,1,0,0],[4,15,98397,4700,73100,73100,63175,[[120401,4]],10158,1,0,0],[5,15,115761,6450,86000,86000,74325,[[120401,5]],10158,1,0,0],[6,15,144701,8650,107450,107450,92905,[[120401,6]],10158,1,0,0],[7,15,179430,11350,133250,133250,115200,[[120401,7]],10158,1,0,0],[8,15,225734,14750,167650,167650,144930,[[120401,8]],10158,1,0,0],[9,15,283615,19050,210600,210600,182090,[[120401,9]],10158,1,0,0],[10,15,347283,24300,257900,257900,222970,[[120401,10]],10158,1,0,0]]},{"id":120503,"branchId":12,"row":5,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"HP của lính khi cướp I","en":"Troop Plunder HP I"},"levels":[[1,15,57881,900,43000,43000,37165,[[120403,1]],10159,1,0,0],[2,15,69457,1950,51600,51600,44595,[[120403,2]],10159,1,0,0],[3,15,81033,3200,60200,60200,52030,[[120403,3]],10159,1,0,0],[4,15,98397,4700,73100,73100,63175,[[120403,4]],10159,1,0,0],[5,15,115761,6450,86000,86000,74325,[[120403,5]],10159,1,0,0],[6,15,144701,8650,107450,107450,92905,[[120403,6]],10159,1,0,0],[7,15,179430,11350,133250,133250,115200,[[120403,7]],10159,1,0,0],[8,15,225734,14750,167650,167650,144930,[[120403,8]],10159,1,0,0],[9,15,283615,19050,210600,210600,182090,[[120403,9]],10159,1,0,0],[10,15,347283,24300,257900,257900,222970,[[120403,10]],10159,1,0,0]]},{"id":120602,"branchId":12,"row":6,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_310.webp","name":{"vi":"Gia tốc hành quân khi cướp","en":"Plunder March Speedup"},"levels":[[1,15,96294,1450,71500,71500,61825,[[120501,8],[120503,8]],1076,10,0,0],[2,15,125182,3350,92950,92950,80375,[[120501,8],[120503,8]],1076,10,0,0],[3,15,173329,6000,128700,128700,111285,[[120501,8],[120503,8]],1076,10,0,0],[4,15,259993,9950,193050,193050,166925,[[120501,8],[120503,8]],1076,10,0,0],[5,15,414063,16200,307450,307450,265845,[[120501,8],[120503,8]],1076,10,0,0]]},{"id":120701,"branchId":12,"row":7,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Tấn công của Anh Hùng khi cướp II","en":"Hero Plunder Attack II"},"levels":[[1,15,86821,1350,64500,64500,55745,[[120602,1]],158,2,0,0],[2,15,104185,2950,77400,77400,66890,[[120602,2]],158,2,0,0],[3,15,121549,4800,90250,90250,78040,[[120602,3]],158,2,0,0],[4,15,147595,7050,109600,109600,94765,[[120602,4]],158,2,0,0],[5,15,173642,9700,128950,128950,111485,[[120602,5]],158,2,0,0],[6,15,217052,13000,161200,161200,139355,[[120602,5]],158,2,0,0],[7,15,269145,17050,199850,199850,172800,[[120602,5]],158,2,0,0],[8,15,338601,22150,251450,251450,217395,[[120602,5]],158,2,0,0],[9,15,425422,28550,315900,315900,273135,[[120602,5]],158,2,0,0],[10,15,520925,36400,386800,386800,334450,[[120602,5]],158,2,0,0]]},{"id":120703,"branchId":12,"row":7,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"HP của Anh Hùng khi cướp II","en":"Hero Plunder HP II"},"levels":[[1,15,86821,1350,64500,64500,55745,[[120602,1]],159,2,0,0],[2,15,104185,2950,77400,77400,66890,[[120602,2]],159,2,0,0],[3,15,121549,4800,90250,90250,78040,[[120602,3]],159,2,0,0],[4,15,147595,7050,109600,109600,94765,[[120602,4]],159,2,0,0],[5,15,173642,9700,128950,128950,111485,[[120602,5]],159,2,0,0],[6,15,217052,13000,161200,161200,139355,[[120602,5]],159,2,0,0],[7,15,269145,17050,199850,199850,172800,[[120602,5]],159,2,0,0],[8,15,338601,22150,251450,251450,217395,[[120602,5]],159,2,0,0],[9,15,425422,28550,315900,315900,273135,[[120602,5]],159,2,0,0],[10,15,520925,36400,386800,386800,334450,[[120602,5]],159,2,0,0]]},{"id":120801,"branchId":12,"row":8,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Tấn công của lính khi cướp II","en":"Troop Plunder Attack II"},"levels":[[1,15,106114,1600,78800,78800,68130,[[120701,1]],10158,2,0,0],[2,15,127337,3550,94550,94550,81755,[[120701,2]],10158,2,0,0],[3,15,148560,5800,110350,110350,95385,[[120701,3]],10158,2,0,0],[4,15,180394,8550,133950,133950,115820,[[120701,4]],10158,2,0,0],[5,15,212229,11750,157600,157600,136260,[[120701,5]],10158,2,0,0],[6,15,265286,15750,197000,197000,170325,[[120701,6]],10158,2,0,0],[7,15,328954,20700,244250,244250,211200,[[120701,7]],10158,2,0,0],[8,15,413846,26950,307300,307300,265705,[[120701,8]],10158,2,0,0],[9,15,519960,34750,386100,386100,333835,[[120701,9]],10158,2,0,0],[10,15,636686,44350,472750,472750,408775,[[120701,10]],10158,2,0,0]]},{"id":120803,"branchId":12,"row":8,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"HP của lính khi cướp II","en":"Troop Plunder HP II"},"levels":[[1,15,106114,1600,78800,78800,68130,[[120703,1]],10159,2,0,0],[2,15,127337,3550,94550,94550,81755,[[120703,2]],10159,2,0,0],[3,15,148560,5800,110350,110350,95385,[[120703,3]],10159,2,0,0],[4,15,180394,8550,133950,133950,115820,[[120703,4]],10159,2,0,0],[5,15,212229,11750,157600,157600,136260,[[120703,5]],10159,2,0,0],[6,15,265286,15750,197000,197000,170325,[[120703,6]],10159,2,0,0],[7,15,328954,20700,244250,244250,211200,[[120703,7]],10159,2,0,0],[8,15,413846,26950,307300,307300,265705,[[120703,8]],10159,2,0,0],[9,15,519960,34750,386100,386100,333835,[[120703,9]],10159,2,0,0],[10,15,636686,44350,472750,472750,408775,[[120703,10]],10159,2,0,0]]},{"id":120902,"branchId":12,"row":9,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_707.webp","name":{"vi":"Giảm Sát Thương Tập Kết","en":"Rally DMG Reduction"},"levels":[[1,15,144441,2200,107250,107250,92740,[[120801,8],[120803,8]],1200114,1,0,0],[2,15,187773,5050,139450,139450,120560,[[120801,8],[120803,8]],1200114,1,0,0],[3,15,259993,9000,193050,193050,166925,[[120801,8],[120803,8]],1200114,1,0,0],[4,15,389990,14900,289600,289600,250390,[[120801,8],[120803,8]],1200114,1,0,0],[5,15,621095,24250,461200,461200,398765,[[120801,8],[120803,8]],1200114,1,0,0]]},{"id":121001,"branchId":12,"row":10,"col":1,"maxLevel":1,"icon":"/images/tech/research/tech_1202.webp","name":{"vi":"Lv Lính Liên Minh","en":"League Troop Level"},"levels":[[1,20,347380,7000,357150,357150,308810,[[120902,1]],1086,1,0,0]]},{"id":121002,"branchId":12,"row":10,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_1203.webp","name":{"vi":"Lv Lính Bộ Tộc","en":"Horde Troop Level"},"levels":[[1,20,347380,7000,357150,357150,308810,[[120902,1]],1087,1,0,0]]},{"id":121003,"branchId":12,"row":10,"col":3,"maxLevel":1,"icon":"/images/tech/research/tech_1204.webp","name":{"vi":"Lv Lính Thiên Nhiên","en":"Nature Troop Level"},"levels":[[1,20,347380,7000,357150,357150,308810,[[120902,1]],1088,1,0,0]]},{"id":215001,"branchId":215,"row":1,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_203.webp","name":{"vi":"Tấn Công của Lính I","en":"Troop Attack I"},"levels":[[1,1,1920,300,500,500,850,[],10103,1,0,0],[2,1,2520,800,1300,1300,2210,[],10103,1,0,0],[3,1,3240,1500,2500,2500,4250,[],10103,1,0,0],[4,1,4200,2400,3900,3900,6630,[],10103,1,0,0],[5,1,5460,3500,7000,7000,11900,[],10103,1,0,0]]},{"id":215002,"branchId":215,"row":1,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Toàn Quân Xuất Kích","en":"Full Army Deployment"},"levels":[[1,1,1920,300,500,500,850,[],57,100,0,0],[2,1,2520,800,1300,1300,2210,[],57,100,0,0],[3,1,3240,1500,2500,2500,4250,[],57,100,0,0],[4,1,4200,2400,3900,3900,6630,[],57,100,0,0],[5,1,5460,3500,7000,7000,11900,[],57,100,0,0]]},{"id":215003,"branchId":215,"row":2,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_204.webp","name":{"vi":"Lính HP I","en":"Troop HP I"},"levels":[[1,1,1920,300,500,500,850,[[215001,1],[215002,1]],10104,1,0,0],[2,1,2520,800,1300,1300,2210,[],10104,1,0,0],[3,1,3240,1500,2500,2500,4250,[[215001,3],[215002,3]],10104,1,0,0],[4,1,4200,2400,3900,3900,6630,[],10104,1,0,0],[5,1,5460,3500,7000,7000,11900,[],10104,1,0,0]]},{"id":215004,"branchId":215,"row":3,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_307.webp","name":{"vi":"Đặc Huấn Tải Trọng","en":"Load Capacity Training"},"levels":[[1,5,1920,300,500,500,850,[[215003,1]],1052,1,0,0],[2,5,2520,800,1300,1300,2210,[],1052,1,0,0],[3,5,3240,1500,2500,2500,4250,[[215003,3]],1052,1,0,0],[4,5,4200,2400,3900,3900,6630,[],1052,1,0,0],[5,5,5460,3500,7000,7000,11900,[],1052,1,0,0]]},{"id":215005,"branchId":215,"row":4,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_203.webp","name":{"vi":"Tấn Công của Lính II","en":"Troop Attack II"},"levels":[[1,5,5460,1100,7000,7000,11900,[[215004,1]],10103,1,0,0],[2,5,8160,2300,8000,8000,13600,[],10103,1,0,0],[3,5,12240,4200,19000,19000,32300,[[215004,3]],10103,1,0,0],[4,5,18300,6600,32000,32000,54400,[],10103,1,0,0],[5,5,34800,9100,35000,35000,59500,[],10103,1,0,0]]},{"id":215006,"branchId":215,"row":4,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Toàn Quân Xuất Kích","en":"Full Army Deployment"},"levels":[[1,5,5460,1100,7000,7000,11900,[[215004,1]],57,100,0,0],[2,5,8160,2300,8000,8000,13600,[],57,100,0,0],[3,5,12240,4200,19000,19000,32300,[[215004,3]],57,100,0,0],[4,5,18300,6600,32000,32000,54400,[],57,100,0,0],[5,5,34800,9100,35000,35000,59500,[],57,100,0,0]]},{"id":215007,"branchId":215,"row":5,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_204.webp","name":{"vi":"Lính HP II","en":"Troop HP II"},"levels":[[1,5,5460,1100,7000,7000,11900,[[215005,1],[215006,1]],10104,1,0,0],[2,5,8160,2300,8000,8000,13600,[],10104,1,0,0],[3,5,12240,4200,19000,19000,32300,[[215005,3],[215006,3]],10104,1,0,0],[4,5,18300,6600,32000,32000,54400,[],10104,1,0,0],[5,5,34800,9100,35000,35000,59500,[],10104,1,0,0]]},{"id":215008,"branchId":215,"row":6,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_307.webp","name":{"vi":"Đặc Huấn Tải Trọng","en":"Load Capacity Training"},"levels":[[1,8,5460,1100,7000,7000,11900,[[215007,1]],1052,1,0,0],[2,8,8160,2300,8000,8000,13600,[],1052,1,0,0],[3,8,12240,4200,19000,19000,32300,[[215007,3]],1052,1,0,0],[4,8,18300,6600,32000,32000,54400,[],1052,1,0,0],[5,8,34800,9100,35000,35000,59500,[],1052,1,0,0]]},{"id":215009,"branchId":215,"row":7,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_203.webp","name":{"vi":"Tấn Công của Lính III","en":"Troop Attack III"},"levels":[[1,15,34800,2500,35000,35000,59500,[[215008,1]],10103,1.5,0,0],[2,15,69540,5500,50000,50000,85000,[],10103,1.5,0,0],[3,15,132120,9000,70000,70000,119000,[[215008,3]],10103,1.5,0,0],[4,15,132120,12500,70000,70000,119000,[],10103,1.5,0,0],[5,15,237840,17200,130000,130000,221000,[],10103,1.5,0,0]]},{"id":215010,"branchId":215,"row":7,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Toàn Quân Xuất Kích","en":"Full Army Deployment"},"levels":[[1,18,34800,2500,35000,35000,59500,[[215008,1]],57,100,0,0],[2,18,69540,5500,50000,50000,85000,[],57,100,0,0],[3,18,132120,9000,70000,70000,119000,[[215008,3]],57,100,0,0],[4,18,132120,12500,70000,70000,119000,[],57,100,0,0],[5,18,237840,17200,130000,130000,221000,[],57,100,0,0]]},{"id":215011,"branchId":215,"row":8,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_204.webp","name":{"vi":"Lính HP III","en":"Troop HP III"},"levels":[[1,22,34800,2500,35000,35000,59500,[[215009,1],[215010,1]],10104,1.5,0,0],[2,22,69540,5500,50000,50000,85000,[],10104,1.5,0,0],[3,22,132120,9000,70000,70000,119000,[[215009,3],[215010,3]],10104,1.5,0,0],[4,22,132120,12500,70000,70000,119000,[],10104,1.5,0,0],[5,22,237840,17200,130000,130000,221000,[],10104,1.5,0,0]]},{"id":215012,"branchId":215,"row":9,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_307.webp","name":{"vi":"Đặc Huấn Tải Trọng","en":"Load Capacity Training"},"levels":[[1,25,34800,2500,35000,35000,59500,[[215011,1]],1052,1.5,0,0],[2,25,69540,5500,50000,50000,85000,[],1052,1.5,0,0],[3,25,132120,9000,70000,70000,119000,[[215011,3]],1052,1.5,0,0],[4,25,132120,12500,70000,70000,119000,[],1052,1.5,0,0],[5,25,237840,17200,130000,130000,221000,[],1052,1.5,0,0]]},{"id":215013,"branchId":215,"row":10,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_203.webp","name":{"vi":"Tấn Công của Lính IV","en":"Troop Attack IV"},"levels":[[1,28,237840,4700,130000,130000,221000,[[215012,1]],10103,1.5,0,0],[2,28,404280,10000,160000,160000,272000,[],10103,1.5,0,0],[3,28,646800,17000,280000,280000,476000,[[215012,3]],10103,1.5,0,0],[4,28,646800,24000,280000,280000,476000,[],10103,1.5,0,0],[5,28,970200,31700,340000,340000,578000,[],10103,1.5,0,0]]},{"id":215014,"branchId":215,"row":10,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Toàn Quân Xuất Kích","en":"Full Army Deployment"},"levels":[[1,30,237840,4700,130000,130000,221000,[[215012,1]],57,150,0,0],[2,30,404280,10000,160000,160000,272000,[],57,150,0,0],[3,30,646800,17000,280000,280000,476000,[[215012,3]],57,150,0,0],[4,30,646800,24000,280000,280000,476000,[],57,150,0,0],[5,30,970200,31700,340000,340000,578000,[],57,150,0,0]]},{"id":215015,"branchId":215,"row":11,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_204.webp","name":{"vi":"Lính HP IV","en":"Troop HP IV"},"levels":[[1,32,237840,4700,130000,130000,221000,[[215013,1],[215014,1]],10104,1.5,0,0],[2,32,404280,10000,160000,160000,272000,[],10104,1.5,0,0],[3,32,646800,17000,280000,280000,476000,[[215013,3],[215014,3]],10104,1.5,0,0],[4,32,646800,24000,280000,280000,476000,[],10104,1.5,0,0],[5,32,970200,31700,340000,340000,578000,[],10104,1.5,0,0]]},{"id":215016,"branchId":215,"row":12,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_307.webp","name":{"vi":"Đặc Huấn Tải Trọng","en":"Load Capacity Training"},"levels":[[1,35,237840,4700,130000,130000,221000,[[215015,1]],1052,1.5,0,0],[2,35,404280,10000,160000,160000,272000,[],1052,1.5,0,0],[3,35,646800,17000,280000,280000,476000,[[215015,3]],1052,1.5,0,0],[4,35,646800,24000,280000,280000,476000,[],1052,1.5,0,0],[5,35,970200,31700,340000,340000,578000,[],1052,1.5,0,0]]},{"id":215017,"branchId":215,"row":13,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_203.webp","name":{"vi":"Tấn Công của Lính V","en":"Troop Attack V"},"levels":[[1,35,970200,7700,340000,340000,578000,[[215016,1]],10103,1.5,0,0],[2,35,1901640,19900,900000,900000,1530000,[],10103,1.5,0,0],[3,35,3213720,35400,1400000,1400000,2380000,[[215016,3]],10103,1.5,0,0],[4,35,4627740,57900,2900000,2900000,4930000,[],10103,1.5,0,0],[5,35,6663960,88300,6000000,6000000,10200000,[],10103,1.5,0,0]]},{"id":215018,"branchId":215,"row":13,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_1109.webp","name":{"vi":"Toàn Quân Xuất Kích","en":"Full Army Deployment"},"levels":[[1,35,970200,7700,340000,340000,578000,[[215016,1]],57,150,0,0],[2,35,1901640,19900,900000,900000,1530000,[],57,150,0,0],[3,35,3213720,35400,1400000,1400000,2380000,[[215016,3]],57,150,0,0],[4,35,4627740,57900,2900000,2900000,4930000,[],57,150,0,0],[5,35,6663960,88300,6000000,6000000,10200000,[],57,150,0,0]]},{"id":215019,"branchId":215,"row":14,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_204.webp","name":{"vi":"HP của Lính V","en":"Troop HP V"},"levels":[[1,35,1358280,10300,600000,600000,1020000,[[215017,1],[215018,1]],10104,1.5,0,0],[2,35,2472120,24200,1100000,1100000,1870000,[],10104,1.5,0,0],[3,35,3856440,41500,1800000,1800000,3060000,[[215017,3],[215018,3]],10104,1.5,0,0],[4,35,5553300,68200,5000000,5000000,8500000,[],10104,1.5,0,0],[5,35,7996740,104200,8000000,8000000,13600000,[],10104,1.5,0,0]]},{"id":215020,"branchId":215,"row":15,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_307.webp","name":{"vi":"Đặc Huấn Tải Trọng","en":"Load Capacity Training"},"levels":[[1,35,1901640,12200,900000,900000,1530000,[[215018,1]],1052,1.5,0,0],[2,35,3213720,27700,1400000,1400000,2380000,[],1052,1.5,0,0],[3,35,4627740,50200,2900000,2900000,4930000,[[215018,3]],1052,1.5,0,0],[4,35,6663960,80600,6000000,6000000,10200000,[],1052,1.5,0,0],[5,35,9596040,123100,11000000,11000000,18700000,[],1052,1.5,0,0]]},{"id":214001,"branchId":214,"row":1,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_league_hero_dmg.webp","name":{"vi":"Chuyên Hóa Liên Minh","en":"League Specialization"},"levels":[[1,1,1140,200,1840,1840,3128,[],3018,2,0,0],[2,1,2460,900,4900,4900,8330,[],3018,2,0,0],[3,1,6120,2000,15000,15000,25500,[],3018,2,0,0],[4,1,26100,4400,70000,70000,119000,[],3018,2,0,0],[5,1,178380,8800,250000,250000,425000,[],3018,2,0,0]]},{"id":214002,"branchId":214,"row":2,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_tree_league_hero_atk.webp","name":{"vi":"Tấn Công Liên minh","en":"League Attack"},"levels":[[1,1,1440,300,1500,1500,2550,[[214001,1]],3103,2,0,0],[2,1,3180,1100,7800,7800,13260,[],3103,2,0,0],[3,1,9180,2900,38000,38000,64600,[[214001,3]],3103,2,0,0],[4,1,52200,5700,98000,98000,166600,[],3103,2,0,0],[5,1,303240,10700,320000,320000,544000,[],3103,2,0,0]]},{"id":214003,"branchId":214,"row":2,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_tree_league_hero_hp.webp","name":{"vi":"Phòng Thủ Liên minh","en":"League Defense"},"levels":[[1,1,1440,300,1500,1500,2550,[[214001,1]],3104,2,0,0],[2,1,3180,1100,7800,7800,13260,[],3104,2,0,0],[3,1,9180,2900,38000,38000,64600,[[214001,3]],3104,2,0,0],[4,1,52200,5700,98000,98000,166600,[],3104,2,0,0],[5,1,303240,10700,320000,320000,544000,[],3104,2,0,0]]},{"id":214004,"branchId":214,"row":3,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_league_hero_dmgrdc.webp","name":{"vi":"Giảm Sát Thương Liên minh","en":"League DMG Reduction"},"levels":[[1,5,1860,500,4400,4400,7480,[[214002,1],[214003,1]],3019,2,0,0],[2,5,4080,1500,13000,13000,22100,[],3019,2,0,0],[3,5,13740,3800,64000,64000,108800,[[214002,3],[214003,3]],3019,2,0,0],[4,5,99120,7100,140000,140000,238000,[],3019,2,0,0],[5,5,485100,13800,560000,560000,952000,[],3019,2,0,0]]},{"id":214005,"branchId":214,"row":4,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_nature_hero_dmg.webp","name":{"vi":"Chuyên Hóa Thiên Nhiên","en":"Nature Specialization"},"levels":[[1,5,2460,700,4900,4900,8330,[[214004,1]],5018,2,0,0],[2,5,6120,1800,15000,15000,25500,[],5018,2,0,0],[3,5,26100,4200,70000,70000,119000,[[214004,3]],5018,2,0,0],[4,5,178380,8600,250000,250000,425000,[],5018,2,0,0],[5,5,727680,15900,670000,670000,1139000,[],5018,2,0,0]]},{"id":214006,"branchId":214,"row":5,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_tree_nature_hero_atk.webp","name":{"vi":"Tấn công Thiên Nhiên","en":"Nature Attack"},"levels":[[1,5,3180,800,7800,7800,13260,[[214005,1]],5103,2,0,0],[2,5,9180,2600,38000,38000,64600,[],5103,2,0,0],[3,5,52200,5400,98000,98000,166600,[[214005,3]],5103,2,0,0],[4,5,303240,10400,320000,320000,544000,[],5103,2,0,0],[5,5,1018740,20200,1200000,1200000,2040000,[],5103,2,0,0]]},{"id":214007,"branchId":214,"row":5,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_tree_nature_hero_hp.webp","name":{"vi":"Phòng Thủ Thiên Nhiên","en":"Nature Defense"},"levels":[[1,5,3180,800,7800,7800,13260,[[214005,1]],5104,2,0,0],[2,5,9180,2600,38000,38000,64600,[],5104,2,0,0],[3,5,52200,5400,98000,98000,166600,[[214005,3]],5104,2,0,0],[4,5,303240,10400,320000,320000,544000,[],5104,2,0,0],[5,5,1018740,20200,1200000,1200000,2040000,[],5104,2,0,0]]},{"id":214008,"branchId":214,"row":6,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_nature_hero_dmgrdc.webp","name":{"vi":"Giảm Sát Thương Thiên Nhiên","en":"Nature DMG Reduction"},"levels":[[1,8,4080,1000,13000,13000,22100,[[214006,1],[214007,1]],5019,2,0,0],[2,8,13740,3300,64000,64000,108800,[],5019,2,0,0],[3,8,99120,6600,140000,140000,238000,[[214006,3],[214007,3]],5019,2,0,0],[4,8,485100,13300,560000,560000,952000,[],5019,2,0,0],[5,8,1426200,24800,1700000,1700000,2890000,[],5019,2,0,0]]},{"id":214009,"branchId":214,"row":7,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_horde_hero_dmg.webp","name":{"vi":"Bộ Tộc Chuyên Hóa","en":"Horde Specialization"},"levels":[[1,10,6120,1100,15000,15000,25500,[[214008,1]],4018,2,0,0],[2,10,26100,3500,70000,70000,119000,[],4018,2,0,0],[3,10,178380,7900,250000,250000,425000,[[214008,3]],4018,2,0,0],[4,10,727680,15200,670000,670000,1139000,[],4018,2,0,0],[5,10,1854060,28300,2200000,2200000,3740000,[],4018,2,0,0]]},{"id":214010,"branchId":214,"row":8,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_tree_horde_hero_atk.webp","name":{"vi":"Bộ Tộc Tấn Công","en":"Horde Attack"},"levels":[[1,11,9180,1800,38000,38000,64600,[[214009,1]],4103,2,0,0],[2,11,52200,4600,98000,98000,166600,[],4103,2,0,0],[3,11,303240,9600,320000,320000,544000,[[214009,3]],4103,2,0,0],[4,11,1018740,19400,1200000,1200000,2040000,[],4103,2,0,0],[5,11,2410320,34100,2800000,2800000,4760000,[],4103,2,0,0]]},{"id":214011,"branchId":214,"row":8,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_tree_horde_hero_hp.webp","name":{"vi":"Bộ Tộc Phòng Thủ","en":"Horde Defense"},"levels":[[1,15,9180,1800,38000,38000,64600,[[214009,1]],4104,2,0,0],[2,15,52200,4600,98000,98000,166600,[],4104,2,0,0],[3,15,303240,9600,320000,320000,544000,[[214009,3]],4104,2,0,0],[4,15,1018740,19400,1200000,1200000,2040000,[],4104,2,0,0],[5,15,2410320,34100,2800000,2800000,4760000,[],4104,2,0,0]]},{"id":214012,"branchId":214,"row":9,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_horde_hero_dmgrdc.webp","name":{"vi":"Bộ Tộc Giảm ST","en":"Horde DMG Reduction"},"levels":[[1,16,13740,2300,64000,64000,108800,[[214010,1],[214011,1]],4019,2,0,0],[2,16,99120,5600,140000,140000,238000,[],4019,2,0,0],[3,16,485100,12300,560000,560000,952000,[[214010,3],[214011,3]],4019,2,0,0],[4,16,1426200,23800,1700000,1700000,2890000,[],4019,2,0,0],[5,16,2892360,40200,3500000,3500000,5950000,[],4019,2,0,0]]},{"id":214013,"branchId":214,"row":10,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_league_hero_dmg.webp","name":{"vi":"Chuyên Hóa Liên Minh","en":"League Specialization"},"levels":[[1,17,26100,2400,70000,70000,119000,[[214012,1]],3018,3,0,0],[2,17,178380,6800,250000,250000,425000,[],3018,3,0,0],[3,17,727680,14100,670000,670000,1139000,[[214012,3]],3018,3,0,0],[4,17,1854060,27200,2200000,2200000,3740000,[],3018,3,0,0],[5,17,3470820,48600,5800000,5800000,9860000,[],3018,3,0,0]]},{"id":214014,"branchId":214,"row":11,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_tree_league_hero_atk.webp","name":{"vi":"Tấn Công Liên minh","en":"League Attack"},"levels":[[1,18,52200,2800,98000,98000,166600,[[214013,1]],3103,3,0,0],[2,18,303240,7800,320000,320000,544000,[],3103,3,0,0],[3,18,1018740,17600,1200000,1200000,2040000,[[214013,3]],3103,3,0,0],[4,18,2410320,32300,2800000,2800000,4760000,[],3103,3,0,0],[5,18,4164960,57600,8100000,8100000,13770000,[],3103,3,0,0]]},{"id":214015,"branchId":214,"row":11,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_tree_league_hero_hp.webp","name":{"vi":"Phòng Thủ Liên minh","en":"League Defense"},"levels":[[1,19,52200,2800,98000,98000,166600,[[214013,1]],3104,3,0,0],[2,19,303240,7800,320000,320000,544000,[],3104,3,0,0],[3,19,1018740,17600,1200000,1200000,2040000,[[214013,3]],3104,3,0,0],[4,19,2410320,32300,2800000,2800000,4760000,[],3104,3,0,0],[5,19,4164960,57600,8100000,8100000,13770000,[],3104,3,0,0]]},{"id":214016,"branchId":214,"row":12,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_league_hero_dmgrdc.webp","name":{"vi":"Giảm Sát Thương Liên minh","en":"League DMG Reduction"},"levels":[[1,20,99120,3300,140000,140000,238000,[[214014,1],[214015,1]],3019,3,0,0],[2,20,485100,10000,560000,560000,952000,[],3019,3,0,0],[3,20,1426200,21500,1700000,1700000,2890000,[[214014,3],[214015,3]],3019,3,0,0],[4,20,2892360,37900,3500000,3500000,5950000,[],3019,3,0,0],[5,20,4997940,66700,11000000,11000000,18700000,[],3019,3,0,0]]},{"id":214017,"branchId":214,"row":13,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_nature_hero_dmg.webp","name":{"vi":"Chuyên Hóa Thiên Nhiên","en":"Nature Specialization"},"levels":[[1,21,178380,4400,250000,250000,425000,[[214016,1]],5018,3,0,0],[2,21,727680,11700,670000,670000,1139000,[],5018,3,0,0],[3,21,1854060,24800,2200000,2200000,3740000,[[214016,3]],5018,3,0,0],[4,21,3470820,46200,5800000,5800000,9860000,[],5018,3,0,0],[5,21,5997540,80300,15000000,15000000,25500000,[],5018,3,0,0]]},{"id":214018,"branchId":214,"row":14,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_tree_nature_hero_atk.webp","name":{"vi":"Tấn công Thiên Nhiên","en":"Nature Attack"},"levels":[[1,22,303240,5000,320000,320000,544000,[[214017,1]],5103,3,0,0],[2,22,1018740,14800,1200000,1200000,2040000,[],5103,3,0,0],[3,22,2410320,29500,2800000,2800000,4760000,[[214017,3]],5103,3,0,0],[4,22,4164960,54800,8100000,8100000,13770000,[],5103,3,0,0],[5,22,7197060,95200,21000000,21000000,35700000,[],5103,3,0,0]]},{"id":214019,"branchId":214,"row":14,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_tree_nature_hero_hp.webp","name":{"vi":"Phòng Thủ Thiên Nhiên","en":"Nature Defense"},"levels":[[1,23,303240,5000,320000,320000,544000,[[214017,1]],5104,3,0,0],[2,23,1018740,14800,1200000,1200000,2040000,[],5104,3,0,0],[3,23,2410320,29500,2800000,2800000,4760000,[[214017,3]],5104,3,0,0],[4,23,4164960,54800,8100000,8100000,13770000,[],5104,3,0,0],[5,23,7197060,95200,21000000,21000000,35700000,[],5104,3,0,0]]},{"id":214020,"branchId":214,"row":15,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_nature_hero_dmgrdc.webp","name":{"vi":"Giảm Sát Thương Thiên Nhiên","en":"Nature DMG Reduction"},"levels":[[1,25,485100,6700,560000,560000,952000,[[214018,1],[214019,1]],5019,3,0,0],[2,25,1426200,18200,1700000,1700000,2890000,[],5019,3,0,0],[3,25,2892360,34600,3500000,3500000,5950000,[[214018,3],[214019,3]],5019,3,0,0],[4,25,4997940,63400,11000000,11000000,18700000,[],5019,3,0,0],[5,25,7197060,103800,21000000,21000000,35700000,[],5019,3,0,0]]},{"id":214021,"branchId":214,"row":16,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_horde_hero_dmg.webp","name":{"vi":"Bộ Tộc Chuyên Hóa","en":"Horde Specialization"},"levels":[[1,28,727680,7300,670000,670000,1139000,[[214020,1]],4018,3,0,0],[2,28,1854060,20400,2200000,2200000,3740000,[],4018,3,0,0],[3,28,3470820,41800,5800000,5800000,9860000,[[214020,3]],4018,3,0,0],[4,28,4997940,70600,11000000,11000000,18700000,[],4018,3,0,0],[5,28,7197060,111000,21000000,21000000,35700000,[],4018,3,0,0]]},{"id":214022,"branchId":214,"row":17,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_tree_horde_hero_atk.webp","name":{"vi":"Bộ Tộc Tấn Công","en":"Horde Attack"},"levels":[[1,30,1018740,9800,1200000,1200000,2040000,[[214021,1]],4103,3,0,0],[2,30,2410320,24500,2800000,2800000,4760000,[],4103,3,0,0],[3,30,4164960,49800,8100000,8100000,13770000,[[214021,3]],4103,3,0,0],[4,30,5997540,83900,15000000,15000000,25500000,[],4103,3,0,0],[5,30,7197060,124300,21000000,21000000,35700000,[],4103,3,0,0]]},{"id":214023,"branchId":214,"row":17,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_tree_horde_hero_hp.webp","name":{"vi":"Bộ Tộc Phòng Thủ","en":"Horde Defense"},"levels":[[1,30,1018740,9800,1200000,1200000,2040000,[[214021,1]],4104,3,0,0],[2,30,2410320,24500,2800000,2800000,4760000,[],4104,3,0,0],[3,30,4164960,49800,8100000,8100000,13770000,[[214021,3]],4104,3,0,0],[4,30,5997540,83900,15000000,15000000,25500000,[],4104,3,0,0],[5,30,7197060,124300,21000000,21000000,35700000,[],4104,3,0,0]]},{"id":214024,"branchId":214,"row":18,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_horde_hero_dmgrdc.webp","name":{"vi":"Bộ Tộc Giảm ST","en":"Horde DMG Reduction"},"levels":[[1,35,1426200,11500,1700000,1700000,2890000,[[214022,1],[214023,1]],4019,3,0,0],[2,35,2410320,26200,2800000,2800000,4760000,[],4019,3,0,0],[3,35,3470820,47600,5800000,5800000,9860000,[[214022,3],[214023,3]],4019,3,0,0],[4,35,4997940,76400,11000000,11000000,18700000,[],4019,3,0,0],[5,35,7197060,116800,21000000,21000000,35700000,[],4019,3,0,0]]},{"id":214025,"branchId":214,"row":19,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_all_hero_dmg.webp","name":{"vi":"Chuyên Hóa Sát thương","en":"Damage Specialization"},"levels":[[1,35,1854060,13100,2200000,2200000,3740000,[[214024,1]],18,3,0,0],[2,35,2892360,29500,3500000,3500000,5950000,[],18,3,0,0],[3,35,4164960,54800,8100000,8100000,13770000,[[214024,3]],18,3,0,0],[4,35,5997540,88900,15000000,15000000,25500000,[],18,3,0,0],[5,35,7197060,129300,21000000,21000000,35700000,[],18,3,0,0]]},{"id":214026,"branchId":214,"row":20,"col":1,"maxLevel":5,"icon":"/images/tech/research/tech_tree_all_hero_atk.webp","name":{"vi":"Chuyên Hóa Tấn công","en":"Attack Specialization"},"levels":[[1,35,2410320,14700,2800000,2800000,4760000,[[214025,1]],103,3,0,0],[2,35,3470820,36100,5800000,5800000,9860000,[],103,3,0,0],[3,35,4997940,64900,11000000,11000000,18700000,[[214025,3]],103,3,0,0],[4,35,5997540,99000,15000000,15000000,25500000,[],103,3,0,0],[5,35,7197060,139400,21000000,21000000,35700000,[],103,3,0,0]]},{"id":214027,"branchId":214,"row":20,"col":3,"maxLevel":5,"icon":"/images/tech/research/tech_tree_all_hero_hp.webp","name":{"vi":"Chuyên Hóa Phòng thủ","en":"Defense Specialization"},"levels":[[1,35,2410320,14700,2800000,2800000,4760000,[[214025,1]],104,3,0,0],[2,35,3470820,36100,5800000,5800000,9860000,[],104,3,0,0],[3,35,4997940,64900,11000000,11000000,18700000,[[214025,3]],104,3,0,0],[4,35,5997540,99000,15000000,15000000,25500000,[],104,3,0,0],[5,35,7197060,139400,21000000,21000000,35700000,[],104,3,0,0]]},{"id":214028,"branchId":214,"row":21,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_tree_all_hero_dmgrdc.webp","name":{"vi":"Chuyên Hóa Giảm Sát Thương","en":"DMG Reduction Specialization"},"levels":[[1,35,2892360,16400,3500000,3500000,5950000,[[214026,1],[214027,1]],19,3,0,0],[2,35,4164960,41700,8100000,8100000,13770000,[],19,3,0,0],[3,35,4997940,70500,11000000,11000000,18700000,[[214026,3],[214027,3]],19,3,0,0],[4,35,5997540,104600,15000000,15000000,25500000,[],19,3,0,0],[5,35,7197060,145000,21000000,21000000,35700000,[],19,3,0,0]]},{"id":5010102,"branchId":501,"row":1,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_a_1010904.webp","name":{"vi":"Nâng cấp mùa giải","en":"Season Upgrade"},"levels":[[1,20,1741,50,9100,9100,15130,[],1148,2,1151,10],[2,20,2264,100,11800,11800,19665,[],1148,2,1151,10],[3,20,3134,150,16350,16350,27230,[],1148,2,1151,10],[4,20,5301,200,29550,29550,40845,[],1148,2,1151,10],[5,20,8387,300,49050,49050,65045,[],1148,2,1151,10]]},{"id":5010201,"branchId":501,"row":2,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_102.webp","name":{"vi":"Tốc độ Nghiên Cứu I","en":"Research Speed I"},"levels":[[1,20,3056,50,15950,15950,26550,[[5010102,1]],1033,2,0,0],[2,20,3667,100,19150,19150,31855,[[5010102,2]],1033,2,0,0],[3,20,4278,150,22300,22300,37165,[[5010102,3]],1033,2,0,0],[4,20,5195,200,27100,27100,45130,[[5010102,4]],1033,2,0,0],[5,20,6111,300,31900,31900,53095,[[5010102,5]],1033,2,0,0],[6,20,7334,400,38250,38250,63710,[[5010102,5]],1033,2,0,0],[7,20,8861,500,46200,46200,76985,[[5010102,5]],1033,2,0,0],[8,20,10695,600,55750,55750,92910,[[5010102,5]],1033,2,0,0],[9,20,12834,750,66900,66900,111495,[[5010102,5]],1033,2,0,0],[10,20,15278,900,79650,79650,132730,[[5010102,5]],1033,2,0,0]]},{"id":5010203,"branchId":501,"row":2,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_510.webp","name":{"vi":"Tốc Độ Huấn Luyện Lính","en":"Troop Training Speed"},"levels":[[1,20,3056,50,15950,15950,26550,[[5010102,1]],1016,2,0,0],[2,20,3667,100,19150,19150,31855,[[5010102,2]],1016,2,0,0],[3,20,4278,150,22300,22300,37165,[[5010102,3]],1016,2,0,0],[4,20,5195,200,27100,27100,45130,[[5010102,4]],1016,2,0,0],[5,20,6111,300,31900,31900,53095,[[5010102,5]],1016,2,0,0],[6,20,7334,400,38250,38250,63710,[[5010102,5]],1016,2,0,0],[7,20,8861,500,46200,46200,76985,[[5010102,5]],1016,2,0,0],[8,20,10695,600,55750,55750,92910,[[5010102,5]],1016,2,0,0],[9,20,12834,750,66900,66900,111495,[[5010102,5]],1016,2,0,0],[10,20,15278,900,79650,79650,132730,[[5010102,5]],1016,2,0,0]]},{"id":5010302,"branchId":501,"row":3,"col":2,"maxLevel":2,"icon":"/images/tech/research/tech_a_1010602.webp","name":{"vi":"Nâng cấp thi đấu","en":"Guild Race Upgrade"},"description":{"vi":"Mở khóa bậc phần thưởng bổ sung cho Thi Đấu Hội","en":"Unlocks extra Guild Race reward tiers"},"levels":[[1,20,24938,250,130000,130000,216650,[[5010201,8],[5010203,8]],0,0,0,0],[2,20,52370,750,273000,273000,454960,[[5010201,8],[5010203,8]],0,0,0,0]]},{"id":5010401,"branchId":501,"row":4,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_102.webp","name":{"vi":"Tốc Độ Nghiên Cứu II","en":"Research Speed II"},"levels":[[1,20,6111,100,31900,31900,53095,[[5010302,1]],1033,3,0,0],[2,20,7334,200,38250,38250,63710,[[5010302,2]],1033,3,0,0],[3,20,8556,300,44600,44600,74330,[[5010302,2]],1033,3,0,0],[4,20,10389,400,54200,54200,90260,[[5010302,2]],1033,3,0,0],[5,20,12223,550,63750,63750,106185,[[5010302,2]],1033,3,0,0],[6,20,14667,700,76500,76500,127420,[[5010302,2]],1033,3,0,0],[7,20,17723,900,92400,92400,153965,[[5010302,2]],1033,3,0,0],[8,20,21390,1100,111500,111500,185820,[[5010302,2]],1033,3,0,0],[9,20,25667,1350,133800,133800,222985,[[5010302,2]],1033,3,0,0],[10,20,30557,1650,159300,159300,265460,[[5010302,2]],1033,3,0,0]]},{"id":5010403,"branchId":501,"row":4,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_510.webp","name":{"vi":"Tốc Độ Huấn Luyện Lính","en":"Troop Training Speed"},"levels":[[1,20,6111,100,31900,31900,53095,[[5010302,1]],1016,3,0,0],[2,20,7334,200,38250,38250,63710,[[5010302,2]],1016,3,0,0],[3,20,8556,300,44600,44600,74330,[[5010302,2]],1016,3,0,0],[4,20,10389,400,54200,54200,90260,[[5010302,2]],1016,3,0,0],[5,20,12223,550,63750,63750,106185,[[5010302,2]],1016,3,0,0],[6,20,14667,700,76500,76500,127420,[[5010302,2]],1016,3,0,0],[7,20,17723,900,92400,92400,153965,[[5010302,2]],1016,3,0,0],[8,20,21390,1100,111500,111500,185820,[[5010302,2]],1016,3,0,0],[9,20,25667,1350,133800,133800,222985,[[5010302,2]],1016,3,0,0],[10,20,30557,1650,159300,159300,265460,[[5010302,2]],1016,3,0,0]]},{"id":5010502,"branchId":501,"row":5,"col":2,"maxLevel":1,"icon":"/images/tech/research/tech_2015.webp","name":{"vi":"Giới hạn Tập Kết","en":"Rally Capacity Limit"},"levels":[[1,20,115962,1000,604450,604450,1007410,[[5010401,8],[5010403,8]],1051,1,0,0]]},{"id":5010601,"branchId":501,"row":6,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_2029.webp","name":{"vi":"Lính Liên Minh Cường Công I","en":"League Troop Onslaught I"},"levels":[[1,20,12223,150,63750,63750,106185,[[5010502,1]],21023,1,0,0],[2,20,14667,300,76500,76500,127420,[[5010502,1]],21023,1,0,0],[3,20,17112,450,89200,89200,148660,[[5010502,1]],21023,1,0,0],[4,20,20778,650,108350,108350,180515,[[5010502,1]],21023,1,0,0],[5,20,24445,900,127450,127450,212370,[[5010502,1]],21023,1,0,0],[6,20,29334,1200,152950,152950,254840,[[5010502,1]],21023,1,0,0],[7,20,35446,1550,184800,184800,307930,[[5010502,1]],21023,1,0,0],[8,20,42779,1950,223000,223000,371640,[[5010502,1]],21023,1,0,0],[9,20,51335,2400,267600,267600,445970,[[5010502,1]],21023,1,0,0],[10,20,61113,2950,318550,318550,530915,[[5010502,1]],21023,1,0,0]]},{"id":5010602,"branchId":501,"row":6,"col":2,"maxLevel":10,"icon":"/images/tech/research/tech_2028.webp","name":{"vi":"Lính Bộ Tộc Cường Công I","en":"Horde Troop Onslaught I"},"levels":[[1,20,12223,150,63750,63750,106185,[[5010502,1]],21025,1,0,0],[2,20,14667,300,76500,76500,127420,[[5010502,1]],21025,1,0,0],[3,20,17112,450,89200,89200,148660,[[5010502,1]],21025,1,0,0],[4,20,20778,650,108350,108350,180515,[[5010502,1]],21025,1,0,0],[5,20,24445,900,127450,127450,212370,[[5010502,1]],21025,1,0,0],[6,20,29334,1200,152950,152950,254840,[[5010502,1]],21025,1,0,0],[7,20,35446,1550,184800,184800,307930,[[5010502,1]],21025,1,0,0],[8,20,42779,1950,223000,223000,371640,[[5010502,1]],21025,1,0,0],[9,20,51335,2400,267600,267600,445970,[[5010502,1]],21025,1,0,0],[10,20,61113,2950,318550,318550,530915,[[5010502,1]],21025,1,0,0]]},{"id":5010603,"branchId":501,"row":6,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_2027.webp","name":{"vi":"Lính Thiên Nhiên Cường Công I","en":"Nature Troop Onslaught I"},"levels":[[1,20,12223,150,63750,63750,106185,[[5010502,1]],21027,1,0,0],[2,20,14667,300,76500,76500,127420,[[5010502,1]],21027,1,0,0],[3,20,17112,450,89200,89200,148660,[[5010502,1]],21027,1,0,0],[4,20,20778,650,108350,108350,180515,[[5010502,1]],21027,1,0,0],[5,20,24445,900,127450,127450,212370,[[5010502,1]],21027,1,0,0],[6,20,29334,1200,152950,152950,254840,[[5010502,1]],21027,1,0,0],[7,20,35446,1550,184800,184800,307930,[[5010502,1]],21027,1,0,0],[8,20,42779,1950,223000,223000,371640,[[5010502,1]],21027,1,0,0],[9,20,51335,2400,267600,267600,445970,[[5010502,1]],21027,1,0,0],[10,20,61113,2950,318550,318550,530915,[[5010502,1]],21027,1,0,0]]},{"id":5010702,"branchId":501,"row":7,"col":2,"maxLevel":5,"icon":"/images/tech/research/tech_a_1010602.webp","name":{"vi":"Tăng Cường Gắn Kết","en":"Unity Enhancement"},"levels":[[1,20,34823,350,181550,181550,302525,[[5010601,1],[5010602,1],[5010603,1]],1138,3,0,0],[2,20,45270,750,236000,236000,393285,[[5010601,2],[5010602,2],[5010603,2]],1138,3,0,0],[3,20,62682,1300,326750,326750,544545,[[5010601,3],[5010602,3],[5010603,3]],1138,3,0,0],[4,20,94023,2150,490100,490100,816820,[[5010601,4],[5010602,4],[5010603,4]],1138,3,0,0],[5,20,149741,3450,780550,780550,1300860,[[5010601,5],[5010602,5],[5010603,5]],1138,3,0,0]]},{"id":5010801,"branchId":501,"row":8,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_2018.webp","name":{"vi":"Lính Liên Minh Cố Thủ I","en":"League Troop Fortification I"},"levels":[[1,20,22917,200,119500,119500,199095,[[5010702,1]],21024,1,0,0],[2,20,27501,450,143350,143350,238915,[[5010702,2]],21024,1,0,0],[3,20,32084,750,167250,167250,278730,[[5010702,3]],21024,1,0,0],[4,20,38960,1100,203100,203100,338460,[[5010702,4]],21024,1,0,0],[5,20,45835,1500,238950,238950,398185,[[5010702,5]],21024,1,0,0],[6,20,55002,2000,286700,286700,477825,[[5010702,5]],21024,1,0,0],[7,20,66460,2600,346450,346450,577370,[[5010702,5]],21024,1,0,0],[8,20,80211,3300,418100,418100,696825,[[5010702,5]],21024,1,0,0],[9,20,96253,4150,501750,501750,836190,[[5010702,5]],21024,1,0,0],[10,20,114587,5150,597300,597300,995465,[[5010702,5]],21024,1,0,0]]},{"id":5010802,"branchId":501,"row":8,"col":2,"maxLevel":10,"icon":"/images/tech/research/tech_2017.webp","name":{"vi":"Lính Bộ Tộc Cố Thủ I","en":"Horde Troop Fortification I"},"levels":[[1,20,22917,200,119500,119500,199095,[[5010702,1]],21026,1,0,0],[2,20,27501,450,143350,143350,238915,[[5010702,2]],21026,1,0,0],[3,20,32084,750,167250,167250,278730,[[5010702,3]],21026,1,0,0],[4,20,38960,1100,203100,203100,338460,[[5010702,4]],21026,1,0,0],[5,20,45835,1500,238950,238950,398185,[[5010702,5]],21026,1,0,0],[6,20,55002,2000,286700,286700,477825,[[5010702,5]],21026,1,0,0],[7,20,66460,2600,346450,346450,577370,[[5010702,5]],21026,1,0,0],[8,20,80211,3300,418100,418100,696825,[[5010702,5]],21026,1,0,0],[9,20,96253,4150,501750,501750,836190,[[5010702,5]],21026,1,0,0],[10,20,114587,5150,597300,597300,995465,[[5010702,5]],21026,1,0,0]]},{"id":5010803,"branchId":501,"row":8,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_2016.webp","name":{"vi":"Lính Thiên Nhiên Cố Thủ I","en":"Nature Troop Fortification I"},"levels":[[1,20,22917,200,119500,119500,199095,[[5010702,1]],21028,1,0,0],[2,20,27501,450,143350,143350,238915,[[5010702,2]],21028,1,0,0],[3,20,32084,750,167250,167250,278730,[[5010702,3]],21028,1,0,0],[4,20,38960,1100,203100,203100,338460,[[5010702,4]],21028,1,0,0],[5,20,45835,1500,238950,238950,398185,[[5010702,5]],21028,1,0,0],[6,20,55002,2000,286700,286700,477825,[[5010702,5]],21028,1,0,0],[7,20,66460,2600,346450,346450,577370,[[5010702,5]],21028,1,0,0],[8,20,80211,3300,418100,418100,696825,[[5010702,5]],21028,1,0,0],[9,20,96253,4150,501750,501750,836190,[[5010702,5]],21028,1,0,0],[10,20,114587,5150,597300,597300,995465,[[5010702,5]],21028,1,0,0]]},{"id":5010902,"branchId":501,"row":9,"col":2,"maxLevel":3,"icon":"/images/tech/research/tech_a_1010902.webp","name":{"vi":"Nâng cấp Quân Bị","en":"Arms Race Upgrade"},"description":{"vi":"Mở khóa bậc phần thưởng bổ sung cho Quân Bị","en":"Unlocks extra Guild Arms Race reward tiers"},"levels":[[1,20,50694,450,264250,264250,440400,[[5010801,1],[5010802,1],[5010803,1]],0,0,0,0],[2,20,86179,1200,449250,449250,748675,[[5010801,2],[5010802,2],[5010803,2]],0,0,0,0],[3,20,172359,2700,898450,898450,1497350,[[5010801,3],[5010802,3],[5010803,3]],0,0,0,0]]},{"id":5011001,"branchId":501,"row":10,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_2029.webp","name":{"vi":"Lính Liên Minh Cường Công II","en":"League Troop Onslaught II"},"levels":[[1,20,38196,350,199100,199100,331825,[[5010902,1]],21023,1,0,0],[2,20,45835,750,238950,238950,398185,[[5010902,2]],21023,1,0,0],[3,20,53474,1250,278750,278750,464550,[[5010902,3]],21023,1,0,0],[4,20,64933,1850,338500,338500,564100,[[5010902,3]],21023,1,0,0],[5,20,76391,2550,398200,398200,663645,[[5010902,3]],21023,1,0,0],[6,20,91670,3350,477850,477850,796370,[[5010902,3]],21023,1,0,0],[7,20,110767,4350,577400,577400,962280,[[5010902,3]],21023,1,0,0],[8,20,133685,5550,696850,696850,1161375,[[5010902,3]],21023,1,0,0],[9,20,160422,6950,836200,836200,1393650,[[5010902,3]],21023,1,0,0],[10,20,190978,8600,995500,995500,1659105,[[5010902,3]],21023,1,0,0]]},{"id":5011002,"branchId":501,"row":10,"col":2,"maxLevel":10,"icon":"/images/tech/research/tech_2028.webp","name":{"vi":"Lính Bộ Tộc Cường Công II","en":"Horde Troop Onslaught II"},"levels":[[1,20,38196,350,199100,199100,331825,[[5010902,1]],21025,1,0,0],[2,20,45835,750,238950,238950,398185,[[5010902,2]],21025,1,0,0],[3,20,53474,1250,278750,278750,464550,[[5010902,3]],21025,1,0,0],[4,20,64933,1850,338500,338500,564100,[[5010902,3]],21025,1,0,0],[5,20,76391,2550,398200,398200,663645,[[5010902,3]],21025,1,0,0],[6,20,91670,3350,477850,477850,796370,[[5010902,3]],21025,1,0,0],[7,20,110767,4350,577400,577400,962280,[[5010902,3]],21025,1,0,0],[8,20,133685,5550,696850,696850,1161375,[[5010902,3]],21025,1,0,0],[9,20,160422,6950,836200,836200,1393650,[[5010902,3]],21025,1,0,0],[10,20,190978,8600,995500,995500,1659105,[[5010902,3]],21025,1,0,0]]},{"id":5011003,"branchId":501,"row":10,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_2027.webp","name":{"vi":"Lính Thiên Nhiên Cường Công II","en":"Nature Troop Onslaught II"},"levels":[[1,20,38196,350,199100,199100,331825,[[5010902,1]],21027,1,0,0],[2,20,45835,750,238950,238950,398185,[[5010902,2]],21027,1,0,0],[3,20,53474,1250,278750,278750,464550,[[5010902,3]],21027,1,0,0],[4,20,64933,1850,338500,338500,564100,[[5010902,3]],21027,1,0,0],[5,20,76391,2550,398200,398200,663645,[[5010902,3]],21027,1,0,0],[6,20,91670,3350,477850,477850,796370,[[5010902,3]],21027,1,0,0],[7,20,110767,4350,577400,577400,962280,[[5010902,3]],21027,1,0,0],[8,20,133685,5550,696850,696850,1161375,[[5010902,3]],21027,1,0,0],[9,20,160422,6950,836200,836200,1393650,[[5010902,3]],21027,1,0,0],[10,20,190978,8600,995500,995500,1659105,[[5010902,3]],21027,1,0,0]]},{"id":5011101,"branchId":501,"row":11,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_2018.webp","name":{"vi":"Lính Liên Minh Cố Thủ II","en":"League Troop Fortification II"},"levels":[[1,20,45835,400,238950,238950,398185,[[5011001,1]],21024,1,0,0],[2,20,55002,900,286700,286700,477825,[[5011001,2]],21024,1,0,0],[3,20,64169,1500,334500,334500,557460,[[5011001,3]],21024,1,0,0],[4,20,77919,2200,406150,406150,676915,[[5011001,4]],21024,1,0,0],[5,20,91670,3000,477850,477850,796370,[[5011001,5]],21024,1,0,0],[6,20,110004,3950,573400,573400,955645,[[5011001,6]],21024,1,0,0],[7,20,132921,5100,692850,692850,1154740,[[5011001,7]],21024,1,0,0],[8,20,160422,6500,836200,836200,1393650,[[5011001,8]],21024,1,0,0],[9,20,192506,8200,1003450,1003450,1672380,[[5011001,9]],21024,1,0,0],[10,20,229174,10200,1194600,1194600,1990925,[[5011001,10]],21024,1,0,0]]},{"id":5011102,"branchId":501,"row":11,"col":2,"maxLevel":10,"icon":"/images/tech/research/tech_2017.webp","name":{"vi":"Lính Bộ Tộc Cố Thủ II","en":"Horde Troop Fortification II"},"levels":[[1,20,45835,400,238950,238950,398185,[[5011002,1]],21026,1,0,0],[2,20,55002,900,286700,286700,477825,[[5011002,2]],21026,1,0,0],[3,20,64169,1500,334500,334500,557460,[[5011002,3]],21026,1,0,0],[4,20,77919,2200,406150,406150,676915,[[5011002,4]],21026,1,0,0],[5,20,91670,3000,477850,477850,796370,[[5011002,5]],21026,1,0,0],[6,20,110004,3950,573400,573400,955645,[[5011002,6]],21026,1,0,0],[7,20,132921,5100,692850,692850,1154740,[[5011002,7]],21026,1,0,0],[8,20,160422,6500,836200,836200,1393650,[[5011002,8]],21026,1,0,0],[9,20,192506,8200,1003450,1003450,1672380,[[5011002,9]],21026,1,0,0],[10,20,229174,10200,1194600,1194600,1990925,[[5011002,10]],21026,1,0,0]]},{"id":5011103,"branchId":501,"row":11,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_2016.webp","name":{"vi":"Lính Thiên Nhiên Cố Thủ II","en":"Nature Troop Fortification II"},"levels":[[1,20,45835,400,238950,238950,398185,[[5011003,1]],21028,1,0,0],[2,20,55002,900,286700,286700,477825,[[5011003,2]],21028,1,0,0],[3,20,64169,1500,334500,334500,557460,[[5011003,3]],21028,1,0,0],[4,20,77919,2200,406150,406150,676915,[[5011003,4]],21028,1,0,0],[5,20,91670,3000,477850,477850,796370,[[5011003,5]],21028,1,0,0],[6,20,110004,3950,573400,573400,955645,[[5011003,6]],21028,1,0,0],[7,20,132921,5100,692850,692850,1154740,[[5011003,7]],21028,1,0,0],[8,20,160422,6500,836200,836200,1393650,[[5011003,8]],21028,1,0,0],[9,20,192506,8200,1003450,1003450,1672380,[[5011003,9]],21028,1,0,0],[10,20,229174,10200,1194600,1194600,1990925,[[5011003,10]],21028,1,0,0]]},{"id":5011202,"branchId":501,"row":12,"col":2,"maxLevel":2,"icon":"/images/tech/research/tech_a_1010504.webp","name":{"vi":"Tăng ST cách chơi Mùa Giải","en":"Season Mode DMG Boost"},"levels":[[1,20,124690,1100,649950,649950,1083235,[[5011101,1],[5011102,1],[5011103,1]],1200105,5,1032,2000],[2,20,261850,3400,1364900,1364900,2274795,[[5011101,2],[5011102,2],[5011103,2]],1200105,5,1032,2000]]},{"id":5011301,"branchId":501,"row":13,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Liên Kết Tấn Công I","en":"Fated Bond ATK I"},"levels":[[1,20,61113,550,318550,318550,530915,[[5011202,1]],21009,1,0,0],[2,20,73336,1200,382300,382300,637100,[[5011202,2]],21009,1,0,0],[3,20,85558,1950,446000,446000,743280,[[5011202,2]],21009,1,0,0],[4,20,103892,2850,541550,541550,902555,[[5011202,2]],21009,1,0,0],[5,20,122226,3950,637100,637100,1061830,[[5011202,2]],21009,1,0,0],[6,20,146671,5250,764550,764550,1274195,[[5011202,2]],21009,1,0,0],[7,20,177228,6800,923800,923800,1539650,[[5011202,2]],21009,1,0,0],[8,20,213896,8650,1114950,1114950,1858200,[[5011202,2]],21009,1,0,0],[9,20,256675,10900,1337950,1337950,2229835,[[5011202,2]],21009,1,0,0],[10,20,305565,13550,1592750,1592750,2654565,[[5011202,2]],21009,1,0,0]]},{"id":5011303,"branchId":501,"row":13,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"Liên Kết HP I","en":"Fated Bond HP I"},"levels":[[1,20,61113,550,318550,318550,530915,[[5011202,1]],21010,1,0,0],[2,20,73336,1200,382300,382300,637100,[[5011202,2]],21010,1,0,0],[3,20,85558,1950,446000,446000,743280,[[5011202,2]],21010,1,0,0],[4,20,103892,2850,541550,541550,902555,[[5011202,2]],21010,1,0,0],[5,20,122226,3950,637100,637100,1061830,[[5011202,2]],21010,1,0,0],[6,20,146671,5250,764550,764550,1274195,[[5011202,2]],21010,1,0,0],[7,20,177228,6800,923800,923800,1539650,[[5011202,2]],21010,1,0,0],[8,20,213896,8650,1114950,1114950,1858200,[[5011202,2]],21010,1,0,0],[9,20,256675,10900,1337950,1337950,2229835,[[5011202,2]],21010,1,0,0],[10,20,305565,13550,1592750,1592750,2654565,[[5011202,2]],21010,1,0,0]]},{"id":5011401,"branchId":501,"row":14,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Lính Cường Công I","en":"Troop Onslaught I"},"levels":[[1,20,76391,700,398200,398200,663645,[[5011301,1]],21007,1,0,0],[2,20,91670,1500,477850,477850,796370,[[5011301,2]],21007,1,0,0],[3,20,106948,2450,557500,557500,929100,[[5011301,3]],21007,1,0,0],[4,20,129865,3600,676950,676950,1128195,[[5011301,4]],21007,1,0,0],[5,20,152783,4950,796400,796400,1327285,[[5011301,5]],21007,1,0,0],[6,20,183339,6550,955650,955650,1592740,[[5011301,6]],21007,1,0,0],[7,20,221535,8500,1154750,1154750,1924560,[[5011301,7]],21007,1,0,0],[8,20,267370,10850,1393650,1393650,2322745,[[5011301,8]],21007,1,0,0],[9,20,320844,13650,1672400,1672400,2787295,[[5011301,9]],21007,1,0,0],[10,20,381957,16950,1990950,1990950,3318210,[[5011301,10]],21007,1,0,0]]},{"id":5011403,"branchId":501,"row":14,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"Lính Cố Thủ I","en":"Troop Fortification I"},"levels":[[1,20,76391,700,398200,398200,663645,[[5011303,1]],21008,1,0,0],[2,20,91670,1500,477850,477850,796370,[[5011303,2]],21008,1,0,0],[3,20,106948,2450,557500,557500,929100,[[5011303,3]],21008,1,0,0],[4,20,129865,3600,676950,676950,1128195,[[5011303,4]],21008,1,0,0],[5,20,152783,4950,796400,796400,1327285,[[5011303,5]],21008,1,0,0],[6,20,183339,6550,955650,955650,1592740,[[5011303,6]],21008,1,0,0],[7,20,221535,8500,1154750,1154750,1924560,[[5011303,7]],21008,1,0,0],[8,20,267370,10850,1393650,1393650,2322745,[[5011303,8]],21008,1,0,0],[9,20,320844,13650,1672400,1672400,2787295,[[5011303,9]],21008,1,0,0],[10,20,381957,16950,1990950,1990950,3318210,[[5011303,10]],21008,1,0,0]]},{"id":5011502,"branchId":501,"row":15,"col":2,"maxLevel":2,"icon":"/images/tech/research/tech_jiaochang.webp","name":{"vi":"Tăng cường Đại Cổ Thụ","en":"Great Tree Enhancement"},"levels":[[1,20,249381,2150,1299900,1299900,2166470,[[5011401,8],[5011403,8]],1150,5,1018,2000],[2,20,523700,6700,2729750,2729750,4549585,[[5011401,8],[5011403,8]],1150,5,1018,2000]]},{"id":5011601,"branchId":501,"row":16,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Liên Kết Tấn Công II","en":"Fated Bond ATK II"},"levels":[[1,20,91670,800,477850,477850,796370,[[5011502,1]],21009,1,0,0],[2,20,110004,1750,573400,573400,955645,[[5011502,2]],21009,1,0,0],[3,20,128337,2900,669000,669000,1114920,[[5011502,2]],21009,1,0,0],[4,20,155838,4250,812300,812300,1353830,[[5011502,2]],21009,1,0,0],[5,20,183339,5850,955650,955650,1592740,[[5011502,2]],21009,1,0,0],[6,20,220007,7750,1146800,1146800,1911290,[[5011502,2]],21009,1,0,0],[7,20,265842,10050,1385700,1385700,2309475,[[5011502,2]],21009,1,0,0],[8,20,320844,12850,1672400,1672400,2787295,[[5011502,2]],21009,1,0,0],[9,20,385012,16200,2006900,2006900,3344755,[[5011502,2]],21009,1,0,0],[10,20,458348,20150,2389150,2389150,3981850,[[5011502,2]],21009,1,0,0]]},{"id":5011603,"branchId":501,"row":16,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"Liên Kết HP II","en":"Fated Bond HP II"},"levels":[[1,20,91670,800,477850,477850,796370,[[5011502,1]],21010,1,0,0],[2,20,110004,1750,573400,573400,955645,[[5011502,2]],21010,1,0,0],[3,20,128337,2900,669000,669000,1114920,[[5011502,2]],21010,1,0,0],[4,20,155838,4250,812300,812300,1353830,[[5011502,2]],21010,1,0,0],[5,20,183339,5850,955650,955650,1592740,[[5011502,2]],21010,1,0,0],[6,20,220007,7750,1146800,1146800,1911290,[[5011502,2]],21010,1,0,0],[7,20,265842,10050,1385700,1385700,2309475,[[5011502,2]],21010,1,0,0],[8,20,320844,12850,1672400,1672400,2787295,[[5011502,2]],21010,1,0,0],[9,20,385012,16200,2006900,2006900,3344755,[[5011502,2]],21010,1,0,0],[10,20,458348,20150,2389150,2389150,3981850,[[5011502,2]],21010,1,0,0]]},{"id":5011701,"branchId":501,"row":17,"col":1,"maxLevel":10,"icon":"/images/tech/research/tech_201.webp","name":{"vi":"Lính Cường Công II","en":"Troop Onslaught II"},"levels":[[1,20,106948,950,557500,557500,929100,[[5011601,1]],21007,1,0,0],[2,20,128337,2100,669000,669000,1114920,[[5011601,2]],21007,1,0,0],[3,20,149727,3400,780450,780450,1300740,[[5011601,3]],21007,1,0,0],[4,20,181811,5000,947700,947700,1579470,[[5011601,4]],21007,1,0,0],[5,20,213896,6850,1114950,1114950,1858200,[[5011601,5]],21007,1,0,0],[6,20,256675,9100,1337950,1337950,2229835,[[5011601,6]],21007,1,0,0],[7,20,310149,11800,1616650,1616650,2694385,[[5011601,7]],21007,1,0,0],[8,20,374318,15050,1951150,1951150,3251845,[[5011601,8]],21007,1,0,0],[9,20,449181,18950,2341350,2341350,3902215,[[5011601,9]],21007,1,0,0],[10,20,534739,23600,2787300,2787300,4645490,[[5011601,10]],21007,1,0,0]]},{"id":5011703,"branchId":501,"row":17,"col":3,"maxLevel":10,"icon":"/images/tech/research/tech_202.webp","name":{"vi":"Lính Cố Thủ II","en":"Troop Fortification II"},"levels":[[1,20,106948,950,557500,557500,929100,[[5011603,1]],21008,1,0,0],[2,20,128337,2100,669000,669000,1114920,[[5011603,2]],21008,1,0,0],[3,20,149727,3400,780450,780450,1300740,[[5011603,3]],21008,1,0,0],[4,20,181811,5000,947700,947700,1579470,[[5011603,4]],21008,1,0,0],[5,20,213896,6850,1114950,1114950,1858200,[[5011603,5]],21008,1,0,0],[6,20,256675,9100,1337950,1337950,2229835,[[5011603,6]],21008,1,0,0],[7,20,310149,11800,1616650,1616650,2694385,[[5011603,7]],21008,1,0,0],[8,20,374318,15050,1951150,1951150,3251845,[[5011603,8]],21008,1,0,0],[9,20,449181,18950,2341350,2341350,3902215,[[5011603,9]],21008,1,0,0],[10,20,534739,23600,2787300,2787300,4645490,[[5011603,10]],21008,1,0,0]]},{"id":5011802,"branchId":501,"row":18,"col":2,"maxLevel":3,"icon":"/images/tech/research/tech_a_1011502.webp","name":{"vi":"Đấu Tay Đôi","en":"Duel Upgrade"},"description":{"vi":"Mở khóa bậc phần thưởng bổ sung cho Quyết Đấu Vương Quốc và Liên Đấu Tứ Cường","en":"Unlocks extra Kingdom Duel & Four-Nation League reward tiers"},"levels":[[1,20,374071,3250,1949850,1949850,3249705,[[5011701,8],[5011703,8]],0,0,0,0],[2,20,785549,10050,4094650,4094650,6824375,[[5011701,8],[5011703,8]],0,0,0,0],[3,20,785549,15000,4094650,4094650,6824375,[[5011701,8],[5011703,8]],0,0,0,0]]}];

export const TECHNOLOGY_NODES: readonly TechnologyNodeMeta[] =
  hydrateTechnologyNodes(RAW_TECHNOLOGY_NODES);

const NODE_MAP = new Map<number, TechnologyNodeMeta>(
  TECHNOLOGY_NODES.map((n) => [n.id, n])
);

const BRANCH_MAP = new Map<number, TechnologyBranchMeta>(
  TECHNOLOGY_BRANCHES.map((b) => [b.id, b])
);

export function getTechnologyNodeById(nodeId: number): TechnologyNodeMeta {
  return NODE_MAP.get(nodeId) ?? TECHNOLOGY_NODES[0]!;
}

export function getTechnologyBranchById(branchId: number): TechnologyBranchMeta {
  return BRANCH_MAP.get(branchId) ?? TECHNOLOGY_BRANCHES[0]!;
}

export function getTechnologyNodesByBranch(
  branchId: number
): readonly TechnologyNodeMeta[] {
  return TECHNOLOGY_NODES.filter((n) => n.branchId === branchId);
}

export function computeTechQueueUpgradePlan(
  queue: TechnologyQueueState,
  buffs: TechnologyGlobalBuffs
): TechnologyQueueUpgradePlan {
  const node = getTechnologyNodeById(queue.nodeId);
  const branch = getTechnologyBranchById(node.branchId);

  const safeFrom = Math.max(0, Math.min(node.maxLevel - 1, Math.floor(queue.fromLevel)));
  const safeTo = Math.max(
    safeFrom + 1,
    Math.min(node.maxLevel, Math.floor(queue.toLevel))
  );

  const activeSteps = node.levels.filter(
    (s) => s.lv > safeFrom && s.lv <= safeTo
  );

  const fromStep =
    safeFrom === 0 ? undefined : node.levels.find((s) => s.lv === safeFrom);
  const toStep = node.levels.find((s) => s.lv === safeTo);

  const currentFightforce = fromStep?.fightforce ?? 0;
  const targetFightforce = toStep?.fightforce ?? currentFightforce;
  const deltaFightforce = Math.max(0, targetFightforce - currentFightforce);

  // Attributes in technology_advanced_detail are per-level increments
  const distinctAttrIds: number[] = [];
  for (const step of node.levels) {
    if (step.attr1Id > 0 && !distinctAttrIds.includes(step.attr1Id)) {
      distinctAttrIds.push(step.attr1Id);
    }
    if (step.attr2Id > 0 && !distinctAttrIds.includes(step.attr2Id)) {
      distinctAttrIds.push(step.attr2Id);
    }
  }

  const attributeGains: TechnologyAttributeGain[] = distinctAttrIds.map(
    (attrId) => {
      const meta = TECHNOLOGY_ATTRIBUTE_META[attrId] ?? {
        label: { vi: `Thuộc tính #${attrId}`, en: `Attribute #${attrId}` },
        isPercent: false,
      };
      let currentValue = 0;
      let targetValue = 0;
      for (const step of node.levels) {
        const gain =
          (step.attr1Id === attrId ? step.attr1Delta : 0) +
          (step.attr2Id === attrId ? step.attr2Delta : 0);
        if (step.lv <= safeFrom) {
          currentValue += gain;
        }
        if (step.lv <= safeTo) {
          targetValue += gain;
        }
      }
      currentValue = Number(currentValue.toFixed(4));
      targetValue = Number(targetValue.toFixed(4));
      const deltaValue = Number(Math.max(0, targetValue - currentValue).toFixed(4));
      return {
        attrId,
        label: meta.label,
        isPercent: meta.isPercent,
        currentValue,
        targetValue,
        deltaValue,
      };
    }
  );

  // Prerequisites & Required Research Cottage Level across activeSteps
  let requiredCottageLevel = 1;
  const prereqLevelMap = new Map<number, number>();
  for (const step of activeSteps) {
    if (step.cottageLv > requiredCottageLevel) {
      requiredCottageLevel = step.cottageLv;
    }
    for (const pre of step.prerequisites) {
      const prevReq = prereqLevelMap.get(pre.nodeId) ?? 0;
      if (pre.requiredLevel > prevReq) {
        prereqLevelMap.set(pre.nodeId, pre.requiredLevel);
      }
    }
  }

  const prerequisites: TechnologyPrerequisiteStatus[] = Array.from(
    prereqLevelMap.entries()
  ).map(([preNodeId, reqLv]) => {
    const preNode = getTechnologyNodeById(preNodeId);
    return {
      nodeId: preNodeId,
      nodeName: preNode.name,
      nodeIcon: preNode.icon,
      branchId: preNode.branchId,
      requiredLevel: reqLv,
    };
  });

  // Resource costs & discounts
  const costReductionRatio =
    Math.max(0, Math.min(80, buffs.costReductionPct)) / 100;
  const costMultiplier = Math.max(0, 1 - costReductionRatio);

  const baseCosts: Record<TechnologyResourceKey, number> = {
    timber: 0,
    stone: 0,
    ruby: 0,
  };
  const discountedCosts: Record<TechnologyResourceKey, number> = {
    timber: 0,
    stone: 0,
    ruby: 0,
  };

  let baseTimeSeconds = 0;
  let effectiveTimeSeconds = 0;
  let helpedTimeSeconds = 0;
  const speedDivisor = 1 + Math.max(0, buffs.researchSpeedPct) / 100;
  const effectiveHelpCount = buffs.helpCount ?? DEFAULT_ALLIANCE_HELP_COUNT;

  for (const step of activeSteps) {
    baseCosts.timber += step.timber;
    baseCosts.stone += step.stone;
    baseCosts.ruby += step.ruby;

    discountedCosts.timber += Math.ceil(step.timber * costMultiplier);
    discountedCosts.stone += Math.ceil(step.stone * costMultiplier);
    discountedCosts.ruby += Math.ceil(step.ruby * costMultiplier);

    baseTimeSeconds += step.timeSec;
    const stepEffective = Math.floor(step.timeSec / speedDivisor);
    effectiveTimeSeconds += stepEffective;
    helpedTimeSeconds += applyAllianceHelpsToStep(
      stepEffective,
      effectiveHelpCount
    );
  }

  const savedTimeSeconds = Math.max(0, baseTimeSeconds - helpedTimeSeconds);
  const instantDiamonds = Math.ceil(effectiveTimeSeconds / 3);

  const resourceKeys: readonly TechnologyResourceKey[] = [
    "timber",
    "ruby",
    "stone",
  ];
  const resourceStatuses: TechnologyResourceStatus[] = resourceKeys
    .filter((k) => discountedCosts[k] > 0 || baseCosts[k] > 0)
    .map((key) => ({
      key,
      label: CONSTRUCTION_RESOURCE_META[key].label,
      icon: CONSTRUCTION_RESOURCE_META[key].icon,
      baseRequired: baseCosts[key],
      required: discountedCosts[key],
    }));

  return {
    queueId: queue.queueId,
    node,
    branch,
    fromLevel: safeFrom,
    toLevel: safeTo,
    currentFightforce,
    targetFightforce,
    deltaFightforce,
    attributeGains,
    requiredCottageLevel,
    prerequisites,
    baseCosts,
    discountedCosts,
    resourceStatuses,
    baseTimeSeconds,
    effectiveTimeSeconds,
    helpedTimeSeconds,
    savedTimeSeconds,
    instantDiamonds,
  };
}

export function aggregateTechQueues(
  plans: readonly TechnologyQueueUpgradePlan[]
): TechnologyGlobalSummary {
  const totalBaseCosts: Record<TechnologyResourceKey, number> = {
    timber: 0,
    stone: 0,
    ruby: 0,
  };
  const totalDiscountedCosts: Record<TechnologyResourceKey, number> = {
    timber: 0,
    stone: 0,
    ruby: 0,
  };

  let totalDeltaFightforce = 0;
  let totalInstantDiamonds = 0;
  let parallelTimeSeconds = 0;
  let totalSpeedupTimeSeconds = 0;
  let maxRequiredCottageLevel = 1;

  for (const plan of plans) {
    totalBaseCosts.timber += plan.baseCosts.timber;
    totalBaseCosts.stone += plan.baseCosts.stone;
    totalBaseCosts.ruby += plan.baseCosts.ruby;

    totalDiscountedCosts.timber += plan.discountedCosts.timber;
    totalDiscountedCosts.stone += plan.discountedCosts.stone;
    totalDiscountedCosts.ruby += plan.discountedCosts.ruby;

    totalDeltaFightforce += plan.deltaFightforce;
    totalInstantDiamonds += plan.instantDiamonds;
    if (plan.helpedTimeSeconds > parallelTimeSeconds) {
      parallelTimeSeconds = plan.helpedTimeSeconds;
    }
    totalSpeedupTimeSeconds += plan.helpedTimeSeconds;
    if (plan.requiredCottageLevel > maxRequiredCottageLevel) {
      maxRequiredCottageLevel = plan.requiredCottageLevel;
    }
  }

  return {
    totalQueues: plans.length,
    totalBaseCosts,
    totalDiscountedCosts,
    totalDeltaFightforce,
    totalInstantDiamonds,
    parallelTimeSeconds,
    totalSpeedupTimeSeconds,
    maxRequiredCottageLevel,
  };
}
