import Link from "@core/routing/link";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { CalendarDays, CheckCircle2, Sparkles, FileCheck } from "lucide-react";
import { resolveTenantScopedStorageKey } from "@core/common/session-cleanup-registry";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleQueryScope } from "@core/cache";
import { useFirstTimeSetupWizard, type SetupProps } from "../viewmodels/useFirstTimeSetupWizard";
import { SetupFacility } from "./SetupFacility";
import { SetupCourts } from "./SetupCourts";
import { SetupPricing } from "./SetupPricing";
import { SetupSchedule } from "./SetupSchedule";
import { SetupOutcome } from "./SetupOutcome";

export function FirstTimeSetupWizard(props: SetupProps) {
  const { tenantScope, isScopeReady } = useModuleQueryScope();
  if (!isScopeReady) return null;
  const storageKey = resolveTenantScopedStorageKey("scripe_venue_wizard_draft", tenantScope);
  return <SetupWizardBody key={storageKey} {...props} storageKey={storageKey} />;
}
function SetupWizardBody({ storageKey, ...props }: SetupProps & { storageKey: string }) {
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const { open, onOpenChange } = props;
  const {
    step,
    setStep,
    finished,
    published,
    submitting,
    handleFinish,
    resetAndClose,
    facility,
    courts,
    pricing,
    schedule,
    outcome,
  } = useFirstTimeSetupWizard(props, storageKey);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && finished) resetAndClose();
        else onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-2xl p-6" dir={isRtl ? "rtl" : "ltr"}>
        <DialogHeader className="border-b border-nx-line pb-4">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-full bg-primary/20 text-nx-on-fill dark:text-primary">
              <Sparkles className="size-4" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-nx-ink">
                {t("resources.wizard.title", { defaultValue: "Venue First-Time Setup" })}
              </DialogTitle>
              <p className="text-xs text-nx-ink-2">
                {t("resources.wizard.subtitle", {
                  defaultValue: "Complete your venue configuration in 3 simple steps.",
                })}
              </p>
            </div>
          </div>

          {/* Stepper Progress Bar (Exact 3 Steps) */}
          {!finished && (
            <div className="mt-4 flex items-center justify-between gap-1.5 text-[11px] font-semibold text-nx-ink-3">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`flex-1 border-b-2 py-1.5 text-center transition-colors ${
                    step === s
                      ? "border-primary font-bold text-nx-ink"
                      : step > s
                        ? "border-success text-success"
                        : "border-nx-line text-nx-ink-3"
                  }`}
                >
                  {s === 1 && t("resources.wizard.step1", { defaultValue: "1. WHERE" })}
                  {s === 2 && t("resources.wizard.step2", { defaultValue: "2. WHAT" })}
                  {s === 3 && t("resources.wizard.step3", { defaultValue: "3. WHEN & HOW MUCH" })}
                </div>
              ))}
            </div>
          )}
        </DialogHeader>
        {step === 1 && <SetupFacility {...facility} />}
        {step === 2 && <SetupCourts {...courts} />}{" "}
        {step === 3 && (
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SetupSchedule {...schedule} />
              <SetupPricing {...pricing} />
            </div>
            <SetupOutcome {...outcome} />{" "}
          </div>
        )}
        {/* STEP 4: Finished / Ready */}
        {(step === 4 || finished) && (
          <div className="space-y-4 py-6 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-success/20 bg-success/10 text-success">
              <CheckCircle2 className="size-8" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-nx-ink">
                {!published
                  ? t("resources.wizard.draftReadyTitle")
                  : t("resources.wizard.readyTitle", { defaultValue: "Your Venue is Ready!" })}
              </h3>
              <p className="mx-auto max-w-sm text-xs text-nx-ink-2">
                {!published
                  ? t("resources.wizard.draftReadySubtitle")
                  : t("resources.wizard.readySubtitle", {
                      defaultValue:
                        "Courts, working hours, booking slots, and pricing have been configured and published.",
                    })}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button
                asChild
                size="sm"
                className="bg-nx-accent-fill font-bold text-nx-on-fill hover:bg-nx-accent-fill hover:opacity-90"
              >
                <Link href="/venue/calendar">
                  <CalendarDays className="me-1.5 size-4" aria-hidden="true" />
                  <span>
                    {t("resources.wizard.goToCalendar", { defaultValue: "Open Calendar" })}
                  </span>
                </Link>
              </Button>
              <Button variant="outline" size="sm" onClick={resetAndClose}>
                <span>
                  {t("resources.wizard.goToResources", { defaultValue: "View Courts & Spaces" })}
                </span>
              </Button>
            </div>
          </div>
        )}
        {/* Footer Navigation Buttons */}
        {!finished && (
          <div className="mt-2 flex items-center justify-between border-t border-nx-line pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={step === 1 || submitting}
              onClick={() => setStep(step - 1)}
            >
              {t("resources.wizard.back", { defaultValue: "Back" })}
            </Button>

            {step < 3 ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setStep(step + 1)}
                className="font-semibold"
              >
                {t("resources.wizard.next", { defaultValue: "Next Step" })}
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                {/* Save as Draft Option */}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => void handleFinish(false)}
                  className="border-nx-border text-xs font-medium"
                >
                  <FileCheck className="me-1.5 size-3.5" />
                  <span>{t("resources.wizard.saveDraft", { defaultValue: "Save as Draft" })}</span>
                </Button>

                {/* Primary Complete & Publish Action */}
                <Button
                  type="button"
                  size="sm"
                  disabled={submitting}
                  loading={submitting}
                  onClick={() => void handleFinish(true)}
                  className="bg-nx-accent-fill font-bold text-nx-on-fill hover:bg-nx-accent-fill hover:opacity-90"
                >
                  {submitting
                    ? t("resources.wizard.finishing", { defaultValue: "Setting up venue..." })
                    : t("resources.wizard.finish", { defaultValue: "Complete Setup & Publish" })}
                </Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
