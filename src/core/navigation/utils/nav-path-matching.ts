/**
 * Shell-agnostic navigation path matching and ancestry utilities.
 *
 * Lives under `@core/navigation/utils` so `@core/config/navigation` can import
 * these helpers via static ES imports without upward `config -> ui` coupling
 * or runtime CommonJS `require()` inside Vite ESM bundles.
 */

import type { NavigationItem } from "@core/config/navigation";

function collectAllHrefs(items: NavigationItem[]): string[] {
  const hrefs: string[] = [];
  for (const item of items) {
    if (item.href) hrefs.push(item.href);
    if (item.children) hrefs.push(...collectAllHrefs(item.children));
  }
  return hrefs;
}

function hasAnyExactMatch(items: NavigationItem[], pathname: string): boolean {
  for (const item of items) {
    if (item.href && item.href === pathname) return true;
    if (item.children && hasAnyExactMatch(item.children, pathname)) return true;
  }
  return false;
}

function isPrefixMatch(href: string | undefined, pathname: string): boolean {
  if (!href || href === "/") return false;
  return (
    pathname.startsWith(href) && (pathname.length === href.length || pathname[href.length] === "/")
  );
}

function findBestPrefixHref(allHrefs: string[], pathname: string): string | null {
  let best: string | null = null;
  for (const href of allHrefs) {
    if (isPrefixMatch(href, pathname)) {
      if (!best || href.length > best.length) {
        best = href;
      }
    }
  }
  return best;
}

export function isExactMatch(href: string | undefined, pathname: string): boolean {
  if (!href) return false;
  return pathname === href;
}

export function isMatchWithFallback(
  href: string | undefined,
  pathname: string,
  allItems: NavigationItem[],
): boolean {
  if (!href) return false;
  if (pathname === href) return true;
  if (hasAnyExactMatch(allItems, pathname)) return false;
  const allHrefs = collectAllHrefs(allItems);
  const bestHref = findBestPrefixHref(allHrefs, pathname);
  return bestHref === href;
}

export function hasActiveChild(item: NavigationItem, pathname: string): boolean {
  if (!item.children) return false;
  return item.children.some(
    (child) => isExactMatch(child.href, pathname) || hasActiveChild(child, pathname),
  );
}

export function hasActiveChildWithFallback(
  item: NavigationItem,
  pathname: string,
  allItems: NavigationItem[],
): boolean {
  if (!item.children) return false;
  return item.children.some(
    (child) =>
      isMatchWithFallback(child.href, pathname, allItems) ||
      hasActiveChildWithFallback(child, pathname, allItems),
  );
}

export function isItemOrDescendantActive(item: NavigationItem, pathname: string): boolean {
  if (isExactMatch(item.href, pathname)) return true;
  return hasActiveChild(item, pathname);
}

function findActiveAncestryExact(items: NavigationItem[], pathname: string): string[] {
  for (const item of items) {
    if (item.href && item.href === pathname) {
      return [item.name];
    }
    if (item.children && item.children.length > 0) {
      const childAncestry = findActiveAncestryExact(item.children, pathname);
      if (childAncestry.length > 0) {
        return [item.name, ...childAncestry];
      }
    }
  }
  return [];
}

export function findActiveAncestry(items: NavigationItem[], pathname: string): string[] {
  const exactResult = findActiveAncestryExact(items, pathname);
  if (exactResult.length > 0) return exactResult;
  const allHrefs = collectAllHrefs(items);
  const bestHref = findBestPrefixHref(allHrefs, pathname);
  if (!bestHref) return [];
  return findActiveAncestryExact(items, bestHref);
}

export function computeExpandedItems(ancestry: string[]): string[] {
  if (ancestry.length <= 1) return [];
  return ancestry.slice(1, -1);
}
