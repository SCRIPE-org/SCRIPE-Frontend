import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

it("keeps Home off private Monitoring health paths and Identity containers", () => {
  const root = join(import.meta.dirname, "..");
  const privateImports = readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((name) => /\.tsx?$/.test(name) && !name.endsWith("home-boundaries.test.ts"))
    .filter((name) =>
      /["'][^"'\n]*(?:monitoring\/platform-health\/|identity\/di["'])/.test(
        readFileSync(join(root, name), "utf8"),
      ),
    );
  expect(privateImports).toEqual([]);
});
