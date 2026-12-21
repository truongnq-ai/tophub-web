import type React from "react";
import {
  BookOpen,
  CalendarClock,
  Castle,
  Flame,
  Map as MapIcon,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Sprout,
  Swords,
  Table2,
} from "lucide-react";

const GUIDE_ICON_MAP: Record<string, React.ElementType> = {
  Sprout,
  ShieldAlert,
  CalendarClock,
  Map: MapIcon,
  Swords,
  Sparkles,
  ShoppingBag,
  Castle,
  Flame,
  Table2,
  BookOpen,
};

export function resolveGuideIcon(iconName?: string | null): React.ElementType {
  if (!iconName) return BookOpen;
  return GUIDE_ICON_MAP[iconName] ?? BookOpen;
}
