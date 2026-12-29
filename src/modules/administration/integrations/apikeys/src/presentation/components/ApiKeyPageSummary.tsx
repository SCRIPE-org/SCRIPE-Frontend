import { Ban, CircleCheck, CircleHelp, Clock, KeyRound } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import type { ApiKey } from "../../domain/entities/ApiKey";

type Status = ApiKey["status"];
const options = [
  {
    status: null,
    label: "apikeys.list.all",
    icon: KeyRound,
    tone: "text-nx-accent bg-nx-accent-wash",
  },
  {
    status: "active",
    label: "apikeys.status.active",
    icon: CircleCheck,
    tone: "text-success bg-success/10",
  },
  {
    status: "expired",
    label: "apikeys.status.expired",
    icon: Clock,
    tone: "text-warning bg-warning/10",
  },
  {
    status: "revoked",
    label: "apikeys.status.revoked",
    icon: Ban,
    tone: "text-destructive bg-destructive/10",
  },
  {
    status: "unknown",
    label: "apikeys.status.unknown",
    icon: CircleHelp,
    tone: "text-nx-ink-2 bg-nx-raised",
  },
] as const;

interface ApiKeyPageSummaryProps {
  items: readonly ApiKey[];
  selected: Status | null;
  onSelect: (status: Status | null) => void;
  searching: boolean;
  paged: boolean;
}

export function ApiKeyPageSummary({
  items,
  selected,
  onSelect,
  searching,
  paged,
}: ApiKeyPageSummaryProps) {
  const { t, language } = useI18n();
  const number = new Intl.NumberFormat(language);
  const counts: Record<Status, number> = { active: 0, revoked: 0, expired: 0, unknown: 0 };
  for (const item of items) counts[item.status]++;
  const showUnknown = counts.unknown > 0 || selected === "unknown";
  return (
    <fieldset aria-label={t("apikeys.list.filter")} className="min-w-0 space-y-2">
      {(paged || searching) && (
        <p className="text-xs font-medium text-nx-ink-2">
          {t(searching ? "apikeys.list.matching" : "apikeys.list.page")}
        </p>
      )}
      <div
        className={cn(
          "grid grid-cols-2 gap-2 sm:gap-3",
          showUnknown ? "lg:grid-cols-5" : "sm:grid-cols-4",
        )}
      >
        {options.map(({ status, label, icon: Icon, tone }) => {
          if (status === "unknown" && !showUnknown) return null;
          const active = selected === status;
          return (
            <Button
              key={label}
              type="button"
              variant="outline"
              aria-pressed={active}
              onClick={() => onSelect(status)}
              className={cn(
                "h-auto min-w-0 justify-start gap-2 whitespace-normal rounded-nx-lg border-nx-line bg-nx-surface p-3 text-start sm:gap-3 sm:p-4",
                active && "border-nx-accent bg-nx-accent-wash hover:bg-nx-accent-wash",
              )}
            >
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-nx-md sm:size-10",
                  tone,
                )}
              >
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-xs font-medium text-nx-ink-2 sm:text-sm">{t(label)}</span>
                <span className="text-xl font-bold leading-none tabular-nums text-nx-ink sm:text-2xl">
                  {number.format(status === null ? items.length : counts[status])}
                </span>
              </span>
            </Button>
          );
        })}
      </div>
    </fieldset>
  );
}
