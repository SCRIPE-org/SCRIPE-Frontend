"use client";

/**
 * Compatibility re-export for layout consumers.
 * Canonical implementation lives in `@core/navigation/utils/nav-path-matching`.
 */
export {
  isExactMatch,
  isMatchWithFallback,
  hasActiveChild,
  hasActiveChildWithFallback,
  isItemOrDescendantActive,
  findActiveAncestry,
  computeExpandedItems,
} from "@core/navigation/utils/nav-path-matching";
