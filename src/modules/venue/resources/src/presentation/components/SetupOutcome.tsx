import { Button } from "@core/ui/button";
import { Alert, AlertDescription } from "@core/ui/alert";
import { AlertCircle, RotateCcw } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { SetupSteps } from "../viewmodels/useFirstTimeSetupWizard";
export function SetupOutcome({
  submitError,
  errorMessage,
  partialResults,
  retryFailedCourts,
}: SetupSteps["outcome"]) {
  const { t } = useI18n();
  return (
    <>
      {" "}
      {(submitError || errorMessage) && (
        <Alert variant="destructive" className="mt-3">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription className="text-xs font-medium">
            {submitError || errorMessage}
          </AlertDescription>
        </Alert>
      )}
      {/* Partial Failure Breakdown & Safe Retry */}
      {partialResults.length > 0 && partialResults.some((r) => !r.success) && (
        <div className="mt-3 space-y-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs">
          <p className="font-bold text-nx-warning-strong">{t("resources.wizard.partialStatus")}</p>
          <div className="space-y-1">
            {partialResults.map((r, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="font-semibold">{r.name}</span>
                {r.success ? (
                  <span className="text-[11px] font-bold text-success">
                    {t("resources.wizard.created")}
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-nx-warning-strong">
                    {t("resources.wizard.failedAt", {
                      stage: t(`resources.wizard.stages.${r.stepFailed || "create"}`),
                    })}{" "}
                    {r.error}
                  </span>
                )}
              </div>
            ))}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={retryFailedCourts}
            className="mt-2 w-full border-warning/40 text-xs text-nx-warning-strong hover:bg-warning/10"
          >
            <RotateCcw className="me-1.5 size-3.5" />
            <span>{t("resources.wizard.retryFailed")}</span>
          </Button>
        </div>
      )}
    </>
  );
}
