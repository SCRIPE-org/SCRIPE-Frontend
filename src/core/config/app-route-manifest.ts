/**
 * Authoritative Route Existence Manifest (Single Source of Truth)
 *
 * Inventories all concrete TanStack Router destinations in `src/routes` and
 * defines each route's authorization binding model so RouteGuard, PermissionProvider,
 * routeSlice, and proxy enforce consistent, fail-closed route security:
 *
 *  - "public":              Accessible without authentication (still blocked in prod if `dev` / `devOnly` or `retired`).
 *  - "shell_authenticated": True application shell / account / auth-lifecycle routes not bound
 *                           to a specific module MenuItem. Exact entries only — NO module prefixes.
 *  - "menu_bound":          Module routes governed by backend `/menus/navigation/routes`
 *                           (allRoutes + routeDescriptors) and PAGE_PERMISSIONS.
 */

import { entryRoutes } from "./route-manifest/entry.ts";
import { administrationRoutes } from "./route-manifest/administration.ts";
import { commercialRoutes } from "./route-manifest/commercial.ts";
import { crmRoutes } from "./route-manifest/crm.ts";
import { customizationRoutes } from "./route-manifest/customization.ts";
import { billingRoutes } from "./route-manifest/billing.ts";
import { workforceRoutes } from "./route-manifest/workforce.ts";
import { extensionsRoutes } from "./route-manifest/extensions.ts";
import { contactsRoutes } from "./route-manifest/contacts.ts";
import { pluginsRoutes } from "./route-manifest/plugins.ts";
import { venueRoutes } from "./route-manifest/venue.ts";
import { academyRoutes } from "./route-manifest/academy.ts";
import type { AppRouteManifestEntry, RouteAvailability } from "./route-manifest/types.ts";
export type {
  AppRouteManifestEntry,
  ManifestRouteBinding,
  RouteAvailability,
} from "./route-manifest/types.ts";

/**
 * Normalize a pathname by stripping query strings, hash fragments, collapsing duplicate slashes,
 * and removing trailing slashes (except root "/"). Preserves segment casing for dynamic params.
 */
export function normalizeRoutePath(rawPath: string): string {
  if (!rawPath) return "/";
  const withoutQueryOrHash = rawPath.split(/[?#]/)[0]?.trim() ?? "";
  if (!withoutQueryOrHash) return "/";
  const prefixed = withoutQueryOrHash.startsWith("/")
    ? withoutQueryOrHash
    : `/${withoutQueryOrHash}`;
  const collapsed = prefixed.replace(/\/+/g, "/");
  if (collapsed.length > 1 && collapsed.endsWith("/")) {
    return collapsed.replace(/\/+$/, "") || "/";
  }
  return collapsed;
}

/**
 * Match a concrete pathname against a TanStack Router template pattern.
 * Supports static segments, single dynamic segments (`[id]`), and trailing catch-all (`[...slug]`).
 */
export function matchesManifestPattern(pathname: string, pattern: string): boolean {
  const normalizedPath = normalizeRoutePath(pathname);
  const normalizedPattern = normalizeRoutePath(pattern);

  if (normalizedPath === normalizedPattern) return true;

  const pathSegs = normalizedPath.split("/").filter(Boolean);
  const patternSegs = normalizedPattern.split("/").filter(Boolean);

  for (let i = 0; i < patternSegs.length; i++) {
    const patternSeg = patternSegs[i];

    // Optional catch-all `[[...slug]]`
    if (
      patternSeg.startsWith("[[...") &&
      patternSeg.endsWith("]]") &&
      i === patternSegs.length - 1
    ) {
      return true;
    }

    // Required catch-all `[...slug]` — requires at least 1 remaining path segment
    if (patternSeg.startsWith("[...") && patternSeg.endsWith("]") && i === patternSegs.length - 1) {
      return pathSegs.length >= i + 1;
    }

    if (i >= pathSegs.length) {
      return false;
    }

    if (patternSeg.startsWith("[") && patternSeg.endsWith("]")) {
      continue;
    }

    if (patternSeg !== pathSegs[i]) {
      return false;
    }
  }

  return pathSegs.length === patternSegs.length;
}

/**
 * Access bindings checked against the registered TanStack route tree.
 */
export const APP_ROUTE_MANIFEST: readonly AppRouteManifestEntry[] = [
  ...entryRoutes,
  ...administrationRoutes,
  ...commercialRoutes,
  ...crmRoutes,
  ...customizationRoutes,
  ...billingRoutes,
  ...workforceRoutes,
  ...extensionsRoutes,
  ...contactsRoutes,
  ...pluginsRoutes,
  ...venueRoutes,
  ...academyRoutes,
] as const;

const EXACT_MANIFEST_MAP = new Map<string, AppRouteManifestEntry>();
const STATIC_SEGMENT_PREFIX_ENTRIES: AppRouteManifestEntry[] = [];
const DYNAMIC_ENTRIES: AppRouteManifestEntry[] = [];
const CATCH_ALL_ENTRIES: AppRouteManifestEntry[] = [];

for (const entry of APP_ROUTE_MANIFEST) {
  const normalized = normalizeRoutePath(entry.pattern);
  EXACT_MANIFEST_MAP.set(normalized, entry);
  if (normalized.includes("[...")) {
    CATCH_ALL_ENTRIES.push(entry);
  } else if (normalized.includes("[")) {
    DYNAMIC_ENTRIES.push(entry);
  } else {
    STATIC_SEGMENT_PREFIX_ENTRIES.push(entry);
  }
}

// Sort dynamic entries by specificity: more literal segments first, then longer patterns
DYNAMIC_ENTRIES.sort((a, b) => {
  const aSegs = a.pattern.split("/").filter(Boolean);
  const bSegs = b.pattern.split("/").filter(Boolean);
  const aLiterals = aSegs.filter((s) => !s.startsWith("[")).length;
  const bLiterals = bSegs.filter((s) => !s.startsWith("[")).length;
  if (bLiterals !== aLiterals) return bLiterals - aLiterals;
  return b.pattern.length - a.pattern.length;
});

CATCH_ALL_ENTRIES.sort((a, b) => b.pattern.length - a.pattern.length);

/**
 * Resolve a concrete URL pathname against APP_ROUTE_MANIFEST.
 * Matches exact static routes first, then single-param dynamic routes by literal specificity,
 * then catch-all routes. Returns `null` for unknown routes (caller should render 404).
 */
export function matchAppRoute(pathname: string): AppRouteManifestEntry | null {
  const normalized = normalizeRoutePath(pathname);

  const exact = EXACT_MANIFEST_MAP.get(normalized);
  if (exact) return exact;

  for (const entry of DYNAMIC_ENTRIES) {
    if (matchesManifestPattern(normalized, entry.pattern)) {
      return entry;
    }
  }

  for (const entry of CATCH_ALL_ENTRIES) {
    if (matchesManifestPattern(normalized, entry.pattern)) {
      return entry;
    }
  }

  return null;
}

/**
 * Resolves the effective capability availability lifecycle for a manifest entry.
 * Entries without explicit `availability` default to `"dev"` when `devOnly` is true, else `"published"`.
 */
export function getRouteAvailability(
  entry: AppRouteManifestEntry | null | undefined,
): RouteAvailability {
  if (!entry) return "retired";
  return entry.availability ?? (entry.devOnly ? "dev" : "published");
}

/**
 * True when a manifest route must fail closed as HTTP 404 / unavailable in the
 * given environment (`retired` everywhere, or `dev` / `devOnly` in production).
 */
export function isRouteUnavailableInEnv(
  entry: AppRouteManifestEntry | null | undefined,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  if (!entry) return true;
  const availability = getRouteAvailability(entry);
  if (availability === "retired") return true;
  if ((availability === "dev" || entry.devOnly) && nodeEnv === "production") return true;
  return false;
}

/**
 * True when the route is explicitly declared public in APP_ROUTE_MANIFEST
 * and not disabled in the target environment (`dev` / `devOnly` in prod, or `retired`).
 */
export function isManifestPublicRoute(
  pathname: string,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  const entry = matchAppRoute(pathname);
  if (!entry || entry.binding !== "public") return false;
  if (isRouteUnavailableInEnv(entry, nodeEnv)) return false;
  return true;
}

/**
 * True when the route is declared as a shell-authenticated route (never module prefixes)
 * and not disabled in the target environment (`dev` / `devOnly` in prod, or `retired`).
 */
export function isManifestShellRoute(
  pathname: string,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  const entry = matchAppRoute(pathname);
  if (!entry || entry.binding !== "shell_authenticated") return false;
  if (isRouteUnavailableInEnv(entry, nodeEnv)) return false;
  return true;
}

export const MANIFEST_PUBLIC_PATTERNS = APP_ROUTE_MANIFEST.filter(
  (e) => e.binding === "public",
).map((e) => e.pattern);

export const MANIFEST_STATIC_PREFIX_COUNT = STATIC_SEGMENT_PREFIX_ENTRIES.length;
