"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "@core/routing/navigation";

export interface UseDetailSheetUrlStateOptions {
  /** URL query parameter name used to track the active detail record ID. Defaults to `"selected"`. */
  paramName?: string;
  /** Optional fallback ID used when absent from URL until explicitly dismissed or another record is selected. */
  defaultSelectedId?: string | null;
  /** Whether URL navigation preserves scroll position. Defaults to `false` (no scroll jump). */
  scroll?: boolean;
}

export interface UseDetailSheetUrlStateResult {
  selectedId: string | null;
  isOpen: boolean;
  open: (id: string) => void;
  close: () => void;
  setSelectedId: (id: string | null) => void;
  onOpenChange: (open: boolean) => void;
}

/**
 * Synchronizes a DetailSheet / split inspector selection with a URL query parameter.
 * Browser Back/Forward restores or clears the selection cleanly without scroll reset or remount flicker.
 */
export function useDetailSheetUrlState(
  options: UseDetailSheetUrlStateOptions = {},
): UseDetailSheetUrlStateResult {
  const { paramName = "selected", defaultSelectedId = null, scroll = false } = options;

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Tracks explicit dismissal of a given defaultSelectedId so close() works even when ?selected= is absent
  // and removing ?selected= does not immediately snap back to defaultSelectedId.
  const [dismissedDefaultId, setDismissedDefaultId] = React.useState<string | null>(null);

  const urlSelectedId = searchParams?.get(paramName) ?? null;
  const activeDefaultId =
    defaultSelectedId && dismissedDefaultId !== defaultSelectedId ? defaultSelectedId : null;
  const selectedId = urlSelectedId ?? activeDefaultId;
  const isOpen = Boolean(selectedId);

  const navigateWithParam = React.useCallback(
    (nextId: string | null, replace = false) => {
      const params = new URLSearchParams(searchParams?.toString() ?? "");
      if (nextId) {
        params.set(paramName, nextId);
      } else {
        params.delete(paramName);
      }
      const query = params.toString();
      const targetPath = pathname || "/";
      const nextUrl = query ? `${targetPath}?${query}` : targetPath;

      if (replace) {
        router.replace(nextUrl, { scroll });
      } else {
        router.push(nextUrl, { scroll });
      }
    },
    [paramName, pathname, router, scroll, searchParams],
  );

  const open = React.useCallback(
    (id: string) => {
      const normalized = id.trim();
      if (!normalized) return;
      setDismissedDefaultId(null);
      if (normalized === urlSelectedId) return;
      navigateWithParam(normalized, false);
    },
    [navigateWithParam, urlSelectedId],
  );

  const close = React.useCallback(() => {
    if (defaultSelectedId) {
      setDismissedDefaultId(defaultSelectedId);
    }
    if (urlSelectedId) {
      navigateWithParam(null, false);
    }
  }, [defaultSelectedId, navigateWithParam, urlSelectedId]);

  const setSelectedId = React.useCallback(
    (id: string | null) => {
      if (id) {
        open(id);
      } else {
        close();
      }
    },
    [close, open],
  );

  const onOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        close();
      }
    },
    [close],
  );

  return {
    selectedId,
    isOpen,
    open,
    close,
    setSelectedId,
    onOpenChange,
  };
}
