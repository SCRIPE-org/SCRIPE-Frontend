"use client";

import { useId, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Checkbox } from "@core/ui/checkbox";
import type { FieldOption } from "@core/ui/forms/form-field-types";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { PaginationNext, PaginationPrevious } from "@core/ui/pagination";

interface ScopeListProps {
  options: readonly FieldOption[];
  selected: readonly string[];
}

interface PickerProps extends ScopeListProps {
  onChange: (next: string[]) => void;
  disabled?: boolean;
  error?: string;
}

const pageSize = 6;
const maxLength = 200;
const previewSize = 3;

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

export function ApiKeyScopePicker({ options, selected, onChange, disabled, error }: PickerProps) {
  const { t } = useI18n();
  const id = useId();
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [chosenOnly, setChosenOnly] = useState(false);
  const [page, setPage] = useState(0);

  const catalog = new Map(options.map((item) => [item.value, item]));
  const chosen = new Set(selected);
  const withdrawn = [...chosen].filter((code) => !catalog.has(code));
  const codes = chosenOnly ? [...chosen] : [...withdrawn, ...catalog.keys()];
  const term = query.trim().toLowerCase();
  const matches = term
    ? codes.filter(
        (code) =>
          code.toLowerCase().includes(term) ||
          catalog.get(code)?.label.toLowerCase().includes(term),
      )
    : codes;
  const last = Math.max(0, Math.ceil(matches.length / pageSize) - 1);
  const current = Math.min(page, last);
  const start = current * pageSize;
  const shown = matches.slice(start, start + pageSize);
  // The server stores a comma-delimited string; separators consume the same budget as codes.
  const used = selected.join(",").length;
  const fits = (code: string) => used + (selected.length ? 1 : 0) + code.length <= maxLength;
  const limited = shown.some((code) => !chosen.has(code) && !fits(code));

  function remove(code: string) {
    // Focus would otherwise fall back to the document when the row disappears.
    if (chosenOnly || !catalog.has(code)) search.current?.focus();
    onChange(selected.filter((item) => item !== code));
  }

  return (
    <fieldset
      data-field-name="scopes"
      aria-label={t("apikeys.guide.permissions")}
      className="min-w-0 space-y-3"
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
            className="ps-9"
            placeholder={t("apikeys.scopesPanel.searchPlaceholder")}
            aria-label={t("apikeys.scopesPanel.searchPlaceholder")}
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
        </div>
        <div className="flex max-w-full flex-wrap gap-1 rounded-nx-md border border-nx-line bg-nx-ground p-0.5">
          {[false, true].map((only) => (
            <Button
              key={String(only)}
              type="button"
              size="sm"
              aria-pressed={chosenOnly === only}
              variant={chosenOnly === only ? "secondary" : "ghost"}
              className="gap-2 px-2.5"
              onClick={() => {
                setChosenOnly(only);
                setPage(0);
              }}
            >
              {t(only ? "apikeys.guide.scopeSelected" : "apikeys.guide.scopeAll")}
              <span className="text-xs tabular-nums text-nx-ink-2">
                {only ? chosen.size : catalog.size + withdrawn.length}
              </span>
            </Button>
          ))}
        </div>
      </div>
      {error && (
        <p role="alert" id={id + "-error"} className="text-sm text-destructive">
          {error}
        </p>
      )}
      <output className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums text-nx-ink-2">
        <span>
          {t("apikeys.guide.scopeMatches")}{" "}
          <bdi dir="ltr">
            {matches.length ? start + 1 + "–" + (start + shown.length) + " / " : ""}
            {matches.length}
          </bdi>
        </span>
        <span>
          {t("apikeys.guide.scopeBudget")}{" "}
          <bdi dir="ltr" className="font-semibold text-nx-ink">
            {used} / {maxLength}
          </bdi>
        </span>
      </output>
      {limited && (
        <p id={id + "-limit"} className="text-sm text-nx-ink-2">
          {t("apikeys.guide.scopeLimit")}
        </p>
      )}
      {shown.length ? (
        <ul className="grid min-w-0 gap-2.5 sm:grid-cols-2">
          {shown.map((code, index) => {
            const option = catalog.get(code);
            const checked = chosen.has(code);
            const over = !checked && !fits(code);
            const locked = disabled || over || (!checked && option?.disabled);
            const rowId = id + "-" + (start + index);
            return (
              <li
                key={code}
                className={`min-w-0 overflow-hidden rounded-nx-lg border transition-colors motion-reduce:transition-none ${checked ? "border-nx-accent/50 bg-nx-accent-fill/10" : "border-nx-line bg-nx-surface hover:border-nx-line-hi"}`}
              >
                {option ? (
                  <div className="flex h-full items-center gap-3 ps-3.5">
                    <Checkbox
                      id={rowId}
                      disabled={locked}
                      checked={checked}
                      aria-describedby={over ? id + "-limit" : undefined}
                      onCheckedChange={(next) => {
                        if (locked) return;
                        if (next === true && !checked) onChange([...selected, code]);
                        if (next === false && checked) remove(code);
                      }}
                    />
                    <Label
                      htmlFor={rowId}
                      className={
                        locked
                          ? "min-w-0 flex-1 py-3 pe-3"
                          : "min-w-0 flex-1 cursor-pointer py-3 pe-3"
                      }
                    >
                      <span className="flex min-w-0 flex-col items-start gap-1.5 text-start [overflow-wrap:anywhere]">
                        {option.label && option.label !== code && (
                          <bdi className="text-sm font-semibold text-nx-ink">{option.label}</bdi>
                        )}
                        <bdi
                          dir="ltr"
                          className={`max-w-full rounded-full border px-2 py-0.5 font-mono text-xs ${checked ? "border-nx-accent/30 bg-nx-surface text-nx-accent" : "border-nx-line bg-nx-ground text-nx-ink-2"}`}
                        >
                          {code}
                        </bdi>
                      </span>
                    </Label>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 px-3 py-2">
                    <ScopeName code={code} label={t("apikeys.guide.scopeUnavailable")} />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      disabled={disabled}
                      aria-label={t("apikeys.guide.remove", { code })}
                      onClick={() => remove(code)}
                    >
                      <X className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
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
      {last > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-1">
          <PaginationPrevious disabled={!current} onClick={() => setPage(current - 1)} />
          <bdi dir="ltr" className="text-xs tabular-nums text-nx-ink-2">
            {current + 1} / {last + 1}
          </bdi>
          <PaginationNext disabled={current === last} onClick={() => setPage(current + 1)} />
        </div>
      )}
    </fieldset>
  );
}

export function ApiKeyScopeReview({ options, selected }: ScopeListProps) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const labels = new Map(options.map((option) => [option.value, option.label]));
  return (
    <div className="space-y-2">
      <ul id={id} className="divide-y divide-nx-line">
        {(expanded ? selected : selected.slice(0, previewSize)).map((code) => (
          <li key={code} className="py-1.5">
            <ScopeName
              code={code}
              label={labels.get(code) ?? t("apikeys.guide.scopeUnavailable")}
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
