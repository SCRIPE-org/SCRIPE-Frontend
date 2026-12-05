"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useAcademyServiceLocator } from "@modules/academy/di";
import {
  ACADEMY_PERMISSIONS,
  useAcademyScope,
  SessionRequestError,
  type SessionAction,
  type SessionSchedule,
  type SessionStatus,
  type TrainingSession,
} from "@modules/academy/shared";
import type { SessionCopyKey } from "./useSessionsCopy";
import { useSessionsCopy } from "./useSessionsCopy";

const DEFAULT_PAGE_SIZE = 25;

export interface FilterInput {
  from: string;
  through: string;
  group: string;
  status: SessionStatus | "";
}

const defaultFilters: FilterInput = { from: "", through: "", group: "", status: "" };

function startOfUtcDay(date: string) {
  return new Date(date + "T00:00:00Z");
}

function afterUtcDay(date: string) {
  const end = startOfUtcDay(date);
  end.setUTCDate(end.getUTCDate() + 1);
  return end.toISOString();
}

export function useSessionScope() {
  return useAcademyScope();
}

function sessionKeys(scope: ReturnType<typeof useAcademyScope>) {
  const base = ["academy-sessions", ...scope] as const;
  return {
    list: [...base, "list"] as const,
    detail: (id: string) => [...base, "detail", id] as const,
    groups: [...base, "groups"] as const,
  };
}

/**
 * ViewModel for Academy training sessions list, calendar, filters, pagination, and PBAC permissions.
 */
export function useSessionsViewModel(initialGroupId?: string) {
  const { sessionsRepository, groupsRepository } = useAcademyServiceLocator();
  const scope = useSessionScope();
  const [tenantId] = scope;
  const keys = sessionKeys(scope);
  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_SESSIONS_VIEW);
  const canViewAll = usePermission(ACADEMY_PERMISSIONS.ACADEMY_SESSIONS_VIEW_ALL);
  const canCreate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_SESSIONS_CREATE);
  const canUpdate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_SESSIONS_UPDATE);
  const canCancel = usePermission(ACADEMY_PERMISSIONS.ACADEMY_SESSIONS_CANCEL);
  const canSeeGroups = usePermission(ACADEMY_PERMISSIONS.ACADEMY_GROUPS_VIEW);
  const [input, setInput] = useState<FilterInput>(() => ({
    ...defaultFilters,
    group: initialGroupId || "",
  }));
  const [filters, setFilters] = useState<FilterInput>(() => ({
    ...defaultFilters,
    group: initialGroupId || "",
  }));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | undefined>(undefined);
  const [filterError, setFilterError] = useState<SessionCopyKey | null>(null);
  const [created, setCreated] = useState<TrainingSession | null>(null);

  const handleSortChange = (column: string, direction: "asc" | "desc") => {
    setSortBy(column);
    setSortDirection(direction);
    setPage(1);
  };

  const query = useQuery({
    queryKey: [...keys.list, filters, page, pageSize, sortBy, sortDirection],
    enabled: Boolean(canView && tenantId),
    retry: false,
    queryFn: ({ signal }) =>
      sessionsRepository.list(
        {
          page,
          pageSize,
          fromUtc: filters.from ? startOfUtcDay(filters.from).toISOString() : undefined,
          toUtc: filters.through ? afterUtcDay(filters.through) : undefined,
          groupId: filters.group || undefined,
          status: filters.status || undefined,
          ...(sortBy ? { sortBy, sortDirection: sortDirection ?? "asc" } : {}),
        },
        signal,
      ),
  });
  const groups = useQuery({
    queryKey: [...keys.groups, "all"],
    queryFn: () => groupsRepository.getGroups(),
    enabled: Boolean(canView && canSeeGroups && tenantId),
    retry: false,
  });

  function applyFilters(nextInput?: FilterInput) {
    const candidate = nextInput ?? input;
    if (candidate.from && candidate.through && candidate.from > candidate.through) {
      setFilterError("invalidDates");
      return;
    }
    setFilterError(null);
    setPage(1);
    setInput(candidate);
    setFilters(candidate);
  }

  function setFilter<K extends keyof FilterInput>(
    key: K,
    value: FilterInput[K],
    applyImmediately = false,
  ) {
    const next = { ...input, [key]: value };
    setInput(next);
    if (applyImmediately) {
      applyFilters(next);
    }
  }

  function clearFilters() {
    setInput(defaultFilters);
    setFilters(defaultFilters);
    setPage(1);
    setFilterError(null);
  }

  function sessionCreated(session: TrainingSession) {
    clearFilters();
    setCreated(session);
  }

  return {
    query,
    groups,
    canView,
    canViewAll,
    canCreate,
    canUpdate,
    canCancel,
    canSeeGroups,
    tenantId,
    input,
    setInput,
    filters,
    setFilter,
    filterError,
    applyFilters,
    clearFilters,
    page,
    setPage,
    pageSize,
    sortBy,
    sortDirection,
    handleSortChange,
    setPageSize: (next: number) => {
      setPage(1);
      setPageSize(Math.min(100, Math.max(1, next)));
    },
    filtered: Object.values(filters).some(Boolean),
    created,
    sessionCreated,
  };
}

/**
 * ViewModel for single training session details and lifecycle actions.
 */
export function useSessionDetailViewModel(id: string) {
  const { sessionsRepository } = useAcademyServiceLocator();
  const scope = useSessionScope();
  const [tenantId] = scope;
  const keys = sessionKeys(scope);
  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_SESSIONS_VIEW);
  const canUpdate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_SESSIONS_UPDATE);
  const canCancel = usePermission(ACADEMY_PERMISSIONS.ACADEMY_SESSIONS_CANCEL);
  const [notice, setNotice] = useState<SessionCopyKey | null>(null);
  const query = useQuery({
    queryKey: keys.detail(id),
    queryFn: ({ signal }) => sessionsRepository.get(id, signal),
    enabled: Boolean(canView && tenantId && id),
    retry: false,
  });

  return { query, canView, canUpdate, canCancel, notice, setNotice };
}

export function useSaveSession(initial?: TrainingSession) {
  const { sessionsRepository } = useAcademyServiceLocator();
  const queryClient = useQueryClient();
  const keys = sessionKeys(useSessionScope());
  const toast = useEnhancedToast();
  const { copy } = useSessionsCopy();
  return useMutation({
    mutationFn: (schedule: SessionSchedule) =>
      initial
        ? sessionsRepository.reschedule(initial.id, initial.version, schedule)
        : sessionsRepository.create(schedule),
    onSuccess: (saved) => {
      queryClient.setQueryData(keys.detail(saved.id), saved);
      void queryClient.invalidateQueries({ queryKey: keys.list, exact: false, refetchType: "all" });
      toast.success(copy(initial ? "rescheduled" : "created"));
    },
    onError: (err) => {
      toast.error(copy(sessionErrorKey(err, initial ? "update" : "create")));
    },
  });
}

export function useTransitionSession(initial: TrainingSession, action: SessionAction) {
  const { sessionsRepository } = useAcademyServiceLocator();
  const queryClient = useQueryClient();
  const keys = sessionKeys(useSessionScope());
  const toast = useEnhancedToast();
  const { copy } = useSessionsCopy();
  const successKeyMap: Record<SessionAction, SessionCopyKey> = {
    start: "started",
    complete: "completed",
    cancel: "cancelled",
  };
  return useMutation({
    mutationFn: (reason?: string) =>
      sessionsRepository.transition(initial.id, action, initial.version, reason),
    onSuccess: (saved) => {
      queryClient.setQueryData(keys.detail(saved.id), saved);
      void queryClient.invalidateQueries({ queryKey: keys.list, exact: false, refetchType: "all" });
      toast.success(copy(successKeyMap[action]));
    },
    onError: (err) => {
      toast.error(copy(sessionErrorKey(err, "transition")));
    },
  });
}

export function sessionErrorKey(
  error: unknown,
  operation: "read" | "create" | "update" | "transition",
): SessionCopyKey {
  if (error instanceof SessionRequestError) {
    if (error.kind === "conflict" && operation === "create") return "createConflict";
    if (error.kind === "invalid" && operation === "transition") return "invalidAction";
    if (error.kind !== "unavailable") return error.kind;
  }
  return operation === "read" ? "unavailable" : "saveFailed";
}
