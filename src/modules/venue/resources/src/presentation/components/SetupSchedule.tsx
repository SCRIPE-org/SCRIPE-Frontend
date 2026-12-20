import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { RadioGroup, RadioGroupItem } from "@core/ui/radio-group";
import { Building2, Clock } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { SetupSteps } from "../viewmodels/useFirstTimeSetupWizard";
export function SetupSchedule({
  isOpen247,
  setIsOpen247,
  opensAt,
  setOpensAt,
  closesAt,
  setClosesAt,
  slotDurationMinutes,
  setSlotDurationMinutes,
}: SetupSteps["schedule"]) {
  const { t } = useI18n();
  return (
    <div className="space-y-4">
      {/* 1. Operating Schedule */}
      <div className="space-y-2">
        <Label className="text-xs font-bold uppercase tracking-wider text-nx-ink-3">
          {t("resources.workingHours.mode", { defaultValue: "1. Operating Schedule" })}
        </Label>

        <RadioGroup
          value={isOpen247 ? "open247" : "custom"}
          onValueChange={(value) => setIsOpen247(value === "open247")}
          className="space-y-2"
        >
          {/* Option A: Open 24/7 */}
          <div
            className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-all ${
              isOpen247
                ? "border-primary bg-primary/10 ring-1 ring-primary"
                : "hover:bg-nx-surface-subtle border-nx-line bg-nx-surface"
            }`}
          >
            <RadioGroupItem id="wizard-open247" value="open247" className="mt-0.5" />
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-nx-ink">
                <Clock className="size-3.5 text-nx-accent" aria-hidden="true" />
                <Label htmlFor="wizard-open247" className="cursor-pointer">
                  {t("resources.workingHours.open247", {
                    defaultValue: "Open 24 Hours (24/7)",
                  })}
                </Label>
              </p>
              <p className="mt-0.5 text-[10px] text-nx-ink-2">
                {t("resources.workingHours.open247Description", {
                  defaultValue: "Open all day and night every day of the week.",
                })}
              </p>
            </div>
          </div>

          {/* Option B: Custom Hours */}
          <div
            className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-all ${
              !isOpen247
                ? "border-primary bg-primary/10 ring-1 ring-primary"
                : "hover:bg-nx-surface-subtle border-nx-line bg-nx-surface"
            }`}
          >
            <RadioGroupItem id="wizard-custom-hours" value="custom" className="mt-0.5" />
            <div className="flex-1">
              <p className="flex items-center gap-1.5 text-xs font-bold text-nx-ink">
                <Building2 className="size-3.5 text-nx-ink-2" aria-hidden="true" />
                <Label htmlFor="wizard-custom-hours" className="cursor-pointer">
                  {t("resources.workingHours.custom", {
                    defaultValue: "Custom Working Hours",
                  })}
                </Label>
              </p>
              <p className="mt-0.5 text-[10px] text-nx-ink-2">
                {t("resources.workingHours.customDescription", {
                  defaultValue: "Specify daily opening and closing hours.",
                })}
              </p>

              {!isOpen247 && (
                <div className="border-nx-line mt-2 grid grid-cols-2 gap-2 border-t pt-2">
                  <div>
                    <Label className="text-[10px] text-nx-ink-3">
                      {t("resources.workingHours.openTime", { defaultValue: "Opens At" })}
                    </Label>
                    <Input
                      type="time"
                      value={opensAt}
                      onChange={(e) => setOpensAt(e.target.value)}
                      className="mt-0.5 h-7 text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-[10px] text-nx-ink-3">
                      {t("resources.workingHours.closeTime", {
                        defaultValue: "Closes At",
                      })}
                    </Label>
                    <Input
                      type="time"
                      value={closesAt}
                      onChange={(e) => setClosesAt(e.target.value)}
                      className="mt-0.5 h-7 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </RadioGroup>
      </div>

      {/* 2. Booking Slot Duration */}
      <div className="space-y-2">
        <Label className="text-xs font-bold uppercase tracking-wider text-nx-ink-3">
          {t("resources.bookingRules.slotDuration", {
            defaultValue: "2. Booking Slot Duration",
          })}
        </Label>

        <div className="grid grid-cols-2 gap-2">
          {[
            { duration: 30, labelKey: "duration30" },
            { duration: 60, labelKey: "duration60" },
            { duration: 90, labelKey: "duration90" },
            { duration: 120, labelKey: "duration120" },
          ].map(({ duration, labelKey }) => (
            <Button
              variant="ghost"
              type="button"
              key={duration}
              onClick={() => setSlotDurationMinutes(duration)}
              className={`flex flex-col items-start justify-center h-auto w-full py-2.5 px-3 rounded-xl border text-start transition-all ${
                slotDurationMinutes === duration
                  ? "border-primary bg-primary/10 font-bold text-nx-ink ring-1 ring-primary"
                  : "border-nx-line bg-nx-surface text-nx-ink-2 hover:bg-nx-raised"
              }`}
            >
              <p className="text-xs font-semibold leading-tight">
                {t(`resources.bookingRules.${labelKey}`, {
                  defaultValue: `${duration} minutes`,
                })}
              </p>
              <p className="mt-0.5 text-[10px] leading-tight text-nx-ink-3">
                {t("resources.wizard.everyMinutes", {
                  defaultValue: "Every {{value}} minutes",
                  value: duration,
                })}
              </p>
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
