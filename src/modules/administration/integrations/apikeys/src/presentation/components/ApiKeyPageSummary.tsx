import {
  Ban,
  CircleCheck,
  Zap,
  CircleHelp,
  Clock,
  KeyRound,
  ShieldAlert,
  ShieldOff,
  Layers3,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Progress } from "@core/ui/progress";
import { cn, resolveIntlLocale } from "@core/common/utils";
import type { ApiKey } from "../../domain/entities/ApiKey";

type Status = ApiKey["status"];
const options = [
  { status: null, label: "apikeys.list.all", icon: Layers3, tone: "text-nx-accent" },
  { status: "active", label: "apikeys.status.active", icon: CircleCheck, tone: "text-success" },
  { status: "expired", label: "apikeys.status.expired", icon: Clock, tone: "text-warning" },
  { status: "revoked", label: "apikeys.status.revoked", icon: Ban, tone: "text-destructive" },
  { status: "unknown", label: "apikeys.status.unknown", icon: CircleHelp, tone: "text-nx-ink-2" },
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
  const number = new Intl.NumberFormat(resolveIntlLocale(language));
  const counts: Record<Status, number> = { active: 0, revoked: 0, expired: 0, unknown: 0 };
  let unbounded = 0;
  for (const item of items) {
    const status = item.status;
    counts[status]++;
    if (status === "active" && item.expiresAt === null) unbounded++;
  }
  const metrics = [
    {
      label: t(searching || paged ? "apikeys.list.pageKeys" : "apikeys.list.total"),
      value: items.length,
      icon: KeyRound,
      tone: "text-nx-accent bg-nx-accent-fill/25",
      hint: t(
        searching ? "apikeys.list.matching" : paged ? "apikeys.list.page" : "apikeys.list.all",
      ),
    },
    {
      label: t("apikeys.list.active"),
      value: counts.active,
      icon: Zap,
      tone: "text-success bg-success/15",
      share: items.length
        ? new Intl.NumberFormat(resolveIntlLocale(language), {
            style: "percent",
            maximumFractionDigits: 1,
          }).format(counts.active / items.length)
        : undefined,
      hint: items.length > 0 && (
        <Progress
          aria-label={t("apikeys.list.active")}
          value={counts.active}
          max={items.length}
          variant="success"
          className="h-1.5"
        />
      ),
    },
    {
      label: t("apikeys.list.unbounded"),
      value: unbounded,
      icon: ShieldAlert,
      tone: "text-nx-warning-strong bg-warning/15",
      hint: t("apikeys.list.activeOnly"),
    },
    {
      label: t("apikeys.list.ended"),
      value: counts.expired + counts.revoked,
      icon: ShieldOff,
      tone: "text-nx-ink bg-nx-raised",
      hint: t("apikeys.list.endedHint", {
        expired: number.format(counts.expired),
        revoked: number.format(counts.revoked),
      }),
    },
  ];
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, tone, hint, share }, index) => (
          <div
            key={label}
            className={cn(
              "relative flex min-w-0 flex-col gap-1 rounded-nx-lg border border-nx-line bg-nx-surface p-3 sm:px-4 sm:ps-17",
              index === 0 && "border-nx-accent/50 bg-nx-accent-fill/15",
            )}
          >
            <dt className="flex items-center gap-2 text-xs font-bold leading-snug text-nx-ink xl:text-sm">
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-nx-md sm:absolute sm:start-3.5 sm:top-3.5 sm:size-10",
                  tone,
                )}
              >
                <Icon aria-hidden="true" className="size-4 sm:size-5" strokeWidth={2.25} />
              </span>
              {label}
            </dt>
            <dd className="flex flex-1 flex-col justify-between gap-1.5">
              <span className="flex flex-wrap items-baseline gap-x-2 text-2xl font-bold leading-none tabular-nums tracking-tight sm:text-3xl text-nx-ink">
                {number.format(value)}
                {share && (
                  <bdi className="text-sm font-semibold tracking-normal text-success">{share}</bdi>
                )}
              </span>
              <div className="flex min-h-4 items-center text-xs font-medium text-nx-ink-2">
                {hint}
              </div>
            </dd>
          </div>
        ))}
      </dl>
      <fieldset
        aria-label={t("apikeys.list.filter")}
        className="grid w-full min-w-0 grid-cols-2 gap-1 sm:flex sm:w-auto sm:flex-wrap sm:gap-1.5"
      >
        {options.map(({ status, label, icon: Icon, tone }) => {
          const active = selected === status;
          if (status === "unknown" && !counts.unknown && !active) return null;
          return (
            <Button
              key={label}
              type="button"
              variant="ghost"
              aria-pressed={active}
              onClick={() => onSelect(status)}
              className={cn(
                "min-h-10 gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-nx-ink sm:min-h-9 sm:px-4 sm:text-sm",
                active && "bg-nx-accent text-nx-ground hover:bg-nx-accent hover:text-nx-ground",
              )}
            >
              {status === "active" && !active ? (
                <span aria-hidden="true" className="size-2.5 rounded-full bg-success" />
              ) : (
                <Icon aria-hidden="true" className={cn("size-4", !active && tone)} />
              )}
              {t(label)}
              <bdi className="tabular-nums text-xs">
                ({number.format(status === null ? items.length : counts[status])})
              </bdi>
            </Button>
          );
        })}
      </fieldset>
    </div>
  );
}
