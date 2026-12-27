"use client";

import { useCrmWorkflowsStore, buildCrmWorkflowActorContext } from "@modules/crm/types";
import type { CrmScopedRoleDefinition } from "@modules/crm/shared";
import type {
  CrmOpportunity,
  CrmOpportunityApprovalDecision,
  DealContactRole,
  AddDealContactRoleInput,
  PipelineStageConfig,
} from "../../domain/entities/OpportunityEntity";

/** Minimal account repository interface required for contact option lookups. */
export interface OpportunityContactAccountLookupRepo {
  getAccounts?: (params: { page: number; pageSize: number; search?: string }) => Promise<{
    items?: Array<{
      id: string;
      canonicalContactId?: string | null;
      contactLegalNameEn?: string | null;
      commercialTierCode?: string | null;
    }>;
  }>;
  lookupCandidateContacts?: (
    search?: string,
  ) => Promise<Array<{ canonicalContactId: string; legalNameEn?: string | null; canonicalContactKind?: string | null }>>;
}

/** Looks up CRM accounts and candidate contacts for opportunity linkage selectors. */
export async function lookupOpportunityContactOptions(
  accountRepository: OpportunityContactAccountLookupRepo | undefined,
  searchQuery?: string,
): Promise<
  Array<{
    canonicalContactId: string;
    accountId?: string;
    label: string;
    subtitle?: string;
  }>
> {
  try {
    const options: Array<{
      canonicalContactId: string;
      accountId?: string;
      label: string;
      subtitle?: string;
    }> = [];
    const seenContactIds = new Set<string>();

    if (accountRepository?.getAccounts) {
      const accRes = await accountRepository
        .getAccounts({
          page: 1,
          pageSize: 50,
          search: searchQuery?.trim() || undefined,
        })
        .catch(() => ({ items: [] }));
      for (const acc of accRes?.items ?? []) {
        if (acc.canonicalContactId && !seenContactIds.has(acc.canonicalContactId)) {
          seenContactIds.add(acc.canonicalContactId);
          options.push({
            canonicalContactId: acc.canonicalContactId,
            accountId: acc.id,
            label: acc.contactLegalNameEn || acc.commercialTierCode || acc.id,
            subtitle: acc.commercialTierCode
              ? `Account • ${acc.commercialTierCode}`
              : "CRM Account",
          });
        }
      }
    }

    if (accountRepository?.lookupCandidateContacts) {
      const candidates = await accountRepository
        .lookupCandidateContacts(searchQuery?.trim() || undefined)
        .catch(() => []);
      for (const p of candidates ?? []) {
        if (p.canonicalContactId && !seenContactIds.has(p.canonicalContactId)) {
          seenContactIds.add(p.canonicalContactId);
          options.push({
            canonicalContactId: p.canonicalContactId,
            accountId: undefined,
            label: p.legalNameEn || p.canonicalContactId,
            subtitle:
              p.canonicalContactKind === "Organization"
                ? "Company / Organization"
                : p.canonicalContactKind === "Person"
                  ? "Individual Contact"
                  : "Customer Record",
          });
        }
      }
    }

    return options;
  } catch {
    return [];
  }
}

/**
 * Evaluates whether an optimistic Kanban card move can proceed instantly, is blocked,
 * or requires opening the dynamic workflow transition screen.
 */
export function evaluateOptimisticDealStageMove(
  opportunity: CrmOpportunity,
  targetStageKey: string,
  effectivePipelineStages: PipelineStageConfig[],
  _overrideReason?: string,
  actorOptions?: {
    crmRoles?: readonly CrmScopedRoleDefinition[];
    approvals?: readonly CrmOpportunityApprovalDecision[];
    locale?: "en" | "ar";
  },
): {
  status: "allowed" | "blocked" | "needs_modal" | "close_won" | "close_lost";
  errorReason?: string;
} {
  void effectivePipelineStages;
  const wfStore = useCrmWorkflowsStore.getState();
  const oppExtras = opportunity as unknown as {
    solutionFitConfirmed?: boolean;
    primaryContactRole?: string | null;
    customFields?: Record<string, unknown>;
  };
  const actorCtx = buildCrmWorkflowActorContext({
    crmRoles: actorOptions?.crmRoles,
    approvals: actorOptions?.approvals,
    ownerUserId: opportunity.ownerUserId,
    fromStageKey: opportunity.stageKey,
    toStageKey: targetStageKey,
    estimatedAmount: opportunity.estimatedAmount,
    currencyCode: opportunity.currencyCode,
    locale: actorOptions?.locale,
  });
  const evalResult = wfStore.evaluateTransition("deal", opportunity.stageKey, targetStageKey, {
    ...actorCtx,
    hasVerifiedContact: Boolean(opportunity.canonicalContactId || opportunity.accountId),
    canonicalContactId: opportunity.canonicalContactId || opportunity.accountId || null,
    estimatedAmount: opportunity.estimatedAmount ?? null,
    targetCloseDate: opportunity.targetCloseDate ?? null,
    lossReasonCode: opportunity.lossReasonCode ?? null,
    solutionFitConfirmed: Boolean(oppExtras.solutionFitConfirmed),
    primaryContactRole: oppExtras.primaryContactRole ?? null,
    contactRoles: oppExtras.primaryContactRole ? [oppExtras.primaryContactRole] : undefined,
    fields: oppExtras.customFields,
  });

  if (!evalResult.allowed) {
    return {
      status: "blocked",
      errorReason:
        evalResult.reason ||
        "Transition between these stages is restricted in the active workflow.",
    };
  }

  if (evalResult.status === "allowed_instant") {
    return { status: "allowed" };
  }

  return { status: "needs_modal" };
}

/** Builds the GenericCrudView-compatible pagination descriptor for opportunities. */
export function buildOpportunitiesPagination(
  page: number,
  pageSize: number,
  totalCount: number,
  onPageChange: (nextPage: number) => void,
  onPageSizeChange: (nextSize: number) => void,
) {
  const safePage = page || 1;
  const safeSize = pageSize || 20;
  const pagesCount = Math.max(1, Math.ceil(totalCount / safeSize));
  return {
    page: safePage,
    currentPage: safePage,
    pageSize: safeSize,
    itemsCount: totalCount,
    pagesCount,
    totalCount,
    totalPages: pagesCount,
    hasNextPage: safePage * safeSize < totalCount,
    hasPreviousPage: safePage > 1,
    onPageChange,
    onPageSizeChange,
  };
}

/** Persists a deal stakeholder role via injected repository. */
export async function persistOpportunityContactRole(
  repo:
    | { addContactRole?: (input: AddDealContactRoleInput) => Promise<DealContactRole> }
    | undefined,
  opportunityId: string,
  input: {
    canonicalContactId: string;
    contactName: string;
    stakeholderRole: DealContactRole["stakeholderRole"];
    isPrimary: boolean;
    influenceNotes?: string;
  },
): Promise<{ normalizedRole: DealContactRole } | null> {
  if (typeof repo?.addContactRole !== "function") return null;
  const created = await repo.addContactRole({
    opportunityId,
    canonicalContactId: input.canonicalContactId,
    contactName: input.contactName,
    stakeholderRole: input.stakeholderRole,
    isPrimary: input.isPrimary,
    influenceNotes: input.influenceNotes,
  });
  const normalizedRole: DealContactRole = {
    ...created,
    id: created?.id || `role-${Date.now()}`,
    opportunityId,
    canonicalContactId: created?.canonicalContactId || input.canonicalContactId,
    contactName: created?.contactName || input.contactName,
    stakeholderRole: created?.stakeholderRole || input.stakeholderRole,
    isPrimary: created?.isPrimary ?? input.isPrimary,
    influenceNotes: created?.influenceNotes ?? input.influenceNotes ?? null,
    createdAtUtc: created?.createdAtUtc ?? new Date().toISOString(),
  };
  return { normalizedRole };
}
