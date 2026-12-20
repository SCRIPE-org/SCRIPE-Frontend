import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isCommandSearchShortcut } from "@core/common/keyboard-shortcuts";
import { filterRowsByAuthorizedColumns } from "./dataGridFlsAndExport";
import type { DataGridColumn, TanStackCrudTableProps } from "./types";
function isTypingEventTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

type SearchOptions<T> = Pick<
  TanStackCrudTableProps<T>,
  "data" | "searchValue" | "onSearch" | "searchInputRef" | "embedded"
> & {
  queryScope: string;
  searchDebounceMs: number;
  authorizedColumns: DataGridColumn<T>[];
  isFieldRestricted: (field: unknown) => boolean;
};
export function useDataGridSearch<T extends Record<string, unknown>>({
  data,
  searchValue,
  onSearch,
  searchInputRef,
  embedded,
  queryScope,
  searchDebounceMs,
  authorizedColumns,
  isFieldRestricted,
}: SearchOptions<T>) {
  const rootContainerRef = useRef<HTMLDivElement>(null);
  const internalSearchInputRef = useRef<HTMLInputElement>(null);
  const effectiveSearchInputRef = searchInputRef ?? internalSearchInputRef;
  const showSearchBar = onSearch !== undefined;
  const [previousScope, setPreviousScope] = useState(queryScope);
  const [searchTerm, setSearchTerm] = useState(searchValue ?? "");
  const [prevSearchValue, setPrevSearchValue] = useState(searchValue);
  const [lastEmittedSearch, setLastEmittedSearch] = useState(searchValue ?? "");
  if (previousScope !== queryScope || searchValue !== prevSearchValue) {
    setPreviousScope(queryScope);
    setPrevSearchValue(searchValue);
    if (previousScope !== queryScope || searchValue !== undefined) {
      setSearchTerm(searchValue ?? "");
      setLastEmittedSearch(searchValue ?? "");
    }
  }
  useEffect(() => {
    if (!onSearch || searchDebounceMs <= 0) return;
    if (searchTerm === lastEmittedSearch) return;
    const handler = setTimeout(() => {
      setLastEmittedSearch(searchTerm);
      onSearch(searchTerm);
    }, searchDebounceMs);
    return () => clearTimeout(handler);
  }, [searchTerm, lastEmittedSearch, onSearch, searchDebounceMs]);

  const handleSearchInputChange = useCallback(
    (nextValue: string) => {
      setSearchTerm(nextValue);
      if (onSearch && searchDebounceMs <= 0) {
        setLastEmittedSearch(nextValue);
        onSearch(nextValue);
      }
    },
    [onSearch, searchDebounceMs],
  );
  const applySearch = useCallback(
    (value: string) => {
      setSearchTerm(value);
      setLastEmittedSearch(value);
      onSearch?.(value);
    },
    [onSearch],
  );
  const handleClearSearch = useCallback(() => applySearch(""), [applySearch]);
  // Client-side search strictly bounded to authorized FLS columns (never `Object.values(item)`)
  const filteredData = useMemo(() => {
    if (onSearch || !searchTerm) {
      return data || [];
    }
    return filterRowsByAuthorizedColumns(
      data || [],
      searchTerm,
      authorizedColumns,
      isFieldRestricted,
    );
  }, [authorizedColumns, data, isFieldRestricted, onSearch, searchTerm]);
  // Container-scoped keyboard shortcut (`/` or layout-invariant `Ctrl/Cmd+K`) to focus quick search
  useEffect(() => {
    const rootEl = rootContainerRef.current;
    if (!rootEl || !showSearchBar) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || isTypingEventTarget(e.target)) return;
      if (
        typeof document !== "undefined" &&
        document.querySelector('[role="dialog"][data-state="open"]')
      ) {
        return;
      }

      const isPlainSlash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey;
      const isScopedCmdK = embedded && isCommandSearchShortcut(e);

      if (isPlainSlash || isScopedCmdK) {
        e.preventDefault();
        e.stopPropagation();
        effectiveSearchInputRef.current?.focus();
      }
    };

    rootEl.addEventListener("keydown", onKeyDown);
    return () => rootEl.removeEventListener("keydown", onKeyDown);
  }, [effectiveSearchInputRef, embedded, showSearchBar]);
  return {
    rootContainerRef,
    effectiveSearchInputRef,
    showSearchBar,
    searchTerm,
    filteredData,
    handleSearchInputChange,
    handleClearSearch,
    applySearch,
    appliedSearch: onSearch ? (searchValue ?? lastEmittedSearch) : searchTerm,
  };
}
