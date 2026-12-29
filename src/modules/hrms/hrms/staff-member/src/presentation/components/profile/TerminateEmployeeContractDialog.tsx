"use client";
import { AlertCircle, XCircle } from "lucide-react";
import { Button } from "@core/ui/button";
import { DatePicker } from "@core/ui/date-picker";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { useI18n } from "@core/providers/i18n-provider";
import { getHrmsDateLocale } from "../../../../../shared/utils/hrmsDateFormat";
import type { EmployeeProfileVm } from "./profile-types";
type Props = {
  vm: Pick<
    EmployeeProfileVm,
    | "isTerminateContractOpen"
    | "setIsTerminateContractOpen"
    | "contractActionError"
    | "selectedContract"
    | "terminateContractForm"
    | "setTerminateContractForm"
    | "isSubmittingContract"
    | "handleTerminateContract"
  >;
};
export function TerminateEmployeeContractDialog({ vm }: Props) {
  const { t, language } = useI18n();
  return (
    <Dialog open={vm.isTerminateContractOpen} onOpenChange={vm.setIsTerminateContractOpen}>
      <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-destructive flex items-center gap-2">
            <XCircle className="h-5 w-5" />
            {t("staffMember.contracts.terminateTitle")}
          </DialogTitle>
        </DialogHeader>

        {vm.contractActionError && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{vm.contractActionError}</span>
          </div>
        )}

        {vm.selectedContract && (
          <p className="text-xs text-nx-ink-3">
            {t("staffMember.contracts.terminatePrompt").replace(
              "{number}",
              vm.selectedContract.contractNumber,
            )}
          </p>
        )}

        <div className="space-y-4 mt-2">
          <div>
            <Label htmlFor="contract-term-date" className="text-xs font-medium text-nx-ink-2">
              {t("staffMember.contracts.fields.terminationDate")} *
            </Label>
            <div className="mt-1">
              <DatePicker
                id="contract-term-date"
                minDate={
                  vm.selectedContract?.startDate
                    ? vm.selectedContract.startDate.split("T")[0]
                    : undefined
                }
                value={vm.terminateContractForm.terminationDate}
                onChange={(val) =>
                  vm.setTerminateContractForm((prev) => ({
                    ...prev,
                    terminationDate: val,
                  }))
                }
                locale={getHrmsDateLocale(language)}
                required
                aria-label={t("staffMember.contracts.fields.terminationDate")}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="contract-term-reason" className="text-xs font-medium text-nx-ink-2">
              {t("staffMember.contracts.fields.terminationReason")} *
            </Label>
            <Input
              id="contract-term-reason"
              placeholder="e.g. Mutual contract termination agreement, probation cessation"
              value={vm.terminateContractForm.reason}
              onChange={(e) =>
                vm.setTerminateContractForm((prev) => ({
                  ...prev,
                  reason: e.target.value,
                }))
              }
              required
              className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
            />
          </div>
        </div>

        <DialogFooter className="mt-6 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => vm.setIsTerminateContractOpen(false)}
            className="border-nx-line text-nx-ink hover:border-nx-line-hi"
          >
            {t("staffMember.directory.cancelButton")}
          </Button>
          <Button
            type="button"
            disabled={
              vm.isSubmittingContract ||
              !vm.terminateContractForm.terminationDate ||
              !vm.terminateContractForm.reason.trim()
            }
            onClick={vm.handleTerminateContract}
            className="bg-destructive text-white hover:bg-destructive/90 font-medium"
          >
            {vm.isSubmittingContract ? "..." : t("staffMember.contracts.terminate")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
