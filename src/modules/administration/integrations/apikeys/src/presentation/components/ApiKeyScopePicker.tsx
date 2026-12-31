"use client";

import { resolveIntlLocale } from "@core/common/utils";
import { useId, useRef, useState } from "react";
import {
  Activity,
  ArrowUpFromLine,
  Banknote,
  Blocks,
  Briefcase,
  Building,
  Clock,
  List,
  Network,
  Plug,
  TextCursorInput,
  UserCheck,
  UserPlus,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  ChartColumn,
  Check,
  ChevronDown,
  ClipboardCheck,
  ContactRound,
  Database,
  FileClock,
  KeyRound,
  Layers,
  Link2,
  LockKeyhole,
  Minus,
  Plus,
  ReceiptText,
  Search,
  Settings2,
  ShieldCheck,
  Users,
  Webhook,
  X,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import {
  groupScopes,
  scopeResource,
  type ScopeGroup,
  type ScopeOption,
} from "../viewmodels/apiKeyScopeSearch";
import { Input } from "@core/ui/input";
import type { PermissionCatalogItem } from "@core/hooks/use-permission-catalog";
import { Pagination, PaginationNext, PaginationPrevious } from "@core/ui/pagination";

interface ScopeListProps {
  permissions?: readonly PermissionCatalogItem[];
  options: readonly ScopeOption[];
  selected: readonly string[];
}

interface PickerProps extends ScopeListProps {
  onChange: (next: string[]) => void;
  /** Only the existing-key editor supports a visible-page action and retained, unlisted scopes. */
  retained?: readonly string[];
  disabled?: boolean;
  error?: string;
}

const pageSize = 6;
const maxLength = 200;
const previewSize = 5;

function ScopeName({ code, label }: { code: string; label?: string }) {
  return (
    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-0.5 text-start leading-snug [overflow-wrap:anywhere]">
      {label && label !== code && <bdi className="text-sm font-medium text-nx-ink">{label}</bdi>}
      <bdi
        dir="ltr"
        className="max-w-full rounded-nx-sm bg-nx-ground px-1.5 py-0.5 font-mono text-xs text-nx-ink-2"
      >
        {code}
      </bdi>
    </span>
  );
}

function ScopePages({
  label,
  current,
  last,
  onPage,
}: {
  label: string;
  current: number;
  last: number;
  onPage: (page: number) => void;
}) {
  const { t, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  if (!last) return null;
  return (
    <Pagination
      aria-label={label}
      className="mt-2 items-center justify-between gap-1 border-t border-nx-line pt-1"
    >
      <PaginationPrevious
        className="shrink-0 px-1.5"
        aria-label={t("table.previousPage") + " · " + label}
        disabled={!current}
        onClick={() => onPage(current - 1)}
      />
      <span
        aria-live="polite"
        aria-atomic="true"
        className="flex min-w-0 flex-col items-center text-xs leading-tight text-nx-ink-2"
      >
        <bdi className="max-w-full truncate font-semibold">{label}</bdi>
        <bdi dir="ltr" className="tabular-nums">
          {numbers.format(current + 1)} / {numbers.format(last + 1)}
        </bdi>
      </span>
      <PaginationNext
        className="shrink-0 px-1.5"
        aria-label={t("table.nextPage") + " · " + label}
        disabled={current === last}
        onClick={() => onPage(current + 1)}
      />
    </Pagination>
  );
}

// Only the resource identifier determines the symbol. Translations and grants are independent.
const resourceIcons = new Map<string, LucideIcon>([
  ["integrations", Plug],
  ["reservations", CalendarDays],
  ["facilities", Building],
  ["analytics-events", Activity],
  ["custom-fields", TextCursorInput],
  ["receivables", ReceiptText],
  ["payments", Banknote],
  ["attendance-records", UserCheck],
  ["work-schedules", CalendarClock],
  ["departments", Network],
  ["teams", Users],
  ["work-items", List],
  ["leads", UserPlus],
  ["opportunities", Briefcase],
  ["accounts", Building2],
  ["activities", Clock],
  ["reports", ChartColumn],
  ["analytics", ChartColumn],
  ["exports", ArrowUpFromLine],
  ["bookings", CalendarDays],
  ["schedules", CalendarClock],
  ["attendance", ClipboardCheck],
  ["events", CalendarRange],
  ["invoices", ReceiptText],
  ["venues", Building2],
  ["venue", Building2],
  ["organizations", Building2],
  ["activity", Activity],
  ["audit", FileClock],
  ["data", Database],
  ["members", Users],
  ["users", Users],
  ["contacts", ContactRound],
  ["roles", ShieldCheck],
  ["permissions", LockKeyhole],
  ["apikeys", KeyRound],
  ["webhooks", Webhook],
  ["connections", Link2],
  ["apps", Blocks],
  ["settings", Settings2],
]);

function resourceIcon(resource?: string) {
  return resourceIcons.get(resource?.split(".").at(-1)?.toLowerCase() ?? "") ?? Layers;
}

function ScopeSymbol({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />;
}

function ScopeCard({
  group,
  catalog,
  chosen,
  disabled,
  fits,
  toggle,
  onFocusGroup,
  showLabels,
  limitId,
  edit,
}: {
  edit?: {
    selected: readonly string[];
    retained: readonly string[];
    onChange: PickerProps["onChange"];
    remove: (codes: readonly string[]) => void;
  };
  group: ScopeGroup;
  catalog: Map<string, ScopeOption>;
  chosen: Set<string>;
  disabled?: boolean;
  fits: (code: string) => boolean;
  toggle: (code: string) => void;
  onFocusGroup?: () => void;
  showLabels: boolean;
  limitId: string;
}) {
  const { t, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const id = useId();
  const [open, setOpen] = useState(true);
  const [page, setPage] = useState(0);
  const last = Math.max(0, Math.ceil(group.matches.length / pageSize) - 1);
  const current = Math.min(page, last);
  const visible = group.matches.slice(current * pageSize, (current + 1) * pageSize);
  const additions = edit
    ? visible.filter((code) => !chosen.has(code) && !catalog.get(code)?.disabled)
    : [];
  const bulkValue = edit ? [...edit.selected, ...additions] : [];
  const bulkTooLong = edit && [...bulkValue, ...edit.retained].join(",").length > maxLength;
  const active = group.count > 0;
  const Selection = group.count === group.total ? Check : Minus;
  const preview = !showLabels
    ? group.matches
        .slice(0, 2)
        .map((code) => catalog.get(code)?.label)
        .filter((label, i) => label && label !== group.matches[i])
        .join(" · ")
    : "";
  const subtitle = [
    group.module !== group.title && group.module,
    preview && (group.matches.length > 2 ? preview + " …" : preview),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <li
      className={`group/scope min-w-0 flex-1 basis-full rounded-xl border p-3.5 transition-colors duration-nx-micro sm:basis-[calc(50%-0.375rem)] ${active ? "border-[color:color-mix(in_srgb,var(--nx-accent-fill)_55%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_10%,var(--nx-surface))] dark:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_40%,transparent)] dark:bg-nx-accent-wash" : "border-[color:color-mix(in_srgb,var(--nx-line)_75%,transparent)] bg-nx-surface hover:border-nx-line-hi"}`}
    >
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-auto min-w-0 flex-1 justify-start gap-2.5 whitespace-normal p-0 text-start"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          <span className="shrink-0 text-nx-ink-3">
            <ScopeSymbol icon={resourceIcon(group.resource)} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col items-start [overflow-wrap:anywhere]">
            <bdi className="max-w-full text-sm font-semibold text-nx-ink ltr:first-letter:uppercase">
              {group.title}
            </bdi>
            {subtitle && (
              <bdi
                className="max-w-full truncate text-xs font-normal text-nx-ink-3"
                title={subtitle}
              >
                {subtitle}
              </bdi>
            )}
          </span>
          {active && (
            <span
              aria-hidden="true"
              className="grid size-4 shrink-0 place-items-center rounded bg-nx-accent-fill text-nx-on-fill"
            >
              <Selection className="size-3" strokeWidth={3} />
            </span>
          )}
          <bdi
            dir="ltr"
            className="whitespace-nowrap text-xs font-medium tabular-nums text-nx-ink-2"
          >
            {numbers.format(group.count)} / {numbers.format(group.total)}
          </bdi>
          <ChevronDown
            aria-hidden="true"
            className={
              open ? "size-4 text-nx-ink-3" : "size-4 -rotate-90 text-nx-ink-3 rtl:rotate-90"
            }
          />
        </Button>
        {onFocusGroup && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 shrink-0 opacity-0 transition-opacity duration-nx-micro group-hover/scope:opacity-100 group-focus-within/scope:opacity-100 focus-visible:opacity-100"
            aria-label={t("apikeys.guide.searchWithin", { group: group.title })}
            title={t("apikeys.guide.searchWithin", { group: group.title })}
            onClick={onFocusGroup}
          >
            <Search aria-hidden="true" className="size-3.5 text-nx-ink-3" />
          </Button>
        )}
      </div>
      <div id={id} hidden={!open}>
        <div
          className={showLabels ? "mt-2 grid gap-1.5" : "mt-1.5 flex flex-wrap gap-1.5 sm:ps-11"}
        >
          {visible.map((code) => {
            const option = catalog.get(code);
            const checked = chosen.has(code);
            const over = !checked && !fits(code);
            const Mark = checked ? X : Plus;
            const label = option?.label !== code ? option?.label : undefined;
            return (
              <Button
                type="button"
                key={code}
                id={"scope-" + code}
                title={option?.description || label}
                variant="outline"
                size="sm"
                role={option ? "checkbox" : undefined}
                aria-checked={option ? checked : undefined}
                aria-label={option ? undefined : t("apikeys.guide.remove", { code })}
                aria-describedby={over ? limitId : undefined}
                disabled={disabled || over || (!checked && option?.disabled)}
                onClick={() => toggle(code)}
                className={`h-auto min-h-9 min-w-0 max-w-full justify-between gap-2 whitespace-normal rounded-md px-2.5 text-start transition-colors duration-nx-micro ${showLabels ? "w-full py-1.5" : "py-1 pointer-fine:min-h-7"} ${checked ? "border-[color:color-mix(in_srgb,var(--nx-accent-fill)_55%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_14%,var(--nx-surface))] text-nx-ink hover:bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_18%,var(--nx-surface))] dark:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_40%,transparent)] dark:bg-nx-accent-wash" : "border-[color:color-mix(in_srgb,var(--nx-line)_75%,transparent)] bg-nx-surface text-nx-ink-2 hover:border-nx-line-hi hover:text-nx-ink"}`}
              >
                <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 [overflow-wrap:anywhere]">
                  {label && (
                    <bdi className={showLabels ? "text-sm font-medium text-nx-ink" : "sr-only"}>
                      {label}
                    </bdi>
                  )}
                  <bdi
                    className={
                      showLabels && label
                        ? "font-mono text-xs text-nx-ink-2"
                        : "font-mono text-xs font-medium leading-tight"
                    }
                    dir="ltr"
                  >
                    {code}
                  </bdi>
                  {option?.description && showLabels && (
                    <bdi className="basis-full text-xs font-normal text-nx-ink-2">
                      {option.description}
                    </bdi>
                  )}
                </span>
                <Mark className="size-3.5 shrink-0" aria-hidden="true" />
              </Button>
            );
          })}
        </div>
        {edit && (
          <div className="mt-2 flex flex-wrap items-center justify-end gap-1">
            {bulkTooLong && (
              <span id={id + "-bulk-limit"} className="me-auto text-xs text-nx-ink-2">
                {t("apikeys.scopesPanel.pageLimit")}
              </span>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled || !additions.length || bulkTooLong}
              aria-describedby={bulkTooLong ? id + "-bulk-limit" : undefined}
              onClick={() => edit.onChange(bulkValue)}
            >
              {t("apikeys.scopesPanel.selectVisible")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled || visible.every((code) => !chosen.has(code))}
              onClick={() => edit.remove(visible)}
            >
              {t("apikeys.scopesPanel.clearVisible")}
            </Button>
          </div>
        )}
        <ScopePages label={group.title} current={current} last={last} onPage={setPage} />
      </div>
    </li>
  );
}

export function ApiKeyScopePicker({
  options,
  permissions = [],
  selected,
  onChange,
  retained,
  disabled,
  error,
}: PickerProps) {
  const { t, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const id = useId();
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [chosenOnly, setChosenOnly] = useState(false);
  const [page, setPage] = useState(0);

  const catalog = new Map(options.map((item) => [item.value, item]));
  const chosen = new Set(selected);
  const [focused, setFocused] = useState<{
    key: string;
    query: string;
    page: number;
    chosenOnly: boolean;
  } | null>(null);
  const groupKey = focused?.key;
  const { groups, withdrawn } = groupScopes(
    catalog,
    permissions,
    chosen,
    query,
    chosenOnly,
    t("apikeys.scopesPanel.other"),
    t("apikeys.guide.scopeUnavailable"),
    t,
  );
  const active = groupKey ? groups.get(groupKey) : undefined;
  const groupTitle = active?.title ?? t("apikeys.guide.scopeUnavailable");
  const matches = [...groups.values()].filter(
    (g) => g.matches.length && (!focused || g === active),
  );
  const exact = query.trim().toLowerCase();
  const exactGroup = exact ? matches.findIndex((g) => g.matches[0]?.toLowerCase() === exact) : -1;
  if (exactGroup > 0) matches.unshift(...matches.splice(exactGroup, 1));
  const matchCount = matches.reduce((sum, g) => sum + g.matches.length, 0);
  const placeholder = focused
    ? t("apikeys.guide.searchWithin", { group: groupTitle })
    : t(retained ? "apikeys.scopesPanel.searchPlaceholder" : "apikeys.guide.scopeSearch");
  function focusGroup(key: string | null) {
    if (key !== null) {
      setFocused({ key, query, page, chosenOnly });
      setQuery("");
      setPage(0);
    } else if (focused) {
      setQuery(focused.query);
      setPage(focused.page);
      setChosenOnly(focused.chosenOnly);
      setFocused(null);
    }
    search.current?.focus();
  }
  const last = Math.max(0, Math.ceil(matches.length / pageSize) - 1);
  const current = Math.min(page, last);
  const start = current * pageSize;
  const shown = matches.slice(start, start + pageSize);
  // The server stores a comma-delimited string; separators consume the same budget as codes.
  const used = [...selected, ...(retained ?? [])].join(",").length;
  const fits = (code: string) => used + (used ? 1 : 0) + code.length <= maxLength;
  const limited = shown.some((group) =>
    group.matches.some((code) => !chosen.has(code) && !fits(code)),
  );

  function remove(codes: readonly string[]) {
    // Focus would otherwise fall back to the document when the row disappears.
    if (chosenOnly || codes.some((code) => !catalog.has(code))) search.current?.focus();
    onChange(selected.filter((item) => !codes.includes(item)));
  }

  return (
    <fieldset
      data-field-name="scopes"
      aria-label={t("apikeys.guide.permissions")}
      className="min-w-0 space-y-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-48">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-nx-ink-2"
          />
          <Input
            id="scopes"
            ref={search}
            type="search"
            className="bg-nx-surface px-9 [&::-webkit-search-cancel-button]:hidden"
            placeholder={placeholder}
            aria-label={placeholder}
            aria-invalid={!!error}
            aria-describedby={error ? id + "-error" : undefined}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) e.preventDefault();
            }}
          />
          {query && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="absolute end-1 top-1/2 size-8 -translate-y-1/2 p-0"
              aria-label={t("apikeys.guide.clearScopeSearch")}
              onClick={() => {
                setQuery("");
                setPage(0);
                search.current?.focus();
              }}
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
        <div className="flex max-w-full flex-wrap gap-1 rounded-nx-md border border-nx-line bg-nx-surface p-0.5">
          {[false, true].map((only) => (
            <Button
              key={String(only)}
              type="button"
              size="sm"
              aria-pressed={chosenOnly === only}
              variant={chosenOnly === only ? "secondary" : "ghost"}
              className={
                chosenOnly === only
                  ? "gap-2 rounded-nx-sm bg-nx-raised px-2.5 font-semibold text-nx-ink hover:bg-nx-raised"
                  : "gap-2 rounded-nx-sm px-2.5 font-medium text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
              }
              onClick={() => {
                setChosenOnly(only);
                setPage(0);
              }}
            >
              {focused
                ? t(only ? "apikeys.guide.scopeGroupSelected" : "apikeys.guide.scopeGroupAll")
                : t(only ? "apikeys.guide.scopeSelected" : "apikeys.guide.scopeAll")}{" "}
              <span className="text-xs tabular-nums text-nx-ink-2">
                {numbers.format(
                  focused
                    ? only
                      ? (active?.count ?? 0)
                      : (active?.total ?? 0)
                    : only
                      ? chosen.size
                      : catalog.size + withdrawn.length,
                )}
              </span>
            </Button>
          ))}
        </div>
      </div>
      {focused && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="max-w-full"
          onClick={() => focusGroup(null)}
        >
          <bdi className="truncate">
            {t("apikeys.guide.scopeGroups")} · {groupTitle}
          </bdi>
          <X className="size-4" aria-hidden="true" />
        </Button>
      )}
      {error && (
        <p role="alert" id={id + "-error"} className="text-sm text-destructive">
          {error}
        </p>
      )}
      <output className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums text-nx-ink-2">
        <span>
          {t("apikeys.guide.scopeMatches")} <bdi dir="ltr">{numbers.format(matchCount)}</bdi>
          <span className="mx-1.5" aria-hidden="true">
            ·
          </span>
          {focused ? (
            <>
              {t("apikeys.guide.scopeTotalSelected")}{" "}
              <bdi dir="ltr">{numbers.format(chosen.size)}</bdi>
            </>
          ) : (
            <>
              {t("apikeys.guide.scopeGroups")} {numbers.format(matches.length)}
            </>
          )}
        </span>
        <span>
          {t("apikeys.guide.scopeBudget")}{" "}
          <bdi dir="ltr" className="font-semibold text-nx-ink">
            {numbers.format(used)} / {numbers.format(maxLength)}
          </bdi>
        </span>
      </output>
      {limited && (
        <p id={id + "-limit"} className="text-sm text-nx-ink-2">
          {t("apikeys.guide.scopeLimit")}
        </p>
      )}
      {shown.length ? (
        <ul className="flex min-w-0 flex-wrap items-start gap-3">
          {shown.map((group) => (
            <ScopeCard
              key={JSON.stringify([group.key, query, chosenOnly, groupKey])}
              group={group}
              catalog={catalog}
              chosen={chosen}
              disabled={disabled}
              fits={fits}
              limitId={id + "-limit"}
              edit={
                retained && shown.length === 1
                  ? { retained, selected, onChange, remove }
                  : undefined
              }
              showLabels={!!active || !!query.trim() || chosenOnly || shown.length === 1}
              onFocusGroup={active ? undefined : () => focusGroup(group.key)}
              toggle={(code) => {
                if (disabled) return;
                if (chosen.has(code)) remove([code]);
                else if (catalog.has(code) && fits(code)) onChange([...selected, code]);
              }}
            />
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-nx-ink-2">
          {t(
            chosenOnly && !chosen.size
              ? "apikeys.guide.scopeEmpty"
              : "apikeys.scopesPanel.noPermissions",
          )}
        </p>
      )}
      <ScopePages
        label={t("apikeys.guide.scopeGroups")}
        current={current}
        last={last}
        onPage={setPage}
      />
    </fieldset>
  );
}

export function ApiKeyScopeReview({ options, selected, permissions = [] }: ScopeListProps) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const catalog = new Map(options.map((option) => [option.value, option]));
  const byCode = new Map(permissions.map((item) => [item.code, item]));
  return (
    <div className="space-y-2">
      <ul id={id} className="divide-y divide-nx-line">
        {(expanded ? selected : selected.slice(0, previewSize)).map((code) => (
          <li key={code} className="flex items-center gap-2 py-1.5 text-nx-ink-2">
            <ScopeSymbol
              icon={resourceIcon(
                catalog.has(code)
                  ? scopeResource(code, catalog.get(code), byCode.get(code))
                  : undefined,
              )}
            />
            <ScopeName
              code={code}
              label={catalog.get(code)?.label ?? t("apikeys.guide.scopeUnavailable")}
            />
          </li>
        ))}
      </ul>
      {selected.length > previewSize && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-controls={id}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {t(expanded ? "apikeys.guide.scopeLess" : "apikeys.guide.scopeMore")}
          <ChevronDown aria-hidden="true" className={expanded ? "size-4 rotate-180" : "size-4"} />
        </Button>
      )}
    </div>
  );
}
