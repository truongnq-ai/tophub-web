"use client";

import React, { useEffect, useRef, useState } from "react";
import type { GameAssetEntry, GuideLocale } from "@/content/guides/types";
import { cn } from "@/lib/utils";
import { GameAssetFrame } from "./game-asset-frame";
import { GameEntityPopover } from "./game-entity-popover";

export interface GameInlineChipProps {
  readonly entity: GameAssetEntry;
  readonly locale: GuideLocale;
  readonly codeClassName?: string;
  readonly showIcon?: boolean;
  readonly children: React.ReactNode;
}

export function GameInlineChip({
  entity,
  locale,
  codeClassName,
  showIcon = true,
  children,
}: GameInlineChipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [popoverAlign, setPopoverAlign] = useState<"center" | "left" | "right">("center");
  const [popoverSide, setPopoverSide] = useState<"top" | "bottom">("top");
  const chipRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen || !chipRef.current) return;
    const rect = chipRef.current.getBoundingClientRect();
    const halfPopover = 144;
    const vw = window.innerWidth;
    if (rect.left + rect.width / 2 - halfPopover < 8) {
      setPopoverAlign("left");
    } else if (rect.left + rect.width / 2 + halfPopover > vw - 8) {
      setPopoverAlign("right");
    } else {
      setPopoverAlign("center");
    }
    setPopoverSide(rect.top < 220 ? "bottom" : "top");
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    const handlePointerDown = (e: PointerEvent) => {
      if (chipRef.current && !chipRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen]);

  return (
    <code
      ref={chipRef}
      data-entity-id={entity.id}
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
      onFocus={() => setIsOpen(true)}
      onBlur={() => setIsOpen(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setIsOpen(false);
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        setIsOpen((prev) => !prev);
      }}
      className={cn(
        "relative mx-0.5 inline-flex items-center gap-1 rounded-md border border-border/75 dark:border-white/15 bg-muted/85 dark:bg-slate-900/90 px-1.5 py-0.5 font-sans text-xs sm:text-sm leading-snug font-semibold align-middle -translate-y-[1px] transition-colors cursor-pointer",
        codeClassName
      )}
    >
      {showIcon && entity.iconPath ? (
        <GameAssetFrame
          asset={entity}
          src={entity.iconPath}
          category={entity.category}
          rarity={entity.rarity}
          size="xs"
          showFactionBadge={false}
          alt=""
        />
      ) : null}
      {children}
      {isOpen ? (
        <GameEntityPopover
          entity={entity}
          locale={locale}
          horizontalAlign={popoverAlign}
          side={popoverSide}
        />
      ) : null}
    </code>
  );
}
