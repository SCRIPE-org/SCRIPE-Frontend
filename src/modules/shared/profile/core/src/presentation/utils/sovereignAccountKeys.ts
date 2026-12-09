/**
 * sovereignAccountKeys
 *
 * Centralized TanStack Query cache keys for all Sovereign Account Console slices.
 */
import type { SovereignActivityQuery } from "../../domain/entities/SovereignAccountEntities";

function withScope<const T extends readonly unknown[]>(
  parts: T,
  tenantScope?: string | null,
) {
  return tenantScope !== undefined
    ? ([...parts, tenantScope ?? "platform"] as const)
    : parts;
}

/**
 * Hierarchical query key factory for Sovereign Account Console queries.
 */
export const sovereignAccountKeys = {
  all: ["sovereign-account"] as const,
  context: (tenantScope?: string | null) =>
    withScope([...sovereignAccountKeys.all, "context"] as const, tenantScope),
  dossier: (tenantScope?: string | null) =>
    withScope([...sovereignAccountKeys.all, "dossier"] as const, tenantScope),
  security: (tenantScope?: string | null) =>
    withScope([...sovereignAccountKeys.all, "security"] as const, tenantScope),
  sessions: (tenantScope?: string | null) =>
    withScope([...sovereignAccountKeys.all, "sessions"] as const, tenantScope),
  governance: (tenantScope?: string | null) =>
    withScope([...sovereignAccountKeys.all, "governance"] as const, tenantScope),
  activity: (q?: SovereignActivityQuery, tenantScope?: string | null) =>
    q
      ? withScope([...sovereignAccountKeys.all, "activity", q] as const, tenantScope)
      : withScope([...sovereignAccountKeys.all, "activity"] as const, tenantScope),
  colleagues: (q: string, tenantScope?: string | null) =>
    withScope([...sovereignAccountKeys.all, "colleagues", q] as const, tenantScope),
  preferences: (tenantScope?: string | null) =>
    withScope([...sovereignAccountKeys.all, "preferences"] as const, tenantScope),
  notifications: (tenantScope?: string | null) =>
    withScope([...sovereignAccountKeys.all, "notifications"] as const, tenantScope),
  plan: (tenantScope?: string | null) =>
    withScope([...sovereignAccountKeys.all, "plan"] as const, tenantScope),
  integrations: (tenantScope?: string | null) =>
    withScope([...sovereignAccountKeys.all, "integrations"] as const, tenantScope),
};
