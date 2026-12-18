export {
  ContextScopeStaleError,
  getContextCacheEpoch,
  advanceContextCacheEpoch,
  subscribeContextCacheEpoch,
  isContextEpochStale,
  throwIfContextEpochStale,
  runWithContextEpochFence,
} from "./context-epoch-fence";

export {
  UNRESOLVED_SCOPE_SEGMENT,
  computePermissionFingerprint,
  formatEffectiveScopeKey,
  resolveEffectiveQueryScope,
  useEffectiveQueryScope,
  keepPreviousDataWithinScope,
  type EffectiveQueryScope,
  type EffectiveQueryScopeState,
  type EffectiveQueryScopeOptions,
} from "./effective-query-scope";

export {
  ensureContextCacheIsolation,
  performUnifiedContextPurge,
  type ContextPurgeReason,
  type UnifiedContextPurgeOptions,
} from "./context-cache-orchestrator";

export { useModuleQueryScope, type ModuleQueryScopeState } from "./use-module-query-scope";
