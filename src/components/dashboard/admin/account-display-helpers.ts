import type { AdminAccountItem } from "@/types/api";
import { formatRelativeTimeVi, formatRemainingDaysVi } from "@/lib/relative-time";

export function formatCompactVnd(amount?: number): string {
  const val = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  if (val <= 0) return "0 ₫";
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(val))} ₫`;
}

export function getTierBadgeMeta(tier?: string): { label: string; className: string } {
  switch (tier) {
    case "MEGA_WHALE":
      return {
        label: "Mega Whale",
        className: "bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/35",
      };
    case "WHALE":
      return {
        label: "Whale",
        className: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35",
      };
    case "DOLPHIN":
      return {
        label: "Dolphin",
        className: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35",
      };
    case "PAYER":
      return {
        label: "Payer",
        className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35",
      };
    default:
      return {
        label: "F2P",
        className: "bg-muted text-muted-foreground border-border",
      };
  }
}

export function getDaysRemaining(endsAt: string | null): number | null {
  if (!endsAt) return null;
  const diff = new Date(endsAt).getTime() - Date.now();
  if (Number.isNaN(diff)) return null;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export interface TokenStatusMeta {
  label: string;
  tooltip: string;
  tone: "emerald" | "blue" | "amber";
  className: string;
}

export function getTokenStatusMeta(tokenStatus?: string): TokenStatusMeta {
  if (tokenStatus === "VALID") {
    return {
      label: "Ổn định",
      tooltip: "Đang kết nối ổn định — Bot hoạt động bình thường",
      tone: "emerald",
      className:
        "text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
    };
  }
  if (tokenStatus === "READY") {
    return {
      label: "Sẵn sàng",
      tooltip: "Sẵn sàng — Phiên kết nối dự phòng đang chờ bot",
      tone: "blue",
      className: "text-blue-700 dark:text-blue-400 bg-blue-500/10 border-blue-500/25",
    };
  }
  return {
    label: tokenStatus || "Hết hạn",
    tooltip: "Phiên hết hạn — Cần người chơi đăng nhập lại game",
    tone: "amber",
    className: "text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/25",
  };
}

export interface KeepAliveStatusMeta {
  label: string;
  badgeClassName: string;
  tooltip?: string;
  relativeLastActive: string | null;
  remainingDays: string | null;
}

export function getKeepAliveStatusMeta(acc: AdminAccountItem): KeepAliveStatusMeta {
  const isPro = acc.active_plan === "PRO";
  const relativeLastActive = acc.last_web_active_at
    ? formatRelativeTimeVi(acc.last_web_active_at)
    : null;

  if (isPro) {
    return {
      label: "PRO 24/7",
      badgeClassName:
        "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
      relativeLastActive,
      remainingDays: null,
    };
  }

  if (acc.keepalive_exempt) {
    return {
      label: "Hội viên 24/7",
      badgeClassName: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
      tooltip:
        acc.keepalive_exempt_reason === "ACTIVE_PAYER_30D"
          ? "Miễn giữ nhịp 7 ngày: Active Payer nạp trong 30 ngày"
          : "Miễn giữ nhịp 7 ngày: Hạng Dolphin+",
      relativeLastActive,
      remainingDays: null,
    };
  }

  if (acc.activity_status === "DORMANT") {
    return {
      label: "Ngủ đông",
      badgeClassName:
        "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
      relativeLastActive,
      remainingDays: null,
    };
  }

  return {
    label: "Hoạt động",
    badgeClassName:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    relativeLastActive,
    remainingDays: formatRemainingDaysVi(acc.keepalive_expires_at),
  };
}
