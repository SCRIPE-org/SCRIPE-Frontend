/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import {
  ContextScopeStaleError,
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
  const isScopeReady = scopeState.isReady && scopeState.tenantSegment !== UNRESOLVED_SCOPE_SEGMENT;
  const { enabled: optionEnabled, ...restOptions } = options ?? {};
  const baseEnabled = enabled && isScopeReady;
  const resolvedEnabled: UseQueryOptions<PaginatedResult<T>>["enabled"] =
    typeof optionEnabled === "function"
      ? (query) => baseEnabled && Boolean(optionEnabled(query))
      : baseEnabled && optionEnabled !== false;

  return useQuery({
    queryKey: scopedQueryKey,
    queryFn: ({ signal }) => {
      if (!isScopeReady) {
        throw new ContextScopeStaleError("Query blocked while security scope is unresolved");
      }
      return runWithContextEpochFence(capturedEpoch, () => fetcher(params), signal);
    },
    placeholderData: keepPreviousDataWithinScope<PaginatedResult<T>>(scopeToken),
    ...restOptions,
    enabled: resolvedEnabled,
  });
}
