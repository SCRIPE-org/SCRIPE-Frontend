import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isRedirect } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { redirectPage as account } from "../(account)/account/page";
import { redirectPage as dashboard } from "../(modules)/(workspace-analytics)/dashboard/page";
import { redirectPage as jobs } from "../(modules)/(workspace-hrms)/hrms/jobs/page";
import { redirectPage as booking } from "../(modules)/(workspace-venue)/venue/bookings/new/page";
import { routeHead } from "../route-head";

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
  it("exposes every app page exactly once with the original URL and parameter names", () => {
    const pages = readdirSync(resolve("src/app"), { recursive: true, encoding: "utf8" })
      .map((file) => file.replaceAll("\\", "/"))
      .filter((file) => file.endsWith("/page.tsx"))
      .map((file) => {
        const segments = file
          .split("/")
          .slice(0, -1)
          .filter((part) => !part.startsWith("("));
        return "/" + segments.map((part) => part.replace(/^\[(\w+)\]$/, "$$$1")).join("/");
      });
    // Use the router's own destination map. Importing the app tree would eagerly
    // evaluate every feature, including browser-only charts and editor modules.
    const tree = readFileSync(resolve("src/routeTree.gen.ts"), "utf8");
    const to = tree.match(/export interface FileRoutesByTo\s*\{([^}]+)\}/)?.[1] ?? "";
    const destinations = [...to.matchAll(/["'](\/[^"']*)["']:/g)].map((match) => match[1]);
    expect(new Set(pages).size).toBe(pages.length);
    expect(destinations.sort()).toEqual(pages.sort());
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
