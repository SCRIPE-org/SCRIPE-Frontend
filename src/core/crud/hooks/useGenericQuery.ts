/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import {
  UNRESOLVED_SCOPE_SEGMENT,
  keepPreviousDataWithinScope,
  runWithContextEpochFence,
  useEffectiveQueryScope,
} from "@core/cache";
import { PaginatedResult } from "../types";

export function useGenericQuery<T, TParams = any>(
  key: any[],
  fetcher: (params: TParams) => Promise<PaginatedResult<T>>,
  params: TParams,
  enabled: boolean = true,
  options?: Omit<UseQueryOptions<PaginatedResult<T>>, "queryKey" | "queryFn">,
) {
  const scopeState = useEffectiveQueryScope();
  const hasExtendedScope = Boolean(
    scopeState.scope?.actorId ||
    scopeState.scope?.orgScope ||
    scopeState.scope?.isImpersonating ||
    (scopeState.scope?.permissionFingerprint && scopeState.scope.permissionFingerprint !== "0"),
  );
  const tenantScope = scopeState.tenantSegment;
  const scopeToken = hasExtendedScope ? scopeState.scopeKey : tenantScope;
  const scopedQueryKey = hasExtendedScope
    ? [...key, "__tenant", tenantScope, "__scope", scopeState.scopeKey, params]
    : [...key, "__tenant", tenantScope, params];
  const capturedEpoch = scopeState.epoch;
  const { enabled: optionEnabled, ...restOptions } = options ?? {};

  return useQuery({
    queryKey: scopedQueryKey,
    queryFn: ({ signal }) => runWithContextEpochFence(capturedEpoch, () => fetcher(params), signal),
    placeholderData: keepPreviousDataWithinScope<PaginatedResult<T>>(scopeToken),
    ...restOptions,
    enabled:
      enabled &&
      scopeState.isReady &&
      scopeState.tenantSegment !== UNRESOLVED_SCOPE_SEGMENT &&
      optionEnabled !== false,
  });
}
