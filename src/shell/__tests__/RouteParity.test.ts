import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isRedirect } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { redirectPage as account } from "../account/account/redirect";
import { redirectPage as dashboard } from "../modules/workspace-administration/analytics/dashboard/redirect";
import { redirectPage as jobs } from "../modules/workspace-hrms/hrms/jobs/redirect";
import { redirectPage as booking } from "../modules/workspace-venue/venue/bookings/new/redirect";
import { routeHead } from "../route-head";

function sourceFiles(directory: string) {
  return readdirSync(resolve(directory), { recursive: true, encoding: "utf8" }).map((path) =>
    path.replaceAll("\\", "/"),
  );
}

function routeFiles(directory: string) {
  return sourceFiles(directory).filter(
    (path) => path.endsWith(".tsx") && !path.split("/").some((s) => s.startsWith("-")),
  );
}

function redirectOptions(load: () => void) {
  try {
    load();
  } catch (error) {
    if (!isRedirect(error)) throw error;
    return error.options;
  }
  throw new Error("Route did not redirect");
}

describe("Application route contracts", () => {
  it("registers every native file route in the generated tree", () => {
    const files = routeFiles("src/routes").map((file) => "./routes/" + file.slice(0, -4));
    const tree = readFileSync(resolve("src/routeTree.gen.ts"), "utf8");
    const imports = [...tree.matchAll(/from ["'](\.\/routes\/[^"']+)["']/g)].map(
      (match) => match[1],
    );
    expect(imports.sort()).toEqual(files.sort());
    expect(files).toContain("./routes/_auth");
    expect(files).toContain("./routes/academy/card/$token");
    expect(files.filter((file) => /\[[^/]+\]|\/page$/.test(file))).toEqual([]);
    const options = JSON.parse(readFileSync(resolve("tsr.config.json"), "utf8"));
    expect(options).toMatchObject({ routeFileIgnorePrefix: "-", autoCodeSplitting: true });
  });

  it("requires every protected route to belong to a feature workspace", () => {
    const files = routeFiles("src/routes/_modules");
    const groups = new Set(
      files.map((file) => {
        const group = /^\(([a-z][a-z0-9-]*)\)\//.exec(file);
        expect(group, file).not.toBeNull();
        return group?.[1];
      }),
    );
    // Ignore folders left behind by editor caches when a workspace moves.
    const workspaces = new Set(
      sourceFiles("src/modules")
        .filter((file) => /\.tsx?$/.test(file))
        .map((file) => file.split("/")[0]),
    );
    expect([...groups].sort()).toEqual([...workspaces].sort());
    expect(files).toEqual(
      expect.arrayContaining([
        "(shared)/index.tsx",
        "(administration)/users.tsx",
        "(administration)/customer-accounts.tsx",
        "(compliance)/compliance/data-inventory.tsx",
        "(contacts)/contacts/index.tsx",
        "(billing)/my-plan.tsx",
      ]),
    );
  });

  it.each([
    [account, "/account/dossier"],
    [dashboard, "/overview"],
    [jobs, "/hrms/job-positions"],
  ] as const)("replaces a legacy entry with its destination", (load, to) => {
    expect(redirectOptions(load)).toMatchObject({ to, replace: true });
  });

  it("opens a booking on the calendar and carries the first nonempty-valued keys", () => {
    const searchStr =
      "?newBooking=false&resource=001&resource=002&tag=Sports%20%26%20Play&blank=&blank=2";
    const redirect = redirectOptions(() => booking({ location: { searchStr } }));
    expect(redirect).toMatchObject({ to: "/venue/calendar", replace: true });
    expect(redirect.search).toEqual({ newBooking: "true", resource: "001", tag: "Sports & Play" });
  });

  it("retains the title template and private page indexing policy", () => {
    const { meta } = routeHead({ title: "Account", robots: { index: false, follow: false } });
    expect(meta).toEqual([
      { title: "Account | SCRIPE" },
      { name: "robots", content: "noindex, nofollow" },
    ]);
  });
});
