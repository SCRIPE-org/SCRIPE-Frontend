/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useCallback, useRef, useMemo } from "react";
import { UNRESOLVED_SCOPE_SEGMENT, useEffectiveQueryScope } from "@core/cache";
import { unwrapStoreSelectorBool } from "@core/cache/effective-scope-math";
import { useGenericQuery } from "./useGenericQuery";
import { useGenericMutations } from "./useGenericMutations";
import { BaseEntity, PaginatedResult } from "../types";
import { useAppStore } from "@core/store/useAppStore";

export type SortDirection = "asc" | "desc";

export interface CrudViewModelOptions {
  initialPageSize?: number;
  enabled?: boolean;
  /** Optional initial server-side sort column key. */
  initialSortBy?: string;
  /** Optional initial server-side sort direction (defaults to "asc" when initialSortBy is provided). */
  initialSortDirection?: SortDirection;
  /**
   * Hold back the create/update success toast AND the automatic modal-close
   * on a successful save. For a caller doing additional async work after the
   * entity itself saves (e.g. GenericCrudView's entityTypeKey path saving
   * custom-field values) and needing the whole operation — not just the
   * entity's own save — to succeed before telling the user it's done. Call
   * `confirmCreateSuccess()` / `confirmUpdateSuccess()` once that follow-up
   * work actually finishes; call neither on failure, so the dialog stays
   * open with whatever error the caller surfaces. Defaults to false: every
   * existing caller keeps today's immediate toast + auto-close.
   */
  deferSuccessEffects?: boolean;
  /** Optional mutation error hook invoked after useGenericMutations error handling. */
  onError?: (error: Error) => void;
}

export function useCrudViewModel<T extends BaseEntity, TCreate = any, TUpdate = any>(
  key: any[],
  services: {
    getAll: (params: any) => Promise<PaginatedResult<T>>;
    create?: (data: TCreate) => Promise<T>;
    update?: (id: string, data: TUpdate) => Promise<T>;
    delete?: (id: string) => Promise<void>;
  },
  options: CrudViewModelOptions = {},
) {
  // Store Hydration Guard + 5-plane security scope gate: ensure queries don't fire before context resolves
  const hasHydrated = unwrapStoreSelectorBool(
    useAppStore((state) => state._hasHydrated),
    "_hasHydrated",
  );
  const scopeState = useEffectiveQueryScope();
  const isQueryEnabled = options.enabled !== false && hasHydrated && scopeState.isReady;

  // UI State
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(options.initialPageSize || 10);
  const [searchValue, setSearchValue] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Server-side sort — optional and additive (F-85). `sortBy` stays undefined
  // until `initialSortBy` is supplied or a column-header click invokes
  // `handleSortChange`. Until then, `queryParams` never contains sortBy/sortDirection
  // so existing callers keep byte-identical query params.
  const [sortBy, setSortBy] = useState<string | undefined>(options.initialSortBy);
  const [sortDirection, setSortDirection] = useState<SortDirection | undefined>(
    options.initialSortBy ? (options.initialSortDirection ?? "asc") : options.initialSortDirection,
  );

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);

  const [editingItem, setEditingItem] = useState<T | null>(null);
  const [viewItem, setViewItem] = useState<T | null>(null);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  // Deterministically reset table selection, page, and entity modals on scope transitions
  const [lastScopeKey, setLastScopeKey] = useState(scopeState.scopeKey);
  if (scopeState.scopeKey !== lastScopeKey) {
    setLastScopeKey(scopeState.scopeKey);
    if (lastScopeKey !== UNRESOLVED_SCOPE_SEGMENT) {
      setPage(1);
      setSelectedItems([]);
      setEditingItem(null);
      setViewItem(null);
      setIsCreateModalOpen(false);
      setIsEditModalOpen(false);
      setViewModalOpen(false);
    }
  }

  // Conditionally-shaped params: only grows to include sortBy/sortDirection
  // once a consumer has actually requested a sort. Modules that never call
  // handleSortChange keep sending exactly { page, pageSize, search }.
  const queryParams = useMemo(
    () =>
      sortBy
        ? { page, pageSize, search: searchValue, sortBy, sortDirection }
        : { page, pageSize, search: searchValue },
    [page, pageSize, searchValue, sortBy, sortDirection],
  );

  // 1. Data Fetching
  const query = useGenericQuery<T>(key, services.getAll, queryParams, isQueryEnabled);

  // A delete (or a filter/search change) can shrink the result set below the page
  // we're currently sitting on, leaving a stale "page 5 of 3" state that renders an
  // empty list. Once the server confirms the real page count, snap back to the new
  // last valid page instead of leaving the user stranded past the end.
  //
  // Adjusted during render (React's documented pattern for "state derived from a
  // prop/query result") rather than in a useEffect, so the correction lands in the
  // same commit instead of an extra post-paint render pass.
  const pagesCount = query.data?.pagination?.pagesCount;
  const [lastSeenPagesCount, setLastSeenPagesCount] = useState(pagesCount);
  if (pagesCount !== lastSeenPagesCount) {
    setLastSeenPagesCount(pagesCount);
    if (pagesCount !== undefined && page > pagesCount) {
      setPage(Math.max(1, pagesCount));
    }
  }

  // 2. Mutations
  // Each mutation type closes ONLY the modal it belongs to. These used to
  // share one `onSuccess` that closed both the create AND edit modal on
  // either mutation's success — harmless while exactly one of the two could
  // ever be open, but a latent trap for any future path (or a modal={false}
  // interaction quirk) that left both flags true at once: a create landing
  // would silently discard whatever was mid-edit in the other dialog.
  const deferSuccessEffects = options.deferSuccessEffects === true;
  const mutations = useGenericMutations<T, TCreate, TUpdate>(key, services, {
    optimisticDelete: true,
    deferSuccessToast: deferSuccessEffects,
    onError: options.onError,
    onCreateSuccess: () => {
      if (!deferSuccessEffects) setIsCreateModalOpen(false);
    },
    onUpdateSuccess: () => {
      if (!deferSuccessEffects) closeEditModal();
    },
  });

  // Actions
  const handleSearchChange = useCallback((term: string) => {
    setSearchValue(term);
    setPage(1); // Reset to page 1 on search
    setSelectedItems([]);
  }, []);

  const changePage = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const changePageSize = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
    setSelectedItems([]);
  }, []);

  // Server-side sort handler. Forwarded automatically to TanStackCrudTable by
  // GenericCrudView (unless config.clientSideSorting === true).
  const handleSortChange = useCallback((column: string, direction: SortDirection) => {
    setSortBy(column);
    setSortDirection(direction);
    setPage(1); // Reset to page 1 — a new sort order invalidates the current page position
    setSelectedItems([]);
  }, []);

  const clearSort = useCallback(() => {
    setSortBy(undefined);
    setSortDirection(undefined);
    setPage(1);
    setSelectedItems([]);
  }, []);

  const openEditModal = useCallback((item: T) => {
    setEditingItem(item);
    setIsEditModalOpen(true);
  }, []);

  const closeEditModal = useCallback(() => {
    setEditingItem(null);
    setIsEditModalOpen(false);
  }, []);

  const openViewModal = useCallback((item: T) => {
    setViewItem(item);
    setViewModalOpen(true);
  }, []);

  const closeViewModal = useCallback(() => {
    setViewItem(null);
    setViewModalOpen(false);
  }, []);

  const refreshItems = useCallback(async () => {
    await query.refetch();
  }, [query]);

  // Safe to call unconditionally: when deferSuccessEffects is on, fires the
  // deferred success toast and closes the modal; when deferSuccessEffects is off,
  // the toast was already fired by useGenericMutations so calling this safely
  // ensures modal closure without double-toasting.
  const confirmCreateSuccess = useCallback(() => {
    if (deferSuccessEffects) {
      mutations.showCreateSuccessToast();
    }
    setIsCreateModalOpen(false);
  }, [deferSuccessEffects, mutations]);

  const confirmUpdateSuccess = useCallback(() => {
    if (deferSuccessEffects) {
      mutations.showUpdateSuccessToast();
    }
    closeEditModal();
  }, [deferSuccessEffects, mutations, closeEditModal]);

  return {
    // Data
    items: query.data?.items || [],
    pagination: query.data?.pagination || { itemsCount: 0, pageSize, page, pagesCount: 0 },
    loading: query.isLoading,
    isFetching: query.isFetching,
    isPlaceholderData: query.isPlaceholderData,
    isStale: query.isStale,
    error: query.error ? (query.error as Error).message : null,

    // State
    page,
    pageSize,
    searchValue,
    searchInputRef,
    selectedItems,
    setSelectedItems,
    sortBy,
    sortDirection,

    // Modals
    isCreateModalOpen,
    setIsCreateModalOpen,
    isEditModalOpen,
    setIsEditModalOpen,
    viewModalOpen,
    setViewModalOpen,
    viewItem,
    editingItem,

    // Actions
    handleSearchChange,
    changePage,
    changePageSize,
    handleSortChange,
    clearSort,
    openEditModal,
    closeEditModal,
    openViewModal,
    closeViewModal,
    refreshItems,
    refresh: refreshItems, // Alias
    // Only meaningful with deferSuccessEffects: true — see the option's doc
    // comment. Present unconditionally so a caller can call it without an
    // extra existence check; it is simply never needed when the option is off.
    confirmCreateSuccess,
    confirmUpdateSuccess,

    // Mutation Wrappers
    createItem: mutations.create,
    updateItem: mutations.update,
    deleteItem: mutations.remove,

    // Loading States
    isCreating: mutations.isCreating,
    isUpdating: mutations.isUpdating,
    isDeleting: mutations.isDeleting,
  };
}
