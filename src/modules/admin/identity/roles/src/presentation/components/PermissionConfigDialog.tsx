/**
 * Permission Config Dialog
 *
 * The AUTHORITATIVE scope control of the whole permissions surface, and the only
 * scope *field* left in it. Everything else that mentions a scope — the matrix
 * dot, the flat-row pill, the bulk menu — either reads this value back or writes
 * through the same `onSave` contract.
 *
 * Its one job is to be unmistakably about ONE permission: the code is stated in
 * the header, and the field is captioned with what it overrides. The bulk
 * control deliberately does not look like this.
 *
 * @module roles/presentation/components
 */
"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { GenericSelect } from "@core/crud/components/generic-select";
import { Badge } from "@core/ui/badge";
import { useSudoStore } from "@core/store/useSudoStore";
import { PermissionRestrictedFieldsEditor } from "./PermissionRestrictedFieldsEditor";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import {
  CUSTOM_FIELDS_PERMISSIONS,
  extractPermissionResource,
} from "@core/common/types/permissions";
import { useAppStore } from "@core/store/useAppStore";
import { useRestrictableCustomFieldKeys } from "@core/hooks/use-restrictable-custom-field-keys";
import {
  PermissionScopes,
  RecordScopes,
  type PermissionAssignmentJson,
} from "../../domain/types/PermissionTypes";
import {
  findRequiredRestrictedFields,
  parseRestrictedFieldDraft,
} from "../../domain/utils/permission-assignment-utils";

/**
 * Interface defining property specifications, keys types, and structural contract rules for permission config dialog props.
 */
export interface PermissionConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  permission: {
    id: string;
    code: string;
    displayName: string;
    resource?: string;
    supportedRecordScopes?: readonly string[];
  };
  currentAssignment?: PermissionAssignmentJson;
  /** Whether cross-tenant `all_tenants` scope option may be offered (false for tenant roles). */
  allowAllTenants?: boolean;
  /** Read-only lock mode (for edition-synced or unauthorized views). */
  isReadOnly?: boolean;
  onSave: (assignment: PermissionAssignmentJson) => void;
}

function resolveInitialScope(currentAssignment?: PermissionAssignmentJson): string {
  const rawScope = currentAssignment?.scopeOverride?.trim();
  const lowerScope = rawScope?.toLowerCase();
  return !rawScope || lowerScope === "default" || lowerScope === "tenant"
    ? PermissionScopes.Default
    : rawScope;
}

function resolveInitialRecordScope(currentAssignment?: PermissionAssignmentJson): string {
  const rawRecordScope = currentAssignment?.recordScope?.trim().toLowerCase();
  if (rawRecordScope && rawRecordScope !== "default") {
    return rawRecordScope;
  }
  const legacyScope = currentAssignment?.scopeOverride?.trim().toLowerCase();
  if (legacyScope === "own") {
    return RecordScopes.Own;
  }
  return RecordScopes.Default;
}

function getSupportedRecordScopesForPermission(
  permissionCode: string,
  explicitSupported?: readonly string[],
): string[] {
  if (explicitSupported && explicitSupported.length > 0) {
    return Array.from(new Set([RecordScopes.Default, ...explicitSupported]));
  }

  const normalized = permissionCode.trim().toLowerCase();
  const isCrmRecordPermission =
    normalized.startsWith("crm.leads.") ||
    normalized.startsWith("crm.opportunities.") ||
    normalized.startsWith("crm.accounts.") ||
    normalized.startsWith("crm.contacts.") ||
    normalized.startsWith("crm.activities.") ||
    normalized.startsWith("crm.reports.") ||
    normalized.startsWith("crm.exports.");

  if (!isCrmRecordPermission) {
    return [];
  }

  const scopes: string[] = [
    RecordScopes.Default,
    RecordScopes.Own,
    RecordScopes.Team,
    RecordScopes.ManagedTeams,
    RecordScopes.DirectReports,
  ];

  const isReadLike =
    normalized.endsWith(".read") ||
    normalized.endsWith(".view") ||
    normalized.startsWith("crm.reports.") ||
    normalized.startsWith("crm.exports.");

  if (isReadLike) {
    scopes.push(RecordScopes.ReportingTree);
  }
  if (normalized.startsWith("crm.leads.")) {
    scopes.push(RecordScopes.Unassigned);
  }
  if (normalized.startsWith("crm.leads.") || normalized.startsWith("crm.opportunities.")) {
    scopes.push(RecordScopes.PipelineAll);
  }

  scopes.push(RecordScopes.TenantAll);
  return scopes;
}

/**
 * Presentation UI component rendering the permission config dialog.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function PermissionConfigDialog({
  open,
  onOpenChange,
  permission,
  currentAssignment,
  allowAllTenants = true,
  isReadOnly = false,
  onSave,
}: PermissionConfigDialogProps) {
  const { t } = useI18n();
  const userTenantId = useAppStore((s) => s.user?.tenantId ?? null);
  const canUseAllTenants = allowAllTenants && !userTenantId;

  /**
   * Permission codes follow `{resource}.{action}` where `resource` can contain
   * dots (`crm.opportunities.read`) or `action` can have known compound suffixes
   * (`crm.opportunities.stage.override`). Prefer the explicit backend resource when
   * passed from the matrix/flat row and fall back to canonical extraction.
   */
  const permissionResource =
    permission.resource?.trim() || extractPermissionResource(permission.code);

  // Both candidate endpoints require `custom-fields.view`. A role administrator
  // holding `roles.*` without it is an ordinary configuration, and must degrade to
  // plain free text rather than get a 403 on every dialog open.
  const canReadCustomFields = usePermission(CUSTOM_FIELDS_PERMISSIONS.CUSTOM_FIELD_VIEW);
  const suggestions = useRestrictableCustomFieldKeys(open ? permissionResource : undefined, {
    enabled: canReadCustomFields && !isReadOnly,
  });

  const [scope, setScope] = useState<string>(() => resolveInitialScope(currentAssignment));
  const [recordScope, setRecordScope] = useState<string>(() =>
    resolveInitialRecordScope(currentAssignment),
  );
  const [restrictedFields, setRestrictedFields] = useState<string[]>(
    () => currentAssignment?.restrictedFields ?? [],
  );
  const [newField, setNewField] = useState("");

  // Sync state when open or currentAssignment transitions after mount
  const [prevOpen, setPrevOpen] = useState(open);
  const [prevCurrentAssignment, setPrevCurrentAssignment] = useState(currentAssignment);
  if (open !== prevOpen || currentAssignment !== prevCurrentAssignment) {
    setPrevOpen(open);
    setPrevCurrentAssignment(currentAssignment);
    if (open) {
      setScope(resolveInitialScope(currentAssignment));
      setRecordScope(resolveInitialRecordScope(currentAssignment));
      setRestrictedFields(currentAssignment?.restrictedFields ?? []);
      setNewField("");
    }
  }

  const draftParse = parseRestrictedFieldDraft(newField, restrictedFields);
  const restrictedLower = new Set(restrictedFields.map((field) => field.toLowerCase()));
  const canAddField = draftParse.added.length > 0;

  /** Suggestions not already chosen — the list the datalist actually offers. */
  const availableSuggestions = suggestions.keys.filter(
    (entry) => !restrictedLower.has(entry.key.toLowerCase()),
  );

  /**
   * Required custom fields among the chosen tags AND any uncommitted draft tokens.
   * Restricting one is refused server-side and takes the WHOLE save down, so
   * block Save whenever a required key appears in either committed tags or draft input.
   */
  const requiredKeysLower = new Set(
    suggestions.keys.filter((entry) => entry.isRequired).map((entry) => entry.key.toLowerCase()),
  );
  const chosenRequiredFields = findRequiredRestrictedFields(
    restrictedFields,
    newField,
    requiredKeysLower,
  );

  const handleAddField = () => {
    if (!canAddField) return;
    setRestrictedFields(draftParse.nextFields);
    setNewField("");
  };

  const handleRemoveField = (field: string) => {
    setRestrictedFields(restrictedFields.filter((f) => f !== field));
  };

  const handleSave = () => {
    if (isReadOnly || hasInvalidAllTenantsSelection || chosenRequiredFields.length > 0) return;
    const finalFields = newField.trim() ? draftParse.nextFields : restrictedFields;
    const assignment: PermissionAssignmentJson = {
      permissionId: permission.id,
      scopeOverride: scope === PermissionScopes.Default ? undefined : scope,
      recordScope:
        supportsRecordScope && recordScope !== RecordScopes.Default ? recordScope : undefined,
      restrictedFields: finalFields.length > 0 ? finalFields : undefined,
    };
    onSave(assignment);
    onOpenChange(false);
  };

  const supportedRecordScopeValues = getSupportedRecordScopesForPermission(
    permission.code,
    permission.supportedRecordScopes,
  );
  const allRecordScopeOptions = [
    { value: RecordScopes.Default, label: t("role.recordScopeDefault") },
    { value: RecordScopes.Own, label: t("role.recordScopeOwn") },
    { value: RecordScopes.Unassigned, label: t("role.recordScopeUnassigned") },
    { value: RecordScopes.Team, label: t("role.recordScopeTeam") },
    { value: RecordScopes.ManagedTeams, label: t("role.recordScopeManagedTeams") },
    { value: RecordScopes.DirectReports, label: t("role.recordScopeDirectReports") },
    { value: RecordScopes.ReportingTree, label: t("role.recordScopeReportingTree") },
    { value: RecordScopes.Branch, label: t("role.recordScopeBranch") },
    { value: RecordScopes.Department, label: t("role.recordScopeDepartment") },
    { value: RecordScopes.OperationalUnit, label: t("role.recordScopeOperationalUnit") },
    { value: RecordScopes.PipelineAll, label: t("role.recordScopePipelineAll") },
    { value: RecordScopes.TenantAll, label: t("role.recordScopeTenantAll") },
  ];
  const recordScopeOptions = allRecordScopeOptions.filter((opt) =>
    supportedRecordScopeValues.includes(opt.value),
  );
  const supportsRecordScope = recordScopeOptions.length > 0;

  // Organization / Tenant Boundary options (Bound Grant Axis 1)
  const scopeOptions = [
    { value: PermissionScopes.Default, label: t("role.scopeDefault") },
    { value: PermissionScopes.OwnTenant, label: t("role.scopeOwnTenant") },
    { value: PermissionScopes.Hierarchy, label: t("role.scopeHierarchy") },
    ...(canUseAllTenants
      ? [{ value: PermissionScopes.AllTenants, label: t("role.scopeAllTenants") }]
      : []),
  ];
  const hasInvalidAllTenantsSelection =
    !canUseAllTenants && scope.toLowerCase() === PermissionScopes.AllTenants;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && useSudoStore.getState().modalOpen) return;
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="sm:max-w-[26rem]"
        data-testid="permission-config-dialog"
        onInteractOutside={(e) => {
          if (useSudoStore.getState().modalOpen) e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          if (useSudoStore.getState().modalOpen) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{t("permission.configure")}</DialogTitle>
          {/* The subject, stated once and unambiguously: this dialog edits THIS
              permission, never the role as a whole. */}
          <DialogDescription className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 truncate text-nx-ink">{permission.displayName}</span>
            <Badge variant="secondary" className="shrink-0 font-mono text-[11px]">
              <bdi dir="ltr">{permission.code}</bdi>
            </Badge>
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 py-2">
          {/* ── Intra-Tenant Record Access Scope (Bound Grant Axis 2) ── */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label id="permission-record-scope-label">{t("role.recordScopeLabel")}</Label>
              <Badge
                variant="outline"
                data-testid="permission-config-resource-badge"
                className="font-mono text-xs"
              >
                <bdi dir="ltr">{permissionResource}</bdi>
              </Badge>
            </div>
            {supportsRecordScope ? (
              <>
                <GenericSelect
                  type="single"
                  options={recordScopeOptions}
                  value={recordScope}
                  onValueChange={(val: string | string[]) => setRecordScope(val as string)}
                  placeholder={t("role.recordScopeDefault")}
                  disabled={isReadOnly}
                  aria-labelledby="permission-record-scope-label"
                />
                <p className="text-xs text-nx-ink-3">{t("role.recordScopeHint")}</p>
              </>
            ) : (
              <p className="rounded-nx-sm border border-nx-line bg-nx-surface px-3 py-2 text-xs text-nx-ink-2">
                {t("role.recordScopeNotApplicable")}
              </p>
            )}
          </div>

          {/* ── Organization / Tenant Boundary (Bound Grant Axis 1) ── */}
          <div className="space-y-1.5">
            {/* No htmlFor: GenericSelect's trigger is a role="combobox" div, not
                a labelable control — a for/id pair here would be a lie. */}
            <Label id="permission-scope-label">{t("role.tenantBoundaryLabel")}</Label>
            <GenericSelect
              type="single"
              options={scopeOptions}
              value={scope}
              onValueChange={(val: string | string[]) => setScope(val as string)}
              placeholder={t("role.selectScope")}
              disabled={isReadOnly}
              aria-labelledby="permission-scope-label"
            />
            {hasInvalidAllTenantsSelection ? (
              <p role="alert" className="text-xs text-nx-warning-strong">
                {t("role.scopeAllTenantsRestricted")}
              </p>
            ) : (
              <p className="text-xs text-nx-ink-3">{t("role.tenantBoundaryHint")}</p>
            )}
          </div>

          <PermissionRestrictedFieldsEditor
            restrictedFields={restrictedFields}
            newField={newField}
            onNewFieldChange={setNewField}
            canAddField={canAddField}
            onAddField={handleAddField}
            onRemoveField={handleRemoveField}
            availableSuggestions={availableSuggestions}
            chosenRequiredFields={chosenRequiredFields}
            isTruncated={suggestions.isTruncated}
            isReadOnly={isReadOnly}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={
              isReadOnly || hasInvalidAllTenantsSelection || chosenRequiredFields.length > 0
            }
          >
            {t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
