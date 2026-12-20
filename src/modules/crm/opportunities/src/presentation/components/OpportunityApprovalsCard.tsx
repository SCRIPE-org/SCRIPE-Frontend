"use client";

import { useMemo, useState } from "react";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Textarea } from "@core/ui/textarea";
import { CheckCircle2, Clock, ShieldCheck, XCircle } from "lucide-react";
import { cn } from "@core/common/utils";
import { resolveValidApprovedRoles, type CrmWorkflowDefinition } from "@modules/crm/types";
import { CRM_PERMISSIONS, type CrmScopedRoleDefinition } from "@modules/crm/shared";
import type {
  CrmApprovalDecisionStatus,
  CrmOpportunity,
  CrmOpportunityApprovalDecision,
  RecordOpportunityApprovalInput,
} from "../../domain/entities/OpportunityEntity";

interface ApprovalGateSummary {
  transitionId: string;
  toStageKey: string;
  toStageLabel: string;
  roles: string[];
  quorum: "any" | "all";
  tierLabel?: string;
  approvedRoles: string[];
  isSatisfied: boolean;
}

/** Commercial stage-transition approvals and explicit sign-off panel for Deal 360. */
export function OpportunityApprovalsCard({
  t,
  isRtl,
  opp,
  activeDealWorkflow,
  crmRoles,
  approvals,
  isRecordingApproval,
  onRecordApproval,
}: {
  t: (key: string, params?: Record<string, string | number>) => string;
  isRtl: boolean;
  opp: CrmOpportunity;
  activeDealWorkflow: CrmWorkflowDefinition | null | undefined;
  crmRoles: readonly CrmScopedRoleDefinition[];
  approvals: readonly CrmOpportunityApprovalDecision[];
  isRecordingApproval: boolean;
  onRecordApproval?: (input: RecordOpportunityApprovalInput) => Promise<boolean>;
}) {
  const canDecideApproval = usePermission(CRM_PERMISSIONS.APPROVALS_DECIDE);
  const { success, error: toastError } = useEnhancedToast();
  const {
    stageKey: oppStageKey,
    estimatedAmount: oppEstimatedAmount,
    currencyCode: oppCurrencyCode,
  } = opp;
  const workflowStages = activeDealWorkflow?.stages;

  const roleLabelByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of crmRoles) {
      const label = isRtl && r.nameAr ? r.nameAr : r.nameEn;
      map.set(r.key.toLowerCase(), label);
    }
    return map;
  }, [crmRoles, isRtl]);

  const formatRoleLabel = (key: string): string => {
    const resolved = roleLabelByKey.get(key.toLowerCase());
    return resolved ? `${resolved} (${key})` : key;
  };

  const outboundApprovalGates = useMemo<ApprovalGateSummary[]>(() => {
    if (!activeDealWorkflow) return [];
    const currentNorm = oppStageKey.trim().toLowerCase();
    const gates: ApprovalGateSummary[] = [];
    const fallbackRole = crmRoles[0]?.key ?? "";

    for (const tr of activeDealWorkflow.transitions) {
      const fromKeys = [tr.fromStageKey, ...(tr.fromStageKeys ?? [])].map((k) =>
        k.trim().toLowerCase(),
      );
      if (!fromKeys.includes(currentNorm) && !fromKeys.includes("*")) continue;

      const catRules = tr.catalogRules ?? [];
      const approvalRule = catRules.find((r) => r.ruleTypeKey === "restrict.approval_required");
      const matrixRule = catRules.find((r) => r.ruleTypeKey === "restrict.approval_matrix");
      if (!approvalRule && !matrixRule) continue;

      let roles: string[] = [];
      let quorum: "any" | "all" = "any";
      let tierLabel: string | undefined;

      if (matrixRule) {
        const t1Min = Number(matrixRule.config?.tier1MinAmount ?? 100000);
        const t2Min = Number(matrixRule.config?.tier2MinAmount ?? 500000);
        const amt = oppEstimatedAmount ?? 0;
        if (amt >= t2Min) {
          roles = (matrixRule.config?.tier2Roles || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          quorum = matrixRule.config?.quorum === "any" ? "any" : "all";
          tierLabel = t("crmOpportunities.approvals.tier2Label", {
            amount: t2Min.toLocaleString(),
            defaultValue: `Tier 2 (>= ${t2Min.toLocaleString()})`,
          });
        } else if (amt >= t1Min) {
          roles = (matrixRule.config?.tier1Roles || fallbackRole)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          quorum = "any";
          tierLabel = t("crmOpportunities.approvals.tier1Label", {
            amount: t1Min.toLocaleString(),
            defaultValue: `Tier 1 (>= ${t1Min.toLocaleString()})`,
          });
        }
      }

      if (roles.length === 0 && approvalRule) {
        roles = (
          approvalRule.config?.principals ||
          approvalRule.config?.approverRole ||
          fallbackRole
        )
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        quorum = approvalRule.config?.quorum === "all" ? "all" : "any";
      }

      if (roles.length === 0) continue;

      const validApproved = resolveValidApprovedRoles(
        approvals,
        oppStageKey,
        tr.toStageKey,
        oppEstimatedAmount,
        oppCurrencyCode,
      );
      const normApproved = new Set(validApproved.map((r) => r.toLowerCase()));
      const isSatisfied =
        quorum === "all"
          ? roles.every((r) => normApproved.has(r.toLowerCase()))
          : roles.some((r) => normApproved.has(r.toLowerCase()));

      const targetStage = activeDealWorkflow.stages.find(
        (s) => s.stageKey.toLowerCase() === tr.toStageKey.toLowerCase(),
      );
      const toStageLabel = targetStage
        ? isRtl && targetStage.labelAr
          ? targetStage.labelAr
          : targetStage.labelEn
        : tr.toStageKey;

      gates.push({
        transitionId: tr.id,
        toStageKey: tr.toStageKey,
        toStageLabel,
        roles,
        quorum,
        tierLabel,
        approvedRoles: validApproved,
        isSatisfied,
      });
    }

    return gates;
  }, [
    activeDealWorkflow,
    approvals,
    crmRoles,
    isRtl,
    oppCurrencyCode,
    oppEstimatedAmount,
    oppStageKey,
    t,
  ]);

  const stageOptions = useMemo(() => {
    if (outboundApprovalGates.length > 0) {
      return outboundApprovalGates.map((g) => ({
        stageKey: g.toStageKey,
        label: g.toStageLabel,
        transitionId: g.transitionId,
      }));
    }
    return (workflowStages ?? [])
      .filter((s) => s.stageKey !== oppStageKey)
      .map((s) => ({
        stageKey: s.stageKey,
        label: isRtl && s.labelAr ? s.labelAr : s.labelEn,
        transitionId: undefined as string | undefined,
      }));
  }, [workflowStages, isRtl, oppStageKey, outboundApprovalGates]);

  const roleOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const gate of outboundApprovalGates) {
      for (const r of gate.roles) {
        if (!map.has(r)) map.set(r, r);
      }
    }
    for (const r of crmRoles) {
      const label = isRtl && r.nameAr ? r.nameAr : r.nameEn;
      map.set(r.key, `${label} (${r.key})`);
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [crmRoles, isRtl, outboundApprovalGates]);

  const [selectedStageKey, setSelectedStageKey] = useState("");
  const [selectedRoleKey, setSelectedRoleKey] = useState("");
  const [decisionNotes, setDecisionNotes] = useState("");

  const effectiveStageKey = selectedStageKey || stageOptions[0]?.stageKey || "";
  const effectiveRoleKey = selectedRoleKey || roleOptions[0]?.key || "";
  const selectedGate = stageOptions.find((s) => s.stageKey === effectiveStageKey);

  if (outboundApprovalGates.length === 0 && approvals.length === 0) {
    return null;
  }

  const handleDecision = async (status: CrmApprovalDecisionStatus) => {
    if (!onRecordApproval || !effectiveStageKey || !effectiveRoleKey) return;
    const ok = await onRecordApproval({
      opportunityId: opp.id,
      toStageKey: effectiveStageKey,
      roleKey: effectiveRoleKey,
      status,
      transitionId: selectedGate?.transitionId,
      decisionNotes: decisionNotes.trim() || undefined,
    });
    if (ok) {
      setDecisionNotes("");
      success?.({
        title:
          status === "Approved"
            ? t("crmOpportunities.approvals.approvedToast")
            : t("crmOpportunities.approvals.rejectedToast"),
      });
    } else {
      toastError?.({ title: t("crmOpportunities.approvals.decisionErrorToast") });
    }
  };

  return (
    <Card
      data-testid="opportunity-approvals-card"
      className="p-5 border-nx-line bg-nx-surface space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-nx-accent" />
          <h3 className="text-sm font-bold text-nx-ink">{t("crmOpportunities.approvals.title")}</h3>
        </div>
        <Badge
          variant="outline"
          className="text-[10px] font-mono border-nx-line bg-nx-raised text-nx-ink-2"
        >
          {t("crmOpportunities.approvals.recordsCount", { count: approvals.length })}
        </Badge>
      </div>

      {outboundApprovalGates.length > 0 && (
        <div className="space-y-2">
          {outboundApprovalGates.map((gate) => (
            <Alert
              key={`${gate.transitionId}-${gate.toStageKey}`}
              data-testid={`approval-gate-${gate.toStageKey}`}
              className={cn(
                "border",
                gate.isSatisfied
                  ? "border-success/40 bg-success/10"
                  : "border-nx-warning bg-nx-raised",
              )}
            >
              {gate.isSatisfied ? (
                <CheckCircle2 className="size-4 text-success" />
              ) : (
                <Clock className="size-4 text-nx-warning-strong" />
              )}
              <AlertDescription className="text-xs text-nx-ink-2 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-nx-ink">
                    {t("crmOpportunities.approvals.gateSummary", {
                      stage: gate.toStageLabel,
                      quorum: gate.quorum.toUpperCase(),
                    })}
                    {gate.tierLabel ? ` (${gate.tierLabel})` : ""}
                  </span>
                  <Badge variant="outline" className="text-[10px]">
                    {gate.isSatisfied
                      ? t("crmOpportunities.approvals.satisfiedBadge")
                      : t("crmOpportunities.approvals.pendingBadge")}
                  </Badge>
                </div>
                <p className="text-[11px]">
                  {t("crmOpportunities.approvals.requiredRolesLabel")}:{" "}
                  {gate.roles.map(formatRoleLabel).join(", ")}
                </p>
              </AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {approvals.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-nx-ink-2">
            {t("crmOpportunities.approvals.historyTitle")}
          </p>
          <div className="space-y-1.5">
            {approvals.map((apr) => {
              const isApproved = apr.status.toLowerCase() === "approved";
              return (
                <div
                  key={apr.id}
                  data-testid={`approval-decision-${apr.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-nx-md border border-nx-line bg-nx-ground px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isApproved ? (
                      <CheckCircle2 className="size-3.5 text-success shrink-0" />
                    ) : (
                      <XCircle className="size-3.5 text-destructive shrink-0" />
                    )}
                    <span className="font-semibold text-nx-ink">
                      {formatRoleLabel(apr.roleKey)}
                    </span>
                    <span className="text-nx-ink-3">→ {apr.toStageKey}</span>
                    {apr.decisionNotes && (
                      <span className="text-nx-ink-2 truncate max-w-xs">— {apr.decisionNotes}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-nx-ink-3">
                    <span>
                      {apr.amountSnapshot?.toLocaleString()} {apr.currencyCode}
                    </span>
                    <Badge variant={isApproved ? "outline" : "destructive"} className="text-[10px]">
                      {isApproved
                        ? t("crmOpportunities.approvals.statusApproved")
                        : t("crmOpportunities.approvals.statusRejected")}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {canDecideApproval &&
        opp.status === "Open" &&
        onRecordApproval &&
        stageOptions.length > 0 &&
        roleOptions.length > 0 && (
          <div className="rounded-nx-md border border-nx-line bg-nx-ground p-3 space-y-3">
            <p className="text-xs font-bold text-nx-ink">
              {t("crmOpportunities.approvals.recordTitle")}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">
                  {t("crmOpportunities.approvals.targetStageLabel")}
                </Label>
                <Select value={effectiveStageKey} onValueChange={setSelectedStageKey}>
                  <SelectTrigger data-testid="approval-target-stage-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {stageOptions.map((st) => (
                      <SelectItem key={st.stageKey} value={st.stageKey}>
                        {st.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("crmOpportunities.approvals.roleLabel")}</Label>
                <Select value={effectiveRoleKey} onValueChange={setSelectedRoleKey}>
                  <SelectTrigger data-testid="approval-role-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roleOptions.map((r) => (
                      <SelectItem key={r.key} value={r.key}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="approval-decision-notes" className="text-xs">
                {t("crmOpportunities.approvals.notesLabel")}
              </Label>
              <Textarea
                id="approval-decision-notes"
                data-testid="approval-decision-notes"
                rows={2}
                value={decisionNotes}
                onChange={(e) => setDecisionNotes(e.target.value)}
                placeholder={t("crmOpportunities.approvals.notesPlaceholder")}
              />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="approval-reject-btn"
                disabled={isRecordingApproval}
                onClick={() => void handleDecision("Rejected")}
                className="gap-1.5 text-destructive border-destructive/40"
              >
                <XCircle className="size-3.5" />
                {t("crmOpportunities.approvals.rejectBtn")}
              </Button>
              <Button
                type="button"
                size="sm"
                data-testid="approval-approve-btn"
                disabled={isRecordingApproval}
                onClick={() => void handleDecision("Approved")}
                className="gap-1.5"
              >
                <CheckCircle2 className="size-3.5" />
                {isRecordingApproval
                  ? t("crmOpportunities.actions.saving")
                  : t("crmOpportunities.approvals.approveBtn")}
              </Button>
            </div>
          </div>
        )}
    </Card>
  );
}
