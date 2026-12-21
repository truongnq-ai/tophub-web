export interface MarkdownTocItem {
  id: string;
  level: 2 | 3;
  title: string;
}

export function slugifyHeading(raw: string): string {
  const ascii = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  return ascii || "section";
}

export function createHeadingIdTracker(): (title: string) => string {
  const counts = new Map<string, number>();
  return (title: string) => {
    const base = slugifyHeading(title);
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen + 1}`;
  };
}

export function extractMarkdownToc(markdown: string): MarkdownTocItem[] {
  if (!markdown) return [];
  const nextId = createHeadingIdTracker();
  const items: MarkdownTocItem[] = [];
  let inFence = false;

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (/^(?:```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^(#{1,3})\s+(.+?)\s*#*$/.exec(line);
    if (!match) continue;
    const level: 2 | 3 = match[1].length <= 2 ? 2 : 3;
    const title = match[2].replace(/[`*_~]/g, "").trim();
    if (!title) continue;
    items.push({ id: nextId(title), level, title });
  }
  return items;
}

export function estimateMarkdownReadingMinutes(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

export function sanitizeMarkdownLinkUrl(rawUrl?: string | null): string {
  const url = (rawUrl ?? "").trim();
  if (!url) return "";
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (url.startsWith("#")) return url;
  try {
    const parsed = new URL(url);
    if (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "mailto:"
    ) {
      return url;
    }
  } catch {
    return "";
  }
  return "";
}

export function sanitizeMarkdownImageUrl(rawUrl?: string | null): string {
  const url = (rawUrl ?? "").trim();
  if (!url) return "";
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:") return url;
  } catch {
    return "";
  }
  return "";
}

export type ImportedMarkdownResult =
  | {
      ok: true;
      titleVi: string | null;
      titleEn: string | null;
      summaryVi: string | null;
      summaryEn: string | null;
      body: string;
    }
  | { ok: false; error: string };

export function parseImportedMarkdownFile(
  filename: string,
  rawText: string,
  byteSize: number
): ImportedMarkdownResult {
  if (byteSize > 512_000) {
    return {
      ok: false,
      error: `File "${filename}" vượt quá giới hạn 500 KB.`,
    };
  }

  let body = rawText.replace(/^\uFEFF/, "").trim();
  let titleVi: string | null = null;
  let titleEn: string | null = null;
  let summaryVi: string | null = null;
  let summaryEn: string | null = null;

  const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(body);
  if (fmMatch) {
    const fmLines = fmMatch[1].split(/\r?\n/);
    body = fmMatch[2].trim();
    for (const line of fmLines) {
      const kv = /^([a-zA-Z0-9_]+)\s*:\s*(.+)$/.exec(line.trim());
      if (!kv) continue;
      const key = kv[1];
      const val = kv[2].trim().replace(/^["']|["']$/g, "");
      if (!val) continue;
      if (key === "title_vi" || key === "title") titleVi = val.slice(0, 255);
      if (key === "title_en") titleEn = val.slice(0, 255);
      if (key === "summary_vi" || key === "summary")
        summaryVi = val.slice(0, 600);
      if (key === "summary_en") summaryEn = val.slice(0, 600);
    }
  }

  if (!titleVi) {
    const h1 = /^#\s+(.+)$/m.exec(body);
    if (h1?.[1]) titleVi = h1[1].trim().slice(0, 255);
  }

  return { ok: true, titleVi, titleEn, summaryVi, summaryEn, body };
}
