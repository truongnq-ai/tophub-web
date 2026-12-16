import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";

const FORBIDDEN_MICRO_TEXT = /text-\[(?:8|9|10|11)px\]/;
const FORBIDDEN_SLATE_DARK = /\b(?:bg|text|border)-slate-(?:300|400|700|800|900|950)\b/;
const FORBIDDEN_MOCK_IMPORT = /from\s+["']\.\/mock-data["']/;

const ROOT_DIR = resolve(__dirname, "..");
const ADMIN_DIR = resolve(ROOT_DIR, "src/components/dashboard/admin");
const ALL_ADMIN_FILES = [
  ...readdirSync(ADMIN_DIR)
    .filter((name) => /\.(?:ts|tsx)$/.test(name))
    .sort()
    .map((name) => `src/components/dashboard/admin/${name}`),
  "src/components/dashboard/admin-manager.tsx",
];

describe("Admin Dashboard Global MD3, Theme & No-Mock Hygiene", () => {
  it.each(ALL_ADMIN_FILES)("%s contains zero sub-12px classes", (relPath) => {
    const src = readFileSync(resolve(ROOT_DIR, relPath), "utf8");
    expect(src).not.toMatch(FORBIDDEN_MICRO_TEXT);
  });

  it.each(ALL_ADMIN_FILES)(
    "%s uses semantic theme tokens instead of hardcoded dark slate classes",
    (relPath) => {
      const src = readFileSync(resolve(ROOT_DIR, relPath), "utf8");
      expect(src).not.toMatch(FORBIDDEN_SLATE_DARK);
    }
  );

  it.each(ALL_ADMIN_FILES.filter((p) => !p.endsWith("/mock-data.ts")))(
    "%s does not silently import mock-data.ts in production code",
    (relPath) => {
      const src = readFileSync(resolve(ROOT_DIR, relPath), "utf8");
      expect(src).not.toMatch(FORBIDDEN_MOCK_IMPORT);
    }
  );
});
