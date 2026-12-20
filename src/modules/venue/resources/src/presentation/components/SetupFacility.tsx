import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { GenericSelect } from "@core/crud/components/generic-select";
import { Building2, User, Users } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { SetupSteps } from "../viewmodels/useFirstTimeSetupWizard";
const COMMON_TIMEZONES = [
  "Africa/Cairo",
  "Asia/Riyadh",
  "Asia/Dubai",
  "UTC",
  "Europe/London",
  "America/New_York",
];

export function SetupFacility({
  facilities,
  facilityMode,
  setFacilityMode,
  selectedFacilityId,
  setSelectedFacilityId,
  branchName,
  setBranchName,
  timeZoneId,
  setTimeZoneId,
  managementMode,
  handleSelectManagementMode,
}: SetupSteps["facility"]) {
  const { t } = useI18n();
  return (
    <div className="space-y-4 py-3">
      {/* Explicit Mode Selector if authorized facilities exist */}
      {facilities.length > 0 && (
        <div className="bg-nx-raised flex gap-1 rounded-lg border border-nx-line p-1">
          <Button
            variant="ghost"
            type="button"
            onClick={() => {
              setFacilityMode("existing");
              if (facilities.length > 0) {
                setSelectedFacilityId(facilities[0].id);
                setBranchName(facilities[0].name);
              }
            }}
            className={`flex-1 rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
              facilityMode === "existing"
                ? "bg-nx-accent-fill text-nx-on-fill"
                : "text-nx-ink-2 hover:text-nx-ink"
            }`}
          >
            {t("resources.wizard.useExistingFacility", {
              defaultValue: "Select Existing Facility",
            })}
          </Button>
          <Button
            variant="ghost"
            type="button"
            onClick={() => {
              setFacilityMode("new");
              setSelectedFacilityId("");
              setBranchName("");
            }}
            className={`flex-1 rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
              facilityMode === "new"
                ? "bg-nx-accent-fill text-nx-on-fill"
                : "text-nx-ink-2 hover:text-nx-ink"
            }`}
          >
            {t("resources.wizard.createNewFacility", { defaultValue: "Create New Facility" })}
          </Button>
        </div>
      )}

      {/* Existing Authorized Facilities Picker */}
      {facilityMode === "existing" && facilities.length > 0 && (
        <div className="space-y-2">
          <Label className="text-xs font-bold text-nx-ink">
            {t("resources.wizard.authorizedFacility", {
              defaultValue: "Authorized Facility / Location",
            })}
          </Label>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {facilities.map((fac) => (
              <Button
                type="button"
                variant="ghost"
                key={fac.id}
                onClick={() => {
                  setSelectedFacilityId(fac.id);
                  setBranchName(fac.name);
                }}
                className={`flex h-auto w-full flex-col items-start justify-start gap-1 whitespace-normal rounded-xl border p-3 text-start font-normal transition-all hover:bg-nx-raised focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary ${
                  selectedFacilityId === fac.id
                    ? "border-primary bg-primary/10 font-semibold ring-1 ring-primary"
                    : "border-nx-line bg-nx-surface text-nx-ink-2"
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs font-bold text-nx-ink">
                  <Building2 className="size-3.5 text-nx-ink-3" />
                  <span>{fac.name}</span>
                </span>
                <span className="text-[11px] text-nx-ink-3">
                  {fac.code ||
                    t("resources.wizard.standardFacility", {
                      defaultValue: "Standard Facility",
                    })}
                </span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* New Facility Name Input */}
      {facilityMode === "new" && (
        <div className="space-y-2">
          <Label htmlFor="wizard-branch" className="text-sm font-semibold">
            {t("resources.wizard.branchName", { defaultValue: "Facility / Location Name" })}
          </Label>
          <Input
            id="wizard-branch"
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
            placeholder={t("resources.wizard.branchPlaceholder", {
              defaultValue: "e.g. Nasr City Club - Main Center",
            })}
          />
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="wizard-tz" className="text-sm font-semibold">
          {t("resources.wizard.timezone", { defaultValue: "Timezone" })}
        </Label>
        <GenericSelect
          id="wizard-tz"
          value={timeZoneId}
          options={COMMON_TIMEZONES.map((tz) => ({ value: tz, label: tz }))}
          aria-label={t("resources.wizard.timezone", { defaultValue: "Timezone" })}
          onValueChange={(value: string | string[]) => {
            if (typeof value === "string") setTimeZoneId(value);
          }}
          className="w-full"
        />
      </div>

      <div className="border-nx-line space-y-2 border-t pt-2">
        <Label className="text-sm font-semibold">
          {t("resources.wizard.managementMode", {
            defaultValue: "Who will manage this venue?",
          })}
        </Label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleSelectManagementMode("solo")}
            className={`flex h-auto w-full flex-col items-start justify-start gap-1 whitespace-normal rounded-xl border p-3 text-start font-normal transition-all hover:bg-nx-raised focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary ${
              managementMode === "solo"
                ? "border-primary bg-primary/10 ring-1 ring-primary"
                : "border-nx-line bg-nx-surface text-nx-ink-2"
            }`}
          >
            <span className="flex items-center gap-1.5 text-xs font-bold text-nx-ink">
              <User className="size-3.5 text-nx-accent" aria-hidden="true" />
              <span>{t("resources.wizard.justMe", { defaultValue: "Just me" })}</span>
            </span>
            <span className="text-[11px] leading-snug text-nx-ink-2">
              {t("resources.wizard.justMeHelp", {
                defaultValue: "Operate everything directly. Simple & fast.",
              })}
            </span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleSelectManagementMode("team")}
            className={`flex h-auto w-full flex-col items-start justify-start gap-1 whitespace-normal rounded-xl border p-3 text-start font-normal transition-all hover:bg-nx-raised focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary ${
              managementMode === "team"
                ? "border-primary bg-primary/10 ring-1 ring-primary"
                : "border-nx-line bg-nx-surface text-nx-ink-2"
            }`}
          >
            <span className="flex items-center gap-1.5 text-xs font-bold text-nx-ink">
              <Users className="size-3.5 text-nx-accent" aria-hidden="true" />
              <span>{t("resources.wizard.team", { defaultValue: "Me and my team" })}</span>
            </span>
            <span className="text-[11px] leading-snug text-nx-ink-2">
              {t("resources.wizard.teamHelp", {
                defaultValue: "Invite managers and receptionists in Settings.",
              })}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}
