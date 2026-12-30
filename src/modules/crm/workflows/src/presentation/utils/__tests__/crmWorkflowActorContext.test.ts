import { beforeEach, describe, expect, it } from "vitest";
import { useAppStore } from "@core/store/useAppStore";
import {
  buildCrmWorkflowActorContext,
  resolveCallerEffectiveWorkflowRoles,
  resolveValidApprovedRoles,
} from "../crmWorkflowActorContext";
import { evaluateWorkflowTransition } from "../../../domain/constants/crmWorkflowEngine";
import type { CrmWorkflowDefinition } from "../../../domain/constants/crmWorkflowRuleCatalogAndEval";
import type { CrmScopedRoleDefinition } from "@modules/crm/shared";

const sampleWorkflow: CrmWorkflowDefinition = {
  id: "wf-test-1",
  code: "test-pipe",
  entityType: "deal",
  nameEn: "Enterprise Commercial Pipeline",
  nameAr: "مسار مبيعات المؤسسات",
  descriptionEn: "Test pipeline",
  descriptionAr: "مسار اختبار",
  version: 1,
  isActive: true,
  updatedAtUtc: "2026-12-10T00:00:00Z",
  stages: [
    {
      stageKey: "proposal",
      sortOrder: 1,
      category: "in_progress",
      labelEn: "Proposal",
      labelAr: "عرض السعر",
      winProbabilityPercent: 60,
      requiredExitFields: [],
    },
    {
      stageKey: "negotiation",
      sortOrder: 2,
      category: "in_progress",
      labelEn: "Negotiation",
      labelAr: "التفاوض",
      winProbabilityPercent: 80,
      requiredExitFields: [],
    },
  ],
  transitions: [
    {
      id: "tr-prop-neg",
      fromStageKey: "proposal",
      fromStageKeys: ["proposal"],
      toStageKey: "negotiation",
      direction: "forward",
      nameEn: "Advance to Negotiation",
      nameAr: "الانتقال إلى التفاوض",
      rules: {
        allowRollback: true,
        requireVerifiedContact: false,
        requireEstimatedAmount: false,
        requireEstimatedAmountPositive: false,
        requireTargetCloseDate: false,
        promptForComment: false,
        triggerDealConversion: false,
        requiredPermission: null,
        blockIfLinkedDealProgressed: false,
        autoCreateWorkTask: false,
        requiredFieldKeys: [],
        promptFields: [],
      },
      catalogRules: [
        {
          id: "r-role",
          category: "restrict",
          ruleTypeKey: "restrict.roles_permissions",
          titleEn: "Restrict to Deal Desk",
          titleAr: "مقتصر على مكتب الصفقات",
          config: { principals: "pipe_role:deal_desk", quorum: "any" },
        },
        {
          id: "r-apr",
          category: "restrict",
          ruleTypeKey: "restrict.approval_required",
          titleEn: "Require Unanimous Approval",
          titleAr: "يتطلب موافقة جماعية",
          config: {
            principals: "pipe_role:sales_manager,pipe_role:finance_controller",
            quorum: "all",
          },
        },
      ],
    },
  ],
};

const sampleCrmRoles: CrmScopedRoleDefinition[] = [
  {
    id: "role-dd",
    key: "pipe_role:deal_desk",
    nameEn: "Deal Desk",
    nameAr: "مكتب الصفقات",
    descriptionEn: "Deal desk",
    descriptionAr: "مكتب الصفقات",
    memberNames: ["dealdesk@club.org"],
    permissions: ["crm.opportunities.stage"],
  },
  {
    id: "role-queue",
    key: "pipe_role:queue_reviewer",
    nameEn: "Queue Reviewer",
    nameAr: "مراجع الطابور",
    descriptionEn: "Permission fallback",
    descriptionAr: "مراجع",
    memberNames: [],
    permissions: ["crm.approvals.decide"],
  },
];

describe("crmWorkflowActorContext & quorum enforcement", () => {
  beforeEach(() => {
    useAppStore.setState({
      user: null,
      principalType: null,
      isAuthTransitioning: false,
      permissions: [],
      roles: [],
      isAuthenticated: false,
    });
  });

  it.each(["customer_account", null] as const)("rejects a %s principal even with stale grants", (principalType) => {
    useAppStore.setState({
      principalType,
      isAuthenticated: true,
      user: { id: "c", username: "dealdesk@club.org", isSuperUser: true } as never,
      permissions: ["*"],
      roles: [{ roleCode: "SalesRep" }] as never,
    });
    const actor = buildCrmWorkflowActorContext({ crmRoles: sampleCrmRoles });
    expect(actor.permissions).toEqual([]);
    expect(actor.userRoles).toEqual([]);
    expect(actor.actorUserId).toBeUndefined();
  });

  it("uses scoped role codes and the login instead of mutable display attributes", () => {
    useAppStore.setState({
      principalType: "user",
      isAuthenticated: true,
      user: {
        id: "u",
        username: "seller",
        email: "dealdesk@club.org",
        fullName: "dealdesk@club.org",
        tenantId: "club",
        isSuperUser: true,
        isOperationalUser: true,
      } as never,
      permissions: ["crm.opportunities.stage"],
      roles: [{ roleCode: "SalesRep", roleName: "DealDesk" }] as never,
    });
    const actor = buildCrmWorkflowActorContext({ crmRoles: sampleCrmRoles });
    expect(actor.permissions).toEqual(["crm.opportunities.stage"]);
    expect(actor.userRoles).toEqual(["SalesRep"]);
    expect(actor.actorUserId).toBe("u");
  });

  it("resolves pipe_role memberships by memberNames and permission fallback", () => {
    const matched = resolveCallerEffectiveWorkflowRoles(
      ["SalesRep"],
      ["crm.approvals.decide"],
      ["dealdesk@club.org"],
      sampleCrmRoles,
    );
    expect(matched).toContain("SalesRep");
    expect(matched).toContain("pipe_role:deal_desk");
    expect(matched).toContain("pipe_role:queue_reviewer");

    const excluded = resolveCallerEffectiveWorkflowRoles(
      ["SalesRep"],
      ["crm.opportunities.stage"],
      ["other.rep@club.org"],
      sampleCrmRoles,
    );
    expect(excluded).not.toContain("pipe_role:deal_desk");
    expect(excluded).not.toContain("pipe_role:queue_reviewer");
  });

  it("invalidates stale persisted approvals when deal amount or currency changes", () => {
    const valid = resolveValidApprovedRoles(
      [
        {
          fromStageKey: "proposal",
          toStageKey: "negotiation",
          roleKey: "pipe_role:sales_manager",
          status: "Approved",
          amountSnapshot: 120000,
          currencyCode: "SAR",
          decidedAtUtc: "2026-12-10T08:00:00Z",
        },
      ],
      "proposal",
      "negotiation",
      120000,
      "SAR",
    );
    expect(valid).toEqual(["pipe_role:sales_manager"]);

    const staleAmount = resolveValidApprovedRoles(
      [
        {
          fromStageKey: "proposal",
          toStageKey: "negotiation",
          roleKey: "pipe_role:sales_manager",
          status: "Approved",
          amountSnapshot: 120000,
          currencyCode: "SAR",
          decidedAtUtc: "2026-12-10T08:00:00Z",
        },
      ],
      "proposal",
      "negotiation",
      250000,
      "SAR",
    );
    expect(staleAmount).toEqual([]);
  });

  it("blocks unauthorized caller via useAppStore context and enforces unanimous approval quorum", () => {
    useAppStore.setState({
      principalType: "user",
      user: { id: "u-rep", username: "rep@club.org", isOperationalUser: true } as never,
      permissions: ["crm.opportunities.stage"],
      roles: [{ roleCode: "SalesRep", roleName: "Local display" }] as never,
      isAuthenticated: true,
    });

    const blockedRoleCtx = buildCrmWorkflowActorContext({
      crmRoles: sampleCrmRoles,
      approvals: [],
      fromStageKey: "proposal",
      toStageKey: "negotiation",
      estimatedAmount: 100000,
      currencyCode: "SAR",
    });
    const blockedByRole = evaluateWorkflowTransition(
      sampleWorkflow,
      "proposal",
      "negotiation",
      blockedRoleCtx,
    );
    expect(blockedByRole.allowed).toBe(false);

    // Authorized role member, but only 1 of 2 unanimous approvals recorded -> still blocked
    useAppStore.setState({
      principalType: "user",
      user: { id: "u-dd", username: "dealdesk@club.org", isOperationalUser: true } as never,
      permissions: ["crm.opportunities.stage"],
      roles: [{ roleCode: "DealDesk", roleName: "Local display" }] as never,
      isAuthenticated: true,
    });

    const partialApprovalCtx = buildCrmWorkflowActorContext({
      crmRoles: sampleCrmRoles,
      approvals: [
        {
          fromStageKey: "proposal",
          toStageKey: "negotiation",
          roleKey: "pipe_role:sales_manager",
          status: "Approved",
          amountSnapshot: 100000,
          currencyCode: "SAR",
          decidedAtUtc: "2026-12-10T08:00:00Z",
        },
      ],
      fromStageKey: "proposal",
      toStageKey: "negotiation",
      estimatedAmount: 100000,
      currencyCode: "SAR",
    });
    const blockedPartial = evaluateWorkflowTransition(
      sampleWorkflow,
      "proposal",
      "negotiation",
      partialApprovalCtx,
    );
    expect(blockedPartial.allowed).toBe(false);

    // Both approvals recorded -> allowed
    const fullApprovalCtx = buildCrmWorkflowActorContext({
      crmRoles: sampleCrmRoles,
      approvals: [
        {
          fromStageKey: "proposal",
          toStageKey: "negotiation",
          roleKey: "pipe_role:sales_manager",
          status: "Approved",
          amountSnapshot: 100000,
          currencyCode: "SAR",
          decidedAtUtc: "2026-12-10T08:00:00Z",
        },
        {
          fromStageKey: "proposal",
          toStageKey: "negotiation",
          roleKey: "pipe_role:finance_controller",
          status: "Approved",
          amountSnapshot: 100000,
          currencyCode: "SAR",
          decidedAtUtc: "2026-12-10T08:01:00Z",
        },
      ],
      fromStageKey: "proposal",
      toStageKey: "negotiation",
      estimatedAmount: 100000,
      currencyCode: "SAR",
    });
    const allowedFull = evaluateWorkflowTransition(
      sampleWorkflow,
      "proposal",
      "negotiation",
      fullApprovalCtx,
    );
    expect(allowedFull.allowed).toBe(true);
  });
});
