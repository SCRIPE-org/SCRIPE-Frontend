import { CircleCheck, KeyRound, Layers3, ShieldAlert, ShieldOff } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Progress } from "@core/ui/progress";
import { cn, resolveIntlLocale } from "@core/common/utils";
import type { ApiKey } from "../../domain/entities/ApiKey";

type Status = ApiKey["status"];
const options = [
  { status: null, label: "apikeys.list.all", dot: null },
  { status: "active", label: "apikeys.status.active", dot: "bg-success" },
  { status: "expired", label: "apikeys.status.expired", dot: "bg-warning" },
  { status: "revoked", label: "apikeys.status.revoked", dot: "bg-destructive" },
  { status: "unknown", label: "apikeys.status.unknown", dot: "bg-nx-ink-3" },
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
      hint: t(
        searching ? "apikeys.list.matching" : paged ? "apikeys.list.page" : "apikeys.list.all",
      ),
    },
    {
      label: t("apikeys.list.active"),
      value: counts.active,
      icon: CircleCheck,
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
          className="h-1"
        />
      ),
    },
    {
      label: t("apikeys.list.unbounded"),
      value: unbounded,
      icon: ShieldAlert,
      hint: t("apikeys.list.activeOnly"),
    },
    {
      label: t("apikeys.list.ended"),
      value: counts.expired + counts.revoked,
      icon: ShieldOff,
      hint: t("apikeys.list.endedHint", {
        expired: number.format(counts.expired),
        revoked: number.format(counts.revoked),
      }),
    },
  ];
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, hint, share }) => (
          <div
            key={label}
            className="flex min-w-0 flex-col justify-between gap-2 rounded-nx-lg border border-nx-line bg-nx-surface p-4 transition-colors duration-nx-micro hover:border-nx-line-hi"
          >
            <dt className="flex items-center justify-between gap-2 text-xs font-medium text-nx-ink-2">
              <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
              <Icon
                aria-hidden="true"
                className="size-4 shrink-0 text-nx-ink-3"
                strokeWidth={1.75}
              />
            </dt>
            <dd className="flex flex-1 flex-col justify-between gap-2">
              <span className="flex flex-wrap items-baseline gap-2 text-2xl font-semibold leading-none tabular-nums text-nx-ink">
                {number.format(value)}
                {share && (
                  <bdi className="rounded-nx-sm bg-success/10 px-1.5 py-0.5 text-xs font-medium tabular-nums text-success">
                    {share}
                  </bdi>
                )}
              </span>
              <div className="flex min-h-4 items-center text-xs text-nx-ink-3">{hint}</div>
            </dd>
          </div>
        ))}
      </dl>
      <fieldset
        aria-label={t("apikeys.list.filter")}
        className="inline-flex w-full min-w-0 flex-wrap items-center gap-1 rounded-nx-md border border-nx-line bg-nx-surface p-1 sm:w-auto"
      >
        {options.map(({ status, label, dot }) => {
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
                "h-8 min-h-8 gap-1.5 rounded-nx-sm border px-3 text-xs transition-colors duration-nx-micro max-sm:min-h-9 max-sm:flex-1",
                active
                  ? "border-nx-line-hi bg-nx-raised font-semibold text-nx-ink hover:bg-nx-raised"
                  : "border-transparent font-medium text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink",
              )}
            >
              {status === null ? (
                <Layers3
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-nx-ink-3"
                  strokeWidth={1.75}
                />
              ) : (
                <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", dot)} />
              )}
              <span>{t(label)}</span>
              <bdi className="tabular-nums text-nx-ink-3">
                ({number.format(status === null ? items.length : counts[status])})
              </bdi>
            </Button>
          );
        })}
      </fieldset>
    </div>
  );
}
