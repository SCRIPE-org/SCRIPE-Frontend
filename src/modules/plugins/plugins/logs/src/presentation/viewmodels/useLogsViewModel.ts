"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { pluginsContainer } from "@modules/plugins/di";

const PAGE_SIZE = 20;

/**
 * React hook/ViewModel orchestrating state and data flows for logs view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useLogsViewModel(installationId: string) {
  const { logsRepository } = pluginsContainer;
  const { tenantScope, isScopeReady } = useModuleQueryScope();
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const handleSortChange = useCallback((column: string, direction: "asc" | "desc") => {
    setSortBy(column);
    setSortDirection(direction);
    setPage(1);
  }, []);

  const logs = useQuery({
    queryKey: ["plugins", "logs", installationId, page, sortBy ?? "", sortDirection, tenantScope],
    queryFn: () =>
      logsRepository.getLogs(
        installationId,
        page,
        PAGE_SIZE,
        sortBy,
        sortBy ? sortDirection : undefined,
      ),
    enabled: isScopeReady && !!installationId,
    staleTime: 30_000,
  });

  const sortedItems = useMemo(() => {
    const raw = logs.data?.items ?? [];
    if (!sortBy) return raw;
    const factor = sortDirection === "asc" ? 1 : -1;
    return [...raw].sort((a, b) => {
      switch (sortBy) {
        case "isSuccess":
          return (Number(a.isSuccess) - Number(b.isSuccess)) * factor;
        case "endpoint":
          return a.endpoint.localeCompare(b.endpoint) * factor;
        case "durationMs":
          return (a.durationMs - b.durationMs) * factor;
        case "executedAt":
          return (new Date(a.executedAt).getTime() - new Date(b.executedAt).getTime()) * factor;
        default:
          return 0;
      }
    });
  }, [logs.data?.items, sortBy, sortDirection]);

  return {
    logs: sortedItems,
    totalCount: logs.data?.totalCount ?? 0,
    page,
    pageSize: PAGE_SIZE,
    totalPages: Math.ceil((logs.data?.totalCount ?? 0) / PAGE_SIZE),
    isLoading: logs.isLoading,
    isError: logs.isError,
    refetch: logs.refetch,
    goToPage: setPage,
    sortBy,
    sortDirection,
    handleSortChange,
  };
}
