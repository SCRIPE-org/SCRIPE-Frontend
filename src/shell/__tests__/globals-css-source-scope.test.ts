import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";
import tailwindPostcss from "@tailwindcss/postcss";
import { describe, expect, it } from "vitest";

describe("globals.css Tailwind v4 source scope", () => {
  it('declares @import "tailwindcss" source("../") so root markdown and build outputs are excluded', () => {
    const globalsCssPath = path.resolve(process.cwd(), "src/shell/globals.css");
    const raw = fs.readFileSync(globalsCssPath, "utf-8");

    expect(raw).toMatch(/@import\s+["']tailwindcss["']\s+source\(\s*["']\.\.\/["']\s*\)\s*;/);
  });

  it("compiles via @tailwindcss/postcss with zero invalid wildcard custom properties (e.g. var(--*-...))", async () => {
    const globalsCssPath = path.resolve(process.cwd(), "src/shell/globals.css");
    const raw = fs.readFileSync(globalsCssPath, "utf-8");

    const result = await postcss([tailwindPostcss()]).process(raw, { from: globalsCssPath });

    expect(result.css.length).toBeGreaterThan(0);
    expect(result.css).not.toMatch(/var\(--[^)]*\*/);
    expect(result.css).not.toMatch(/radix-\\\*-/);
  });
});
