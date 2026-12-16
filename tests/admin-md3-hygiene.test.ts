import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";

const FORBIDDEN_MICRO_TEXT = /text-\[(?:8|9|10|11)px\]/;
const FORBIDDEN_SLATE_DARK = /\b(?:bg|text|border)-slate-(?:300|400|700|800|900|950)\b/;

describe("Phase 1 Admin Dashboard MD3 & Theme Hygiene", () => {
  const md3Files = [
    "src/components/dashboard/admin/admin-tooltip.tsx",
    "src/components/dashboard/admin/server-tag.tsx",
    "src/components/dashboard/admin/account-avatar.tsx",
    "src/components/dashboard/admin/pagination.tsx",
    "src/components/dashboard/admin/admin-sidebar.tsx",
    "src/components/dashboard/admin/account-display-helpers.ts",
    "src/components/dashboard/admin/accounts-toolbar.tsx",
    "src/components/dashboard/admin/accounts-table.tsx",
    "src/components/dashboard/admin/accounts-mobile-list.tsx",
    "src/components/dashboard/admin/tab-accounts.tsx",
    "src/components/dashboard/admin/tab-system-params.tsx",
    "src/components/dashboard/admin/tab-proxies.tsx",
    "src/components/dashboard/admin/tab-whale-analytics.tsx",
    "src/components/dashboard/admin/tab-announcements.tsx",
    "src/components/dashboard/admin-manager.tsx",
  ];

  it.each(md3Files)("%s contains zero sub-12px classes", (relPath) => {
    const src = readFileSync(resolve(process.cwd(), relPath), "utf8");
    expect(src).not.toMatch(FORBIDDEN_MICRO_TEXT);
  });

  const themeFiles = [
    "src/components/dashboard/admin/admin-sidebar.tsx",
    "src/components/dashboard/admin/account-display-helpers.ts",
    "src/components/dashboard/admin/accounts-toolbar.tsx",
    "src/components/dashboard/admin/accounts-table.tsx",
    "src/components/dashboard/admin/accounts-mobile-list.tsx",
    "src/components/dashboard/admin/tab-accounts.tsx",
    "src/components/dashboard/admin/tab-system-params.tsx",
    "src/components/dashboard/admin/tab-proxies.tsx",
    "src/components/dashboard/admin/tab-whale-analytics.tsx",
    "src/components/dashboard/admin/tab-announcements.tsx",
    "src/components/dashboard/admin-manager.tsx",
  ];

  it.each(themeFiles)("%s uses semantic theme tokens instead of hardcoded dark slate classes", (relPath) => {
    const src = readFileSync(resolve(process.cwd(), relPath), "utf8");
    expect(src).not.toMatch(FORBIDDEN_SLATE_DARK);
  });
});
