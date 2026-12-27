/**
 * Adaptive Navigation Tree Model & Active Ancestor Resolver (`SCRIPE-823` / `UX-DEC-06-A`).
 *
 * Strictly separates the underlying authorized route graph from the visual navigation tree:
 *  - Authorization is evaluated per leaf/destination independently of visual grouping
 *    (a parent group NEVER acts as a security gate over authorized children).
 *  - Supports all 5 V04 S02 node kinds:
 *      1. `page`            — direct navigable leaf
 *      2. `group`           — group-only disclosure parent (no invented overview page)
 *      3. `linked-parent`   — independently linked parent + separate disclosure trigger
 *      4. `section-heading` — non-interactive section heading
 *      5. `drill-down`      — deep contextual subtree navigated inside the single sidebar
 *  - Filters out obsolete legacy `/customization*` routes (`EX-01` governed navigation).
 *  - Provides deterministic F5 / deep-link active-node, ancestor-expansion, drill-down,
 *    and breadcrumb resolution across User, HRMS, Finance, and arbitrary module trees.
 */

import type { MenuItem, WorkspaceGroup } from "@core/navigation";
import { resolveBilingualLabel } from "@core/common/utils";
import { isBreadcrumbIdSegment } from "@core/ui/layout/shared/breadcrumb-entity-label";

/** Visual node kind in the Adaptive Shell navigation tree. */
export type AdaptiveNavNodeKind =
  | "page"
  | "group"
  | "linked-parent"
  | "section-heading"
  | "drill-down";

/** Minimal menu-node input shape compatible with both `MenuItem` instances and plain data. */
export interface AdaptiveMenuSourceNode {
  id: string;
  slug: string;
  name?: string;
  nameEn?: string;
  nameAr?: string;
  href?: string | null;
  icon?: string;
  order?: number;
  resource?: string | null;
  actions?: { canView?: boolean } | null;
  canView?: boolean;
  children?: readonly AdaptiveMenuSourceNode[];
}

/** Normalized visual navigation node consumed by `AdaptiveSidebar` and `AdaptiveRailFlyout`. */
export interface AdaptiveNavNode {
  id: string;
  slug: string;
  label: string;
  labelEn: string;
  labelAr: string;
  href: string | null;
  icon: string;
  order: number;
  kind: AdaptiveNavNodeKind;
  depth: number;
  parentId: string | null;
  /** True when the node contains nested groups (`depth >= 2` subtree) suitable for contextual drill-down. */
  supportsDrillDown: boolean;
  children: AdaptiveNavNode[];
}

/** Breadcrumb trail segment derived from workspace + active navigation ancestry. */
export interface AdaptiveBreadcrumbSegment {
  id: string;
  label: string;
  href: string | null;
  isCurrent: boolean;
}

/** Full active-route resolution result for a given `pathname` (supports F5 & deep links). */
export interface AdaptiveActiveRouteState {
  /** ID of the best matching nav node (exact match preferred, else longest boundary prefix). */
  activeNodeId: string | null;
  /** Matched destination href, if any. */
  activeHref: string | null;
  /** Ordered chain of ancestor node IDs from root down to the active node (inclusive). */
  ancestorIds: string[];
  /** Non-leaf ancestor IDs that should auto-expand so the active item is immediately visible. */
  expandedGroupIds: string[];
  /** Contextual drill-down root node ID when the active route lives inside a deep subtree. */
  drillDownNodeId: string | null;
  /** Ordered nav node objects matching `ancestorIds`. */
  ancestryNodes: AdaptiveNavNode[];
}

/** Options controlling governed navigation tree adaptation. */
export interface BuildAdaptiveNavTreeOptions {
  /** Active UI language (`"en"` | `"ar"`). */
  language: string;
  /**
   * Optional route authorization predicate (e.g., `usePermissions().canAccessPage` or
   * `useNavigationStore.getState().hasRouteAccess`). Evaluated ONLY on concrete hrefs,
   * never used to block authorized descendants of an unlinked/restricted parent group.
   */
  canAccessRoute?: (href: string) => boolean;
  /**
   * Optional explicit slugs/resources treated as visual section headings.
   * Nodes with `resource === "section-heading"` are also recognized automatically.
   */
  sectionHeadingSlugs?: ReadonlySet<string>;
}

const OBSOLETE_ROUTE_PREFIXES = [
  "/customization",
  "/settings/customization",
  "/customizer",
] as const;
const OBSOLETE_SLUGS = new Set([
  "customization",
  "legacy-customization",
  "theme-customizer",
  "customizer-studio",
]);

/** Normalizes a route pathname for deterministic comparison (strips query/hash and trailing `/`). */
export function normalizeAdaptivePath(rawPath: string | null | undefined): string {
  if (!rawPath) return "/";
  const trimmed = rawPath.trim();
  if (!trimmed) return "/";
  const withoutHash = trimmed.split("#")[0] ?? "";
  const withoutQuery = withoutHash.split("?")[0] ?? "";
  const normalized = withoutQuery.replace(/\/+$/, "");
  return normalized.length === 0 ? "/" : normalized.toLowerCase();
}

/** Returns true when a raw `href` points to a real navigable route (not null, empty, or `#`). */
export function isNavigableHref(href: string | null | undefined): href is string {
  if (!href) return false;
  const trimmed = href.trim();
  if (!trimmed || trimmed === "#") return false;
  return true;
}

/** Returns true when a menu item belongs to obsolete retired Customization (`EX-01`). */
export function isObsoleteNavigationItem(
  item: Pick<AdaptiveMenuSourceNode, "slug" | "href">,
): boolean {
  const slug = (item.slug ?? "").trim().toLowerCase();
  if (OBSOLETE_SLUGS.has(slug)) return true;
  if (!isNavigableHref(item.href)) return false;
  const normalized = normalizeAdaptivePath(item.href);
  if (normalized === "/customization/branding") return false;
  return OBSOLETE_ROUTE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

function isBoundaryPrefixMatch(href: string, normalizedPathname: string): boolean {
  const normalizedHref = normalizeAdaptivePath(href);
  if (normalizedHref === "/") return normalizedPathname === "/";
  return (
    normalizedPathname === normalizedHref || normalizedPathname.startsWith(`${normalizedHref}/`)
  );
}

function resolveNodeLabel(
  item: AdaptiveMenuSourceNode,
  language: string,
): {
  label: string;
  labelEn: string;
  labelAr: string;
} {
  const labelEn = item.nameEn || item.name || item.nameAr || item.slug || "";
  const labelAr = item.nameAr || item.name || item.nameEn || item.slug || "";
  const label = resolveBilingualLabel(labelEn, labelAr, language);
  return { label, labelEn, labelAr };
}

function hasSubtreeBranchChildren(children: readonly AdaptiveNavNode[]): boolean {
  return children.some((child) => child.children.length > 0);
}

function isExplicitSectionHeading(
  item: AdaptiveMenuSourceNode,
  sectionHeadingSlugs?: ReadonlySet<string>,
): boolean {
  if ((item.resource ?? "").toLowerCase() === "section-heading") return true;
  if (sectionHeadingSlugs && sectionHeadingSlugs.has(item.slug)) return true;
  return false;
}

/**
 * Adapts raw SCRIPE `MenuItem[]` into a governed, authorization-safe visual tree.
 *
 * Security Invariant (`UX-DEC-06-A`):
 *  - Children are ALWAYS evaluated recursively regardless of parent `canView` or parent `href` access.
 *  - A parent's own `href` is dropped if `!selfAuthorized`, degrading a `linked-parent` cleanly to
 *    a `group` disclosure container when authorized children exist, or pruning the subtree when empty.
 */
export function buildAdaptiveNavTree(
  rawItems: readonly (MenuItem | AdaptiveMenuSourceNode)[],
  options: BuildAdaptiveNavTreeOptions,
): AdaptiveNavNode[] {
  const { language, canAccessRoute, sectionHeadingSlugs } = options;

  const adaptList = (
    items: readonly AdaptiveMenuSourceNode[],
    depth: number,
    parentId: string | null,
  ): AdaptiveNavNode[] => {
    const sorted = [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const result: AdaptiveNavNode[] = [];

    for (const item of sorted) {
      const rawChildren = item.children ?? [];

      // Filter retired destinations without dropping authorized descendants (`EX-01` / `UX-DEC-06-A`).
      // Surviving non-obsolete children are promoted cleanly to the current depth and parent.
      if (isObsoleteNavigationItem(item)) {
        if (rawChildren.length > 0) {
          result.push(...adaptList(rawChildren, depth, parentId));
        }
        continue;
      }

      const { label, labelEn, labelAr } = resolveNodeLabel(item, language);

      // Always recurse into children independently of parent visual/permission state.
      const adaptedChildren = adaptList(rawChildren, depth + 1, item.id);

      // Visual section heading node (no direct navigation; either header divider or wrapping section).
      if (isExplicitSectionHeading(item, sectionHeadingSlugs)) {
        if (rawChildren.length > 0 && adaptedChildren.length === 0) {
          continue;
        }
        result.push({
          id: item.id,
          slug: item.slug,
          label,
          labelEn,
          labelAr,
          href: null,
          icon: item.icon ?? "Folder",
          order: item.order ?? 0,
          kind: "section-heading",
          depth,
          parentId,
          supportsDrillDown: false,
          children: adaptedChildren,
        });
        continue;
      }

      // Check authorization ONLY for this node's own concrete destination.
      const ownHref = isNavigableHref(item.href) ? item.href.trim() : null;
      const ownCanView = item.actions ? item.actions.canView !== false : item.canView !== false;
      const ownRouteAuthorized =
        ownHref !== null &&
        ownCanView &&
        (typeof canAccessRoute === "function" ? canAccessRoute(ownHref) : true);
      const resolvedHref = ownRouteAuthorized ? ownHref : null;

      // Omit empty/unauthorized branches cleanly.
      if (!resolvedHref && adaptedChildren.length === 0) {
        continue;
      }

      const supportsDrillDown = depth === 0 && hasSubtreeBranchChildren(adaptedChildren);

      let kind: AdaptiveNavNodeKind;
      if (adaptedChildren.length === 0) {
        kind = "page";
      } else if (supportsDrillDown) {
        kind = "drill-down";
      } else if (resolvedHref) {
        kind = "linked-parent";
      } else {
        kind = "group";
      }

      result.push({
        id: item.id,
        slug: item.slug,
        label,
        labelEn,
        labelAr,
        href: resolvedHref,
        icon: item.icon ?? (adaptedChildren.length > 0 ? "Folder" : "FileText"),
        order: item.order ?? 0,
        kind,
        depth,
        parentId,
        supportsDrillDown,
        children: adaptedChildren,
      });
    }

    return result;
  };

  return adaptList(rawItems, 0, null);
}

/** Finds a node by ID anywhere in the adapted tree. */
export function findAdaptiveNodeById(
  nodes: readonly AdaptiveNavNode[],
  id: string | null | undefined,
): AdaptiveNavNode | null {
  if (!id) return null;
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children.length > 0) {
      const found = findAdaptiveNodeById(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

/** Finds the first navigable leaf href inside a node's subtree (or the node's own href). */
export function findFirstNavigableHref(node: AdaptiveNavNode): string | null {
  if (node.href) return node.href;
  for (const child of node.children) {
    const found = findFirstNavigableHref(child);
    if (found) return found;
  }
  return null;
}

/**
 * Resolves the active node, full ancestor chain, auto-expanded group IDs, and
 * contextual drill-down root for any `pathname` (including direct deep links and F5 reloads).
 *
 * Resolution precedence:
 *  1. Exact normalized href match anywhere in the tree (deepest match wins on ties).
 *  2. Longest boundary-safe prefix match (`/user/users/42` -> `/user/users`).
 */
export function resolveAdaptiveActiveRoute(
  nodes: readonly AdaptiveNavNode[],
  pathname: string | null | undefined,
): AdaptiveActiveRouteState {
  const normalizedPathname = normalizeAdaptivePath(pathname);

  type MatchCandidate = { chain: AdaptiveNavNode[]; href: string };
  type PrefixCandidate = MatchCandidate & { normalizedLen: number };

  const matchState: {
    exact: MatchCandidate | null;
    prefix: PrefixCandidate | null;
  } = {
    exact: null,
    prefix: null,
  };

  const visit = (list: readonly AdaptiveNavNode[], trail: AdaptiveNavNode[]) => {
    for (const node of list) {
      const nextTrail = [...trail, node];
      if (node.href) {
        const normalizedHref = normalizeAdaptivePath(node.href);
        if (normalizedHref === normalizedPathname) {
          if (!matchState.exact || nextTrail.length > matchState.exact.chain.length) {
            matchState.exact = { chain: nextTrail, href: node.href };
          }
        } else if (isBoundaryPrefixMatch(node.href, normalizedPathname)) {
          if (
            !matchState.prefix ||
            normalizedHref.length > matchState.prefix.normalizedLen ||
            (normalizedHref.length === matchState.prefix.normalizedLen &&
              nextTrail.length > matchState.prefix.chain.length)
          ) {
            matchState.prefix = {
              chain: nextTrail,
              href: node.href,
              normalizedLen: normalizedHref.length,
            };
          }
        }
      }

      if (node.children.length > 0) {
        visit(node.children, nextTrail);
      }
    }
  };

  visit(nodes, []);

  const winning: MatchCandidate | null = matchState.exact ?? matchState.prefix;
  if (!winning) {
    return {
      activeNodeId: null,
      activeHref: null,
      ancestorIds: [],
      expandedGroupIds: [],
      drillDownNodeId: null,
      ancestryNodes: [],
    };
  }

  const ancestryNodes = winning.chain;
  const activeNode = ancestryNodes[ancestryNodes.length - 1];
  const ancestorIds = ancestryNodes.map((n) => n.id);
  const expandedGroupIds = ancestryNodes
    .slice(0, -1)
    .filter((n) => n.children.length > 0)
    .map((n) => n.id);

  // If the matched route sits inside a root contextual drill-down node (depth >= 2 subtree)
  // and is below the root itself (e.g., `/user/identity/roles` or `/hrms/payroll/runs`),
  // auto-hydrate contextual drill-down on F5 / deep-link!
  const rootNode = ancestryNodes[0];
  const drillDownNodeId =
    rootNode && rootNode.supportsDrillDown && ancestryNodes.length >= 2 ? rootNode.id : null;

  return {
    activeNodeId: activeNode?.id ?? null,
    activeHref: winning.href,
    ancestorIds,
    expandedGroupIds,
    drillDownNodeId,
    ancestryNodes,
  };
}

/** Finds the primary unlocked User workspace key (lowest `workspaceSortOrder`). */
export function resolveAdaptivePrimaryUserKey(
  workspaces: readonly Pick<
    WorkspaceGroup,
    "workspaceKey" | "isOperationalUserWorkspace" | "isLocked" | "workspaceSortOrder"
  >[],
): string | null {
  return (
    workspaces
      .filter((ws) => ws.isOperationalUserWorkspace && !ws.isLocked)
      .sort((a, b) => (a.workspaceSortOrder ?? 0) - (b.workspaceSortOrder ?? 0))[0]?.workspaceKey ??
    null
  );
}

/**
 * Resolves the authoritative workspace start route for breadcrumbs and workspace home navigation
 * (matching Nexus `resolveWorkspaceStartTarget` precedence without importing `layout/nexus/*`).
 */
export function resolveAdaptiveWorkspaceHomeHref(params: {
  activeWorkspace: Pick<
    WorkspaceGroup,
    "workspaceKey" | "effectiveHomeRoute" | "homeRoute" | "platformHomeRoute"
  > | null;
  navNodes: readonly AdaptiveNavNode[];
  workspaceRouteMap?: Record<string, string[]>;
  isPlatformContext?: boolean;
  canAccessRoute?: (href: string) => boolean;
}): string {
  const { activeWorkspace, navNodes, workspaceRouteMap, isPlatformContext, canAccessRoute } =
    params;
  if (!activeWorkspace) return "/hub";

  const isAccessible = (candidate: string): boolean => {
    if (!isNavigableHref(candidate)) return false;
    return typeof canAccessRoute === "function" ? canAccessRoute(candidate) : true;
  };

  const effective = activeWorkspace.effectiveHomeRoute?.trim();
  if (effective && isAccessible(effective)) {
    return effective;
  }

  const configured = isPlatformContext
    ? activeWorkspace.platformHomeRoute?.trim() || activeWorkspace.homeRoute?.trim()
    : activeWorkspace.homeRoute?.trim() || activeWorkspace.platformHomeRoute?.trim();
  if (configured && isAccessible(configured)) {
    return configured;
  }

  for (const node of navNodes) {
    const firstLeaf = findFirstNavigableHref(node);
    if (firstLeaf && isAccessible(firstLeaf)) {
      return firstLeaf;
    }
  }

  if (workspaceRouteMap) {
    const lowerKey = activeWorkspace.workspaceKey.toLowerCase();
    const mapEntry = Object.entries(workspaceRouteMap).find(
      ([key]) => key.toLowerCase() === lowerKey,
    );
    const mapRoute = mapEntry?.[1]?.find((r) => r && r !== "/" && isAccessible(r));
    if (mapRoute) {
      return mapRoute;
    }
  }

  return "/hub";
}

/**
 * Derives real topbar/canvas breadcrumb segments from the active workspace, active nav ancestry,
 * optional page-level `breadcrumbOverride`, and safe fallback formatting for deep detail URLs.
 */
export function resolveAdaptiveBreadcrumbs(params: {
  workspaceLabel: string | null;
  workspaceHref: string | null;
  activeRoute: AdaptiveActiveRouteState;
  pathname: string | null | undefined;
  breadcrumbOverride?: string | null;
  fallbackDetailsLabel?: string;
  resolveDetailsLabel?: (parentSegment: string) => string | null | undefined;
}): AdaptiveBreadcrumbSegment[] {
  const {
    workspaceLabel,
    workspaceHref,
    activeRoute,
    pathname,
    breadcrumbOverride,
    fallbackDetailsLabel,
    resolveDetailsLabel,
  } = params;

  const segments: AdaptiveBreadcrumbSegment[] = [];

  if (workspaceLabel) {
    segments.push({
      id: "workspace-root",
      label: workspaceLabel,
      href: workspaceHref,
      isCurrent: false,
    });
  }

  const normalizedWorkspaceHref = workspaceHref ? normalizeAdaptivePath(workspaceHref) : null;

  for (const node of activeRoute.ancestryNodes) {
    // Deduplicate only when the first ancestry node matches the workspace by destination identity
    // (same normalized href or non-linking container with identical label). Keep same-named linked
    // parents that navigate to a distinct route (e.g. workspace `/finance/overview` vs `/finance`).
    const nodeNormalizedHref = node.href ? normalizeAdaptivePath(node.href) : null;
    const isSameWorkspaceDestination =
      !nodeNormalizedHref ||
      (normalizedWorkspaceHref !== null && nodeNormalizedHref === normalizedWorkspaceHref);
    if (
      segments.length === 1 &&
      workspaceLabel &&
      node.label.trim().toLowerCase() === workspaceLabel.trim().toLowerCase() &&
      isSameWorkspaceDestination
    ) {
      continue;
    }
    segments.push({
      id: node.id,
      label: node.label,
      href: node.href,
      isCurrent: false,
    });
  }

  const normalizedPathname = normalizeAdaptivePath(pathname);
  const matchedNormalized = activeRoute.activeHref
    ? normalizeAdaptivePath(activeRoute.activeHref)
    : null;

  if (breadcrumbOverride && breadcrumbOverride.trim().length > 0) {
    segments.push({
      id: "override-leaf",
      label: breadcrumbOverride.trim(),
      href: null,
      isCurrent: true,
    });
  } else if (
    matchedNormalized &&
    normalizedPathname !== matchedNormalized &&
    normalizedPathname.startsWith(`${matchedNormalized}/`)
  ) {
    const rawWithoutHash = (pathname ?? "").split("#")[0] ?? "";
    const rawWithoutQuery = rawWithoutHash.split("?")[0] ?? "";
    const rawParts = rawWithoutQuery.split("/").filter(Boolean);
    const rawLastPart = rawParts[rawParts.length - 1] ?? "";
    const rawParentPart = rawParts[rawParts.length - 2] ?? "";
    const looksLikeId = isBreadcrumbIdSegment(rawLastPart);
    const trailing = normalizedPathname.slice(matchedNormalized.length + 1);
    const lastPart = trailing.split("/").filter(Boolean).pop() ?? "";
    const resolvedDetailTitle = looksLikeId ? resolveDetailsLabel?.(rawParentPart) : null;
    const leafLabel = looksLikeId
      ? resolvedDetailTitle || fallbackDetailsLabel || "Details"
      : lastPart.replace(/[-_]/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());

    if (leafLabel) {
      segments.push({
        id: "detail-leaf",
        label: leafLabel,
        href: null,
        isCurrent: true,
      });
    }
  } else if (
    activeRoute.ancestryNodes.length === 0 &&
    normalizedPathname !== "/" &&
    normalizedPathname !== normalizedWorkspaceHref
  ) {
    const lastSeg = normalizedPathname.split("/").filter(Boolean).pop() ?? "";
    if (lastSeg) {
      segments.push({
        id: "path-leaf",
        label: lastSeg.replace(/[-_]/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase()),
        href: null,
        isCurrent: true,
      });
    }
  }

  if (segments.length > 0) {
    const lastIdx = segments.length - 1;
    segments[lastIdx] = {
      ...segments[lastIdx],
      isCurrent: true,
    };
  }

  return segments;
}

/**
 * Checks whether a target href resolves to the exact same normalized destination (path + query)
 * as the active route so links do not trigger abandoned routing progress indicators.
 */
export function isSameAdaptiveDestination(targetHref: string, currentPathname: string): boolean {
  if (typeof window !== "undefined") {
    try {
      const targetUrl = new URL(targetHref, window.location.origin);
      const currentUrl = new URL(
        `${currentPathname}${window.location.search}`,
        window.location.origin,
      );
      return (
        normalizeAdaptivePath(targetUrl.pathname) === normalizeAdaptivePath(currentUrl.pathname) &&
        targetUrl.search === currentUrl.search
      );
    } catch {
      // Fallback to pathname comparison below
    }
  }
  return normalizeAdaptivePath(targetHref) === normalizeAdaptivePath(currentPathname);
}

/**
 * Returns `true` ONLY for unmodified primary-button clicks that navigate within the current tab
 * to a different destination. Prevents false `routing-progress-start` and premature drawer/flyout
 * dismissal on Ctrl/Cmd/Shift/Alt/middle clicks or already-active links.
 */
export function isInTabRouteNavigation(
  event: {
    button: number;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
    defaultPrevented: boolean;
  },
  targetHref: string,
  currentPathname: string,
): boolean {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return false;
  }
  return !isSameAdaptiveDestination(targetHref, currentPathname);
}

/**
 * Safely prefetches a distinct target route once per session cache without breaking
 * minimal router mocks or restricted environments.
 */
export function prefetchAdaptiveRoute(
  router: { prefetch?: (href: string) => void } | null | undefined,
  targetHref: string | null | undefined,
  currentPathname: string,
  prefetchedCache?: Set<string>,
): void {
  if (!targetHref || !isNavigableHref(targetHref)) return;
  if (!router || typeof router.prefetch !== "function") return;
  const normalizedTarget = normalizeAdaptivePath(targetHref);
  if (normalizedTarget === normalizeAdaptivePath(currentPathname)) return;
  if (prefetchedCache?.has(normalizedTarget)) return;
  prefetchedCache?.add(normalizedTarget);
  try {
    router.prefetch(targetHref);
  } catch {
    // Never interrupt hover or focus traversal if route preloading fails
  }
}
