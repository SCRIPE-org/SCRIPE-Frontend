"use client";

import React from "react";
import { UserCog } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Checkbox } from "@core/ui/checkbox";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { CRM_RECORD_RELATIVE_PRINCIPALS } from "../../../domain/constants/crmWorkflowGovernanceCatalog";
import type { CrmScopedRoleDefinition } from "@modules/crm/shared";

/** Props for `CrmWorkflowRoleActionConfigSection`. */
export interface CrmWorkflowRoleActionConfigSectionProps {
  isAr: boolean;
  configDraft: Record<string, string>;
  crmRoles: readonly CrmScopedRoleDefinition[];
  onPatchConfig: (patch: Record<string, string>) => void;
}

/** Step-2 configuration panel for `action.assign_role_action` stage handoffs. */
export function CrmWorkflowRoleActionConfigSection({
  isAr,
  configDraft,
  crmRoles,
  onPatchConfig,
}: CrmWorkflowRoleActionConfigSectionProps) {
  const { t } = useI18n();
  const targetRoleKey =
    configDraft.targetRoleKey || crmRoles[0]?.key || "principal:record.owner_manager";
  const actionTitle = configDraft.actionTitle ?? "Review and action stage handoff";
  const dueInDays = configDraft.dueInDays ?? "2";
  const reassignOwner = (configDraft.reassignOwner ?? "false").toLowerCase() === "true";

  const assignablePrincipals = CRM_RECORD_RELATIVE_PRINCIPALS.filter(
    (p) => p.key !== "principal:record.not_last_actor",
  );
  const roleOptions = [
    ...crmRoles.map((r) => ({ key: r.key, label: `${isAr ? r.nameAr : r.nameEn} (${r.key})` })),
    ...assignablePrincipals.map((p) => ({ key: p.key, label: isAr ? p.nameAr : p.nameEn })),
  ];
  const hasCurrentKey = roleOptions.some((o) => o.key === targetRoleKey);

  return (
    <div className="space-y-3" data-testid="rule-role-action-config">
      <div className="space-y-1">
        <Label className="text-xs font-bold text-nx-ink inline-flex items-center gap-1.5">
          <UserCog className="w-3.5 h-3.5 text-primary" />
          {t("crmWorkflows.ruleConfig.roleAction.targetRoleLabel")}
        </Label>
        <Select
          value={targetRoleKey}
          onValueChange={(val) => onPatchConfig({ targetRoleKey: val })}
        >
          <SelectTrigger className="h-8 text-xs" data-testid="role-action-target-select">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {!hasCurrentKey && (
              <SelectItem value={targetRoleKey} className="text-xs font-mono">
                {targetRoleKey}
              </SelectItem>
            )}
            {roleOptions.map((opt) => (
              <SelectItem key={opt.key} value={opt.key} className="text-xs">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="sm:col-span-2 space-y-1">
          <Label className="text-[11px] text-nx-ink-2">
            {t("crmWorkflows.ruleConfig.roleAction.actionTitleLabel")}
          </Label>
          <Input
            value={actionTitle}
            onChange={(e) => onPatchConfig({ actionTitle: e.target.value })}
            className="h-8 text-xs"
            data-testid="role-action-title-input"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] text-nx-ink-2">
            {t("crmWorkflows.ruleConfig.roleAction.dueInDaysLabel")}
          </Label>
          <Input
            type="number"
            min={0}
            max={90}
            value={dueInDays}
            onChange={(e) => onPatchConfig({ dueInDays: e.target.value })}
            className="h-8 text-xs font-mono"
            data-testid="role-action-due-days-input"
          />
        </div>
      </div>

      <Label className="flex items-start gap-2 rounded-md border border-nx-line bg-nx-surface p-2.5 text-xs cursor-pointer">
        <Checkbox
          checked={reassignOwner}
          onCheckedChange={(checked) =>
            onPatchConfig({ reassignOwner: checked === true ? "true" : "false" })
          }
          data-testid="role-action-reassign-checkbox"
          className="mt-0.5"
        />
        <span className="space-y-0.5">
          <span className="block font-semibold text-nx-ink">
            {t("crmWorkflows.ruleConfig.roleAction.reassignOwnerLabel")}
          </span>
          <span className="block text-[11px] text-nx-ink-2">
            {t("crmWorkflows.ruleConfig.roleAction.reassignOwnerHint")}
          </span>
        </span>
      </Label>
    </div>
  );
}
