import React from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CalloutBox } from "@/components/guides/blocks/callout-box";
import { GameInlineChip } from "@/components/guides/media/game-inline-chip";
import { resolveEntityFromCodeToken } from "@/content/guides/asset-registry";
import type { CalloutVariant, GuideLocale } from "@/content/guides/types";
import {
  createHeadingIdTracker,
  sanitizeMarkdownImageUrl,
  sanitizeMarkdownLinkUrl,
} from "@/lib/guide-markdown";
import { cn } from "@/lib/utils";

interface GuideMarkdownRendererProps {
  markdown: string;
  locale?: GuideLocale;
  className?: string;
}

const ALERT_MARKER_RE = /^\[!(TIP|NOTE|IMPORTANT|WARNING|CAUTION)\]\s*/i;

const ALERT_VARIANT_MAP: Record<string, CalloutVariant> = {
  TIP: "tip",
  NOTE: "note",
  IMPORTANT: "important",
  WARNING: "warning",
  CAUTION: "danger",
};

const DEFAULT_ALERT_TITLES: Record<string, Record<GuideLocale, string>> = {
  TIP: { vi: "Mẹo tối ưu", en: "Pro Tip" },
  NOTE: { vi: "Ghi chú", en: "Note" },
  IMPORTANT: { vi: "Quan trọng", en: "Important" },
  WARNING: { vi: "Cảnh báo", en: "Warning" },
  CAUTION: { vi: "Lưu ý rủi ro", en: "Caution" },
};

function extractPlainText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") {
    return "";
  }
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractPlainText).join("");
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractPlainText(node.props.children);
  }
  return "";
}

function stripLeadingAlertMarkerFromNode(
  node: React.ReactNode,
  markerLen: number
): { node: React.ReactNode; remaining: number } {
  if (markerLen <= 0) return { node, remaining: 0 };
  if (typeof node === "string") {
    if (node.length <= markerLen) {
      return { node: "", remaining: markerLen - node.length };
    }
    return { node: node.slice(markerLen).replace(/^\s+/, ""), remaining: 0 };
  }
  if (Array.isArray(node)) {
    let rem = markerLen;
    const mapped = node.map((child) => {
      if (rem <= 0) return child;
      const res = stripLeadingAlertMarkerFromNode(child, rem);
      rem = res.remaining;
      return res.node;
    });
    return { node: mapped, remaining: rem };
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    const res = stripLeadingAlertMarkerFromNode(node.props.children, markerLen);
    return {
      node: React.cloneElement(node, undefined, res.node),
      remaining: res.remaining,
    };
  }
  return { node, remaining: markerLen };
}

function splitFirstTextNewline(
  nodes: React.ReactNode[]
): { titleNodes: React.ReactNode[]; restNodes: React.ReactNode[] } | null {
  for (let i = 0; i < nodes.length; i++) {
    const child = nodes[i];
    if (typeof child === "string") {
      const nlIdx = child.indexOf("\n");
      if (nlIdx !== -1) {
        const before = child.slice(0, nlIdx).trim();
        const after = child.slice(nlIdx + 1).replace(/^\s+/, "");
        const titleNodes = [...nodes.slice(0, i), ...(before ? [before] : [])];
        const restNodes = [...(after ? [after] : []), ...nodes.slice(i + 1)];
        return { titleNodes, restNodes };
      }
    }
  }
  return null;
}

function parseAlertBlockquote(
  children: React.ReactNode,
  locale: GuideLocale
): {
  variant: CalloutVariant;
  titleNode: React.ReactNode;
  bodyNodes: React.ReactNode[];
} | null {
  const rawBlocks = React.Children.toArray(children).filter(
    (node) => !(typeof node === "string" && node.trim() === "")
  );
  if (rawBlocks.length === 0) return null;

  const firstBlock = rawBlocks[0];
  const rawFirstText = extractPlainText(firstBlock);
  const firstText = rawFirstText.trimStart();
  const markerMatch = ALERT_MARKER_RE.exec(firstText);
  if (!markerMatch) return null;

  const key = markerMatch[1].toUpperCase();
  const variant = ALERT_VARIANT_MAP[key];
  if (!variant) return null;

  const leadingWhitespaceLen = rawFirstText.length - firstText.length;
  const strippedFirstBlock = stripLeadingAlertMarkerFromNode(
    firstBlock,
    leadingWhitespaceLen + markerMatch[0].length
  ).node;

  const defaultTitle = DEFAULT_ALERT_TITLES[key]?.[locale] ?? key;

  if (
    React.isValidElement<{ children?: React.ReactNode }>(strippedFirstBlock)
  ) {
    const pChildren = React.Children.toArray(
      strippedFirstBlock.props.children
    ).filter((n) => !(typeof n === "string" && n === ""));

    const nlSplit = splitFirstTextNewline(pChildren);
    if (nlSplit && extractPlainText(nlSplit.titleNodes).trim()) {
      const hasRest = extractPlainText(nlSplit.restNodes).trim().length > 0;
      const bodyNodes = [
        ...(hasRest
          ? [React.cloneElement(strippedFirstBlock, undefined, nlSplit.restNodes)]
          : []),
        ...rawBlocks.slice(1),
      ];
      return {
        variant,
        titleNode: nlSplit.titleNodes,
        bodyNodes,
      };
    }

    if (rawBlocks.length > 1 && pChildren.length <= 2) {
      const pText = extractPlainText(pChildren).trim();
      if (pText && (pText.endsWith(":") || pText.endsWith("："))) {
        return {
          variant,
          titleNode: pChildren,
          bodyNodes: rawBlocks.slice(1),
        };
      }
    }

    const firstInline = pChildren[0];
    if (
      pChildren.length > 1 &&
      React.isValidElement<{ children?: React.ReactNode }>(firstInline)
    ) {
      const leadText = extractPlainText(firstInline).trim();
      if (leadText.endsWith(":") || leadText.endsWith("：")) {
        const restInParagraph = pChildren.slice(1).map((n, idx) =>
          idx === 0 && typeof n === "string" ? n.replace(/^\s+/, "") : n
        );
        return {
          variant,
          titleNode: firstInline,
          bodyNodes: [
            React.cloneElement(strippedFirstBlock, undefined, restInParagraph),
            ...rawBlocks.slice(1),
          ],
        };
      }
    }

    return {
      variant,
      titleNode: defaultTitle,
      bodyNodes: [strippedFirstBlock, ...rawBlocks.slice(1)],
    };
  }

  return {
    variant,
    titleNode: defaultTitle,
    bodyNodes: [strippedFirstBlock, ...rawBlocks.slice(1)],
  };
}

export function GuideMarkdownRenderer({
  markdown,
  locale = "vi",
  className,
}: GuideMarkdownRendererProps) {
  const nextHeadingId = createHeadingIdTracker();
  const seenEntityIds = new Set<string>();

  const components: Components = {
    h1: ({ children }) => {
      const id = nextHeadingId(extractPlainText(children));
      return (
        <h2
          id={id}
          className="scroll-mt-24 font-heading font-black text-xl sm:text-2xl text-foreground mt-7 mb-3 leading-snug"
        >
          {children}
        </h2>
      );
    },
    h2: ({ children }) => {
      const id = nextHeadingId(extractPlainText(children));
      return (
        <h2
          id={id}
          className="scroll-mt-24 font-heading font-black text-xl sm:text-2xl text-foreground mt-8 mb-3 pb-2 border-b border-border/60 leading-snug"
        >
          {children}
        </h2>
      );
    },
    h3: ({ children }) => {
      const id = nextHeadingId(extractPlainText(children));
      return (
        <h3
          id={id}
          className="scroll-mt-24 font-heading font-bold text-base sm:text-lg text-foreground mt-6 mb-2 leading-snug"
        >
          {children}
        </h3>
      );
    },
    h4: ({ children }) => (
      <h4 className="font-heading font-bold text-base text-foreground mt-5 mb-2">
        {children}
      </h4>
    ),
    p: ({ children }) => (
      <p className="text-base font-sans leading-relaxed text-foreground my-3">
        {children}
      </p>
    ),
    ul: ({ children }) => (
      <ul className="my-3 space-y-2 pl-5 list-disc text-base font-sans text-foreground leading-relaxed marker:text-amber-500">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="my-3 space-y-2 pl-5 list-decimal text-base font-sans text-foreground leading-relaxed marker:font-mono marker:font-bold marker:text-amber-500">
        {children}
      </ol>
    ),
    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
    strong: ({ children }) => (
      <strong className="font-semibold text-foreground">{children}</strong>
    ),
    hr: () => <hr className="my-6 border-border/60" />,
    blockquote: ({ children }) => {
      const alert = parseAlertBlockquote(children, locale);
      if (alert) {
        return (
          <div className="my-4">
            <CalloutBox
              variant={alert.variant}
              title=""
              titleNode={alert.titleNode}
              content=""
              locale={locale}
            >
              <div className="space-y-2 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                {alert.bodyNodes}
              </div>
            </CalloutBox>
          </div>
        );
      }

      return (
        <blockquote className="my-4 rounded-r-xl border-l-4 border-amber-500/60 bg-muted/40 px-4 py-3 text-base font-sans leading-relaxed text-foreground/90">
          {children}
        </blockquote>
      );
    },
    table: ({ children }) => (
      <div className="my-5 space-y-1.5">
        <div
          data-testid="markdown-table-scroll-hint"
          className="flex items-center justify-end gap-1.5 text-xs font-sans text-muted-foreground sm:hidden"
        >
          <span aria-hidden="true">←</span>
          <span>
            {locale === "vi"
              ? "Vuốt ngang để xem đầy đủ bảng"
              : "Swipe horizontally to view full table"}
          </span>
          <span aria-hidden="true">→</span>
        </div>
        <div className="w-full overflow-x-auto overscroll-x-contain rounded-2xl border border-border/60 bg-muted/25 sm:border-border/70 sm:bg-card/60">
          <table className="w-full border-collapse text-left font-sans text-sm">
            {children}
          </table>
        </div>
      </div>
    ),
    thead: ({ children }) => (
      <thead className="bg-muted/50 border-b border-border/70 font-sans">
        {children}
      </thead>
    ),
    th: ({ children }) => (
      <th className="min-w-[96px] px-3 py-2.5 sm:px-3.5 font-sans font-bold text-sm text-foreground sm:whitespace-nowrap align-bottom">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="px-3.5 py-2.5 font-sans text-sm text-foreground/90 border-t border-border/40 align-top">
        {children}
      </td>
    ),
    pre: ({ children }) => (
      <pre className="my-4 overflow-x-auto rounded-xl bg-muted/50 p-4 text-sm font-mono text-foreground">
        {children}
      </pre>
    ),
    code: ({ className: codeClassName, children }) => {
      const text = extractPlainText(children);
      const isBlock =
        Boolean(codeClassName?.startsWith("language-")) || text.includes("\n");
      if (isBlock) {
        return <code className={cn("font-mono text-sm", codeClassName)}>{children}</code>;
      }

      const cleanToken = text.trim();
      const matchedEntity = resolveEntityFromCodeToken(cleanToken);
      if (matchedEntity) {
        const isFirst = !seenEntityIds.has(matchedEntity.id);
        if (isFirst) seenEntityIds.add(matchedEntity.id);
        return (
          <GameInlineChip
            entity={matchedEntity}
            locale={locale}
            codeClassName="border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-300"
            showIcon={isFirst}
          >
            {cleanToken}
          </GameInlineChip>
        );
      }

      return (
        <code className="mx-0.5 inline-flex items-center rounded-md border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 text-[0.88em] font-semibold font-sans text-amber-600 dark:text-amber-300">
          {children}
        </code>
      );
    },
    a: ({ href, children }) => {
      const safeHref = sanitizeMarkdownLinkUrl(href);
      if (!safeHref) {
        return <span className="text-foreground">{children}</span>;
      }
      const isExternal = /^https?:\/\//i.test(safeHref);
      return (
        <a
          href={safeHref}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noopener noreferrer" : undefined}
          className="font-semibold text-amber-600 dark:text-amber-400 underline underline-offset-4 hover:text-amber-500 break-words"
        >
          {children}
        </a>
      );
    },
    img: ({ src, alt }) => {
      const safeSrc = sanitizeMarkdownImageUrl(
        typeof src === "string" ? src : ""
      );
      if (!safeSrc) return null;
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeSrc}
          alt={alt ?? ""}
          loading="lazy"
          className="my-4 max-w-full h-auto rounded-2xl bg-muted/30"
        />
      );
    },
  };

  return (
    <div className={cn("min-w-0 font-sans text-base text-foreground", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={(url) => url}
        components={components}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
