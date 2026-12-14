/**
 * Canonical Unified Query UI-State Contract (`@core/query`)
 *
 * Exposes the framework-thin UX-DEC-02 10-state semantic query contract,
 * scope-safe placeholder helper, and React hook adapter for SCRIPE views and viewmodels.
 */

/** Re-exported canonical semantic query state constants and contracts. */
export { SEMANTIC_QUERY_UI_STATES } from "./queryUiStateTypes";

/** Re-exported semantic query UI-state TypeScript contracts. */
export type {
  QueryUiStateSource,
  ResolveQueryUiStateInput,
  ResolvedQueryUiState,
  SemanticQueryUiState,
  UseQueryUiStateOptions,
} from "./queryUiStateTypes";

/** Re-exported pure query state resolver, forbidden error detector, and scope helpers. */
export {
  defaultIsQueryPayloadEmpty,
  doesQueryKeyIdentifyScope,
  isQueryForbiddenError,
  keepPreviousDataWithinScope,
  resolveQueryUiState,
} from "./resolveQueryUiState";

/** Re-exported React hook adapter for UX-DEC-02 query state resolution. */
export { useQueryUiState } from "./useQueryUiState";
