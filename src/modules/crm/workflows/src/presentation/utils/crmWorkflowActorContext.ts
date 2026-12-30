"use client";

import { hasPlatformSuperUserAccess } from "@core/common/types/permissions";
import { useAppStore } from "@core/store/useAppStore";
import type { CrmScopedRoleDefinition } from "@modules/crm/shared";
import type { RecordTransitionContext } from "../../domain/constants/crmWorkflowTransitionContext";

/** Minimal persisted approval decision shape used by workflow actor-context resolution. */
export interface CrmWorkflowApprovalDecisionLike {
  readonly fromStageKey: string;
  readonly toStageKey: string;
  readonly roleKey: string;
  readonly status: string;
  readonly amountSnapshot?: number | null;
  readonly currencyCode?: string | null;
  readonly decidedAtUtc?: string | null;
}

/** Input options for resolving live actor authorization and approval context. */
export interface BuildCrmWorkflowActorContextOptions {
  readonly crmRoles?: readonly CrmScopedRoleDefinition[];
  readonly ownerUserId?: string | null;
  readonly approvals?: readonly CrmWorkflowApprovalDecisionLike[];
  readonly fromStageKey?: string;
  readonly toStageKey?: string;
  readonly estimatedAmount?: number | null;
  readonly currencyCode?: string | null;
  readonly locale?: "en" | "ar";
}

function normalizeStageKey(value?: string | null): string {
  return (value ?? "").trim().toLowerCase();
}

/**
 * Resolves valid persisted approval role keys for a specific `(fromStageKey -> toStageKey)`
 * transition, invalidating stale approvals whose commercial amount/currency snapshot no longer
 * matches the active opportunity terms (mirroring backend payload-hash binding).
 */
export function resolveValidApprovedRoles(
  approvals: readonly CrmWorkflowApprovalDecisionLike[] | undefined,
  fromStageKey: string,
  toStageKey: string,
  estimatedAmount?: number | null,
  currencyCode?: string | null,
): string[] {
  if (!approvals || approvals.length === 0) return [];

  const normFrom = normalizeStageKey(fromStageKey);
  const normTo = normalizeStageKey(toStageKey);
  const latestByRole = new Map<string, CrmWorkflowApprovalDecisionLike>();

  for (const decision of approvals) {
    if (!decision.roleKey?.trim()) continue;
    if (
      normalizeStageKey(decision.fromStageKey) !== normFrom ||
      normalizeStageKey(decision.toStageKey) !== normTo
    ) {
      continue;
    }

    const roleKeyNorm = decision.roleKey.trim().toLowerCase();
    const prev = latestByRole.get(roleKeyNorm);
    const prevTs = prev?.decidedAtUtc ? Date.parse(prev.decidedAtUtc) : 0;
    const currTs = decision.decidedAtUtc ? Date.parse(decision.decidedAtUtc) : 0;
    if (!prev || currTs >= prevTs) {
      latestByRole.set(roleKeyNorm, decision);
    }
  }

  const validRoles: string[] = [];
  for (const decision of latestByRole.values()) {
    if (decision.status?.trim().toLowerCase() !== "approved") continue;

    if (
      estimatedAmount !== undefined &&
      estimatedAmount !== null &&
      decision.amountSnapshot !== undefined &&
      decision.amountSnapshot !== null &&
      Math.abs(Number(decision.amountSnapshot) - Number(estimatedAmount)) > 0.005
    ) {
      continue;
    }

    if (
      currencyCode &&
      decision.currencyCode &&
      decision.currencyCode.trim().toUpperCase() !== currencyCode.trim().toUpperCase()
    ) {
      continue;
    }

    validRoles.push(decision.roleKey.trim());
  }

  return validRoles;
}

/**
 * Resolves the caller's effective workflow roles (`Identity` roles + tenant `pipe_role:*`
 * memberships) mirroring backend `CrmWorkflowPrincipalResolver.ResolveCallerWorkflowRoles`.
 */
export function resolveCallerEffectiveWorkflowRoles(
  identityRoles: readonly string[],
  permissions: readonly string[],
  callerLogins: readonly string[],
  crmRoles?: readonly CrmScopedRoleDefinition[],
  callerId?: string,
): string[] {
  const effective = new Set<string>(identityRoles.map((r) => r.trim()).filter(Boolean));
  if (!crmRoles || crmRoles.length === 0) return Array.from(effective);

  const lowerIdentityRoles = new Set(Array.from(effective).map((r) => r.toLowerCase()));
  const lowerIdentifiers = new Set(
    callerLogins.map((id) => id.trim().toLowerCase()).filter(Boolean),
  );
  const lowerPerms = new Set(permissions.map((p) => p.trim().toLowerCase()).filter(Boolean));
  const hasWildcard = lowerPerms.has("*");

  for (const def of crmRoles) {
    if (!def.key?.trim()) continue;
    const keyLower = def.key.trim().toLowerCase();
    if (lowerIdentityRoles.has(keyLower)) {
      effective.add(def.key.trim());
      continue;
    }

    const extraDef = def as CrmScopedRoleDefinition & {
      memberUserIds?: string[];
      identityRoleCodes?: string[];
      memberTeamIds?: string[];
    };
    const memberNames = (def.memberNames ?? []).map((m) => m.trim().toLowerCase()).filter(Boolean);
    const memberUserIds = (extraDef.memberUserIds ?? [])
      .map((m) => m.trim().toLowerCase())
      .filter(Boolean);
    const identityRoleCodes = (extraDef.identityRoleCodes ?? [])
      .map((m) => m.trim().toLowerCase())
      .filter(Boolean);

    const hasExplicitConfig =
      memberNames.length > 0 || memberUserIds.length > 0 || identityRoleCodes.length > 0 || !!extraDef.memberTeamIds?.length;

    if (hasExplicitConfig) {
      const matchedById = !!callerId && memberUserIds.includes(callerId.trim().toLowerCase());
      const matchedByRole = identityRoleCodes.some((code) => lowerIdentityRoles.has(code));
      const matchedByName = memberNames.some(
        (entry) => lowerIdentifiers.has(entry) || lowerIdentityRoles.has(entry),
      );
      if (matchedById || matchedByRole || matchedByName) {
        effective.add(def.key.trim());
      }
      continue;
    }

    const reqPerms = (def.permissions ?? []).map((p) => p.trim().toLowerCase()).filter(Boolean);
    if (reqPerms.length > 0 && reqPerms.every((p) => hasWildcard || lowerPerms.has(p))) {
      effective.add(def.key.trim());
    }
  }

  return Array.from(effective);
}

/**
 * Builds the authenticated actor authorization & approval slice of `RecordTransitionContext`
 * from `useAppStore`, tenant CRM scoped roles (`pipe_role:*`), and persisted approval decisions.
 */
export function buildCrmWorkflowActorContext(
  options?: BuildCrmWorkflowActorContextOptions,
): Partial<RecordTransitionContext> {
  const state = useAppStore.getState();
  const user = state.user;
  // An omitted permission/role list skips workflow restrictions in the transition engine.
  const ctx: Partial<RecordTransitionContext> = { permissions: [], userRoles: [] };
  if (options?.locale) ctx.locale = options.locale;
  if (options?.ownerUserId !== undefined) ctx.ownerUserId = options.ownerUserId;

  if (
    state.isAuthenticated &&
    !state.isAuthTransitioning &&
    state.principalType === "user" &&
    user?.isOperationalUser === true &&
    user.id?.trim()
  ) {
    const permissions = Array.isArray(state.permissions) ? state.permissions : [];
    const roles = Array.isArray(state.roles) ? state.roles : [];
    const identityRoles = roles.flatMap((role) =>
      typeof role?.roleCode === "string" ? [role.roleCode] : [],
    );
    const effectivePermissions =
      hasPlatformSuperUserAccess(user) && !permissions.includes("*")
        ? [...permissions, "*"]
        : [...permissions];

    ctx.actorUserId = user.id;
    ctx.permissions = effectivePermissions;
    ctx.userRoles = resolveCallerEffectiveWorkflowRoles(
      identityRoles,
      effectivePermissions,
      [user.username ?? ""],
      options?.crmRoles,
      user.id,
    );
  }

  if (options?.approvals !== undefined && options.fromStageKey && options.toStageKey) {
    const approvedByRoles = resolveValidApprovedRoles(
      options.approvals,
      options.fromStageKey,
      options.toStageKey,
      options.estimatedAmount,
      options.currencyCode,
    );
    ctx.approvedByRoles = approvedByRoles;
    ctx.hasManagerApproval = approvedByRoles.length > 0;
  }

  return ctx;
}
