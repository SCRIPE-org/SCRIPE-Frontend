import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Plus, Trash2 } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { SetupSteps } from "../viewmodels/useFirstTimeSetupWizard";
const SPORT_TYPES = [
  "Padel",
  "Football",
  "Tennis",
  "Basketball",
  "Squash",
  "Swimming",
  "Volleyball",
];

export function SetupCourts({
  sportType,
  setSportType,
  courtItems,
  setCourtItems,
}: SetupSteps["courts"]) {
  const { t } = useI18n();
  const addCourt = () => {
    const nextIdx = courtItems.length + 1;
    setCourtItems([
      ...courtItems,
      { clientKey: `court-${Date.now()}-${nextIdx}`, name: `${sportType} Court ${nextIdx}` },
    ]);
  };

  const updateCourt = (index: number, val: string) => {
    const updated = [...courtItems];
    updated[index] = { ...updated[index], name: val };
    setCourtItems(updated);
  };

  const removeCourt = (index: number) => {
    if (courtItems.length <= 1) return;
    setCourtItems(courtItems.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4 py-3">
      <div className="space-y-2">
        <Label className="text-sm font-semibold">
          {t("resources.wizard.sportTypeLabel", { defaultValue: "Type" })}
        </Label>
        <div className="flex flex-wrap gap-1.5">
          {SPORT_TYPES.map((type) => (
            <Button
              variant="ghost"
              type="button"
              key={type}
              onClick={() => {
                setSportType(type);
                setCourtItems(courtItems.map((c, i) => ({ ...c, name: `${type} Court ${i + 1}` })));
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                sportType === type
                  ? "bg-nx-accent-fill text-nx-on-fill"
                  : "border border-nx-line bg-nx-surface text-nx-ink hover:bg-nx-raised"
              }`}
            >
              {t(`resources.sports.${type}`, { defaultValue: type })}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-semibold">
          {t("resources.wizard.courtsLabel", { defaultValue: "Courts & Spaces to Add" })}
        </Label>
        <p className="text-xs text-nx-ink-3">
          {t("resources.wizard.courtsHelp", {
            defaultValue: "Add the names of the courts or spaces you operate.",
          })}
        </p>

        <div className="max-h-48 space-y-2 overflow-y-auto pe-1">
          {courtItems.map((courtItem, index) => (
            <div key={courtItem.clientKey || index} className="flex items-center gap-2">
              <Input
                value={courtItem.name}
                onChange={(e) => updateCourt(index, e.target.value)}
                placeholder={t("resources.wizard.courtPlaceholder", {
                  defaultValue: "Name (e.g. Padel Court 1)",
                })}
                className="h-8 text-xs"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeCourt(index)}
                disabled={courtItems.length <= 1}
                className="h-8 w-8 p-0 text-nx-ink-3 hover:text-destructive"
                aria-label={t("resources.wizard.removeCourt", {
                  defaultValue: "Remove court",
                })}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addCourt}
          className="mt-2 gap-1 text-xs"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>
            {t("resources.wizard.addMoreCourts", {
              defaultValue: "+ Add Another Court / Space",
            })}
          </span>
        </Button>
      </div>
    </div>
  );
}
