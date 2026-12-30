"use client";

import { X } from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import type { FinanceScopeLevel } from "../../domain/entities/Finance";
import type { useFinanceReceivablesViewModel } from "../viewmodels/useFinanceReceivablesViewModel";
import { FinanceInvoiceLineDraftsSection } from "./FinanceInvoiceLineDraftsSection";

const SCOPE_LEVELS: FinanceScopeLevel[] = [
  "Tenant",
  "Branch",
  "Site",
  "Department",
  "Consolidated",
];
const NONE_SCOPE = "__none__";

/** Props for {@link FinanceIssueInvoiceDialog}. */
export interface FinanceIssueInvoiceDialogProps {
  model: ReturnType<typeof useFinanceReceivablesViewModel>;
}

/**
 * Modal dialog for issuing a standalone Finance customer invoice across Tenant/Branch/Site/Department
 * or Consolidated scopes without requiring any Venue resource.
 */
export function FinanceIssueInvoiceDialog({ model }: FinanceIssueInvoiceDialogProps) {
  const { t } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const isConsolidated = model.scopeLevel === "Consolidated";

  const handleSubmit = async () => {
    const result = await model.submitIssueInvoice();
    if (result.ok) {
      toastSuccess(t("finance.receivables.issueDialog.success"));
    } else if (result.error) {
      toastError(result.error);
    }
  };

  return (
    <Dialog open={model.issueDialogOpen} onOpenChange={model.setIssueDialogOpen}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("finance.receivables.issueDialog.title")}</DialogTitle>
          <DialogDescription>{t("finance.receivables.issueDialog.description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {model.formError && (
            <Alert variant="destructive">
              <AlertDescription>{model.formError}</AlertDescription>
            </Alert>
          )}

          {model.canSearchContacts ? (
            <div className="space-y-2">
              <Label htmlFor="finance-invoice-contact-search">
                {t("finance.receivables.issueDialog.contactSearch")}
              </Label>
              {model.selectedContact ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-nx-line bg-nx-raised p-2.5">
                  <span className="truncate text-sm font-medium text-nx-ink">
                    {model.selectedContact.displayName}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => model.setSelectedContact(null)}
                  >
                    <X className="size-4" />
                    <span>{t("finance.receivables.issueDialog.clearContact")}</span>
                  </Button>
                </div>
              ) : (
                <>
                  <Input
                    id="finance-invoice-contact-search"
                    placeholder={t("finance.receivables.issueDialog.contactSearchPlaceholder")}
                    value={model.contactSearch}
                    onChange={(e) => model.setContactSearch(e.target.value)}
                  />
                  {model.contacts.length > 0 && (
                    <div className="max-h-32 divide-y divide-nx-line overflow-y-auto rounded-lg border border-nx-line">
                      {model.contacts.map((contact) => (
                        <Button
                          key={contact.id}
                          type="button"
                          variant="ghost"
                          className="h-auto w-full justify-between rounded-none px-3 py-2 text-start"
                          onClick={() => model.setSelectedContact(contact)}
                        >
                          <span className="text-sm text-nx-ink">{contact.displayName}</span>
                          {contact.email && (
                            <span className="text-xs text-nx-ink-2" dir="ltr">
                              {contact.email}
                            </span>
                          )}
                        </Button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="finance-manual-contact-id">
                {t("finance.receivables.issueDialog.manualContactId")}
              </Label>
              <Input
                id="finance-manual-contact-id"
                value={model.manualContactId}
                onChange={(e) => model.setManualContactId(e.target.value)}
              />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="finance-issue-currency">
                {t("finance.receivables.issueDialog.currencyCode")}
              </Label>
              <Input
                id="finance-issue-currency"
                dir="ltr"
                maxLength={3}
                value={model.currencyCode}
                onChange={(e) => model.setCurrencyCode(e.target.value.toUpperCase())}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="finance-issue-due">
                {t("finance.receivables.issueDialog.dueAtUtc")}
              </Label>
              <Input
                id="finance-issue-due"
                type="datetime-local"
                dir="ltr"
                value={model.dueAtUtc}
                onChange={(e) => model.setDueAtUtc(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("finance.scope.scopeLevel")}</Label>
              <Select
                value={model.scopeLevel}
                onValueChange={(val) => model.setScopeLevel(val as FinanceScopeLevel)}
              >
                <SelectTrigger aria-label={t("finance.scope.scopeLevel")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SCOPE_LEVELS.map((lvl) => (
                    <SelectItem key={lvl} value={lvl}>
                      {t(`finance.scope.levels.${lvl}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {!isConsolidated && (
            <div className="grid gap-3 sm:grid-cols-3">
              {model.scopeOptions.canViewBranches && (
                <div className="space-y-1.5">
                  <Label>{t("finance.scope.branch")}</Label>
                  <Select
                    value={model.branchId || NONE_SCOPE}
                    onValueChange={(val) => model.setBranchId(val === NONE_SCOPE ? "" : val)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("finance.scope.allBranches")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_SCOPE}>{t("finance.scope.allBranches")}</SelectItem>
                      {model.scopeOptions.branches.map((branch) => (
                        <SelectItem key={branch.id} value={branch.id}>
                          {branch.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {model.scopeOptions.canViewSites && (
                <div className="space-y-1.5">
                  <Label>{t("finance.scope.site")}</Label>
                  <Select
                    value={model.siteId || NONE_SCOPE}
                    onValueChange={(val) => model.setSiteId(val === NONE_SCOPE ? "" : val)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("finance.scope.allSites")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_SCOPE}>{t("finance.scope.allSites")}</SelectItem>
                      {model.scopeOptions.sites.map((site) => (
                        <SelectItem key={site.id} value={site.id}>
                          {site.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {model.scopeOptions.canViewDepartments && (
                <div className="space-y-1.5">
                  <Label>{t("finance.scope.department")}</Label>
                  <Select
                    value={model.departmentId || NONE_SCOPE}
                    onValueChange={(val) => model.setDepartmentId(val === NONE_SCOPE ? "" : val)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("finance.scope.allDepartments")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE_SCOPE}>
                        {t("finance.scope.allDepartments")}
                      </SelectItem>
                      {model.scopeOptions.departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          <FinanceInvoiceLineDraftsSection
            lines={model.lines}
            isConsolidated={isConsolidated}
            canViewBranches={model.scopeOptions.canViewBranches}
            branches={model.scopeOptions.branches}
            onAddLine={model.addLine}
            onRemoveLine={model.removeLine}
            onUpdateLine={model.updateLine}
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => model.setIssueDialogOpen(false)}>
            {t("finance.common.cancel")}
          </Button>
          <Button type="button" disabled={model.isIssuing} onClick={() => void handleSubmit()}>
            {model.isIssuing
              ? t("finance.receivables.issueDialog.submitting")
              : t("finance.receivables.issueDialog.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
