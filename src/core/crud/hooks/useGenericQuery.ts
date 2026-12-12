/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery, UseQueryOptions, keepPreviousData } from "@tanstack/react-query";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { PaginatedResult } from "../types";

export function useGenericQuery<T, TParams = any>(
  key: any[],
  fetcher: (params: TParams) => Promise<PaginatedResult<T>>,
  params: TParams,
  enabled: boolean = true,
  options?: Omit<UseQueryOptions<PaginatedResult<T>>, "queryKey" | "queryFn">,
) {
  const tenantId = useCurrentTenantId();
  return useQuery({
    queryKey: [...key, "__tenant", tenantId ?? "host", params],
    queryFn: () => fetcher(params),
    enabled,
    placeholderData: keepPreviousData,
    ...options,
  });
}
