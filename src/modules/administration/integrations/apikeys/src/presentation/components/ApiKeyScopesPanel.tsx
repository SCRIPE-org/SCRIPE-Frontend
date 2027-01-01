"use client";

import { indexApiKeyScopes } from "../../domain/entities/ApiKey";
import { useState } from "react";
import { matchesScope, permissionNames, scopeTokens } from "../viewmodels/apiKeyScopeSearch";
import { ListChecks, Pencil, Search } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useIsApiKeyFieldRestricted } from "../viewmodels/useApiKeyRestrictedFields";
import { useApiKeyEditorFocus } from "../viewmodels/useApiKeyEditorFocus";
import type { PermissionCatalogItem } from "@core/hooks/use-permission-catalog";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Alert, AlertDescription } from "@core/ui/alert";
import { ApiKeyScopePicker } from "./ApiKeyScopePicker";
import { Input } from "@core/ui/input";
import { Skeleton } from "@core/ui/skeleton";
import { resolveBilingualLabel, resolveIntlLocale } from "@core/common/utils";
import type { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";

type Permission = PermissionCatalogItem & {
  category?: string;
  descriptionEn?: string;
  descriptionAr?: string;
};

export type ScopeDraft = { baseline: string; changes: Map<string, boolean> };

interface ApiKeyScopesPanelProps {
  draftState: [ScopeDraft | null, (next: ScopeDraft | null) => void];
  detail: ApiKeyDetail;
  isUpdating: boolean;
  isSaving?: boolean;
  recovery?: string;
  onUpdateScopes: (scopes: string) => Promise<boolean> | void;
  canUpdate: boolean;
  permissions?: Permission[];
  isLoading?: boolean;
  catalogFailed?: boolean;
  catalogPaused?: boolean;
  onRetryCatalog?: () => void;
}

export function ApiKeyScopesPanel({
  draftState: [draft, setDraft],
  detail,
  isUpdating,
  isSaving = false,
  recovery,
  onUpdateScopes,
  canUpdate,
  permissions = [],
  isLoading = false,
  catalogFailed = false,
  catalogPaused = false,
  onRetryCatalog,
}: ApiKeyScopesPanelProps) {
  const { t, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const restricted = useIsApiKeyFieldRestricted();
  const changes = draft?.changes;
  const [query, setQuery] = useState("");
  const hidden = restricted("scopes");
  const known = typeof detail.scopes === "string";
  const editable = known && !hidden && canUpdate && detail.status === "active";
  const editing = editable && !!draft;
  const focus = useApiKeyEditorFocus(editing, () => {
    setQuery("");
    setDraft(null);
  });
  if (hidden) return null;

  const original = indexApiKeyScopes(detail.scopesList);
  const catalog = new Map<string, Permission>();
  for (const permission of permissions) {
    if (!permission.code) continue;
    const key = permission.code.toLowerCase();
    if (!catalog.has(key)) catalog.set(key, permission);
  }
  // A scope write replaces the whole set. Never silently rebase a draft over a grant change.
  const baseline = JSON.stringify([detail.id, [...original.keys()].sort()]);
  const grantsChanged = editing && draft.baseline !== baseline;
  const catalogChanged =
    !!changes &&
    !isLoading &&
    !catalogFailed &&
    catalog.size > 0 &&
    [...changes.keys()].some((key) => !catalog.has(key));
  const disabled =
    isUpdating ||
    isLoading ||
    catalogPaused ||
    catalogFailed ||
    !catalog.size ||
    catalogChanged ||
    grantsChanged;
  const guidance = recovery && (
    <Alert variant="warning" className="basis-full">
      <AlertDescription id="key-scopes-recovery">{recovery}</AlertDescription>
    </Alert>
  );
  const catalogNotice =
    editable &&
    (catalogPaused ? (
      <Alert variant="warning">
        <AlertDescription>{t("apikeys.guide.catalogPaused")}</AlertDescription>
      </Alert>
    ) : isLoading ? null : catalogFailed ? (
      <Alert variant="warning" className="flex flex-wrap items-center justify-between gap-2">
        <AlertDescription>{t("apikeys.scopesPanel.catalogFailed")}</AlertDescription>
        {onRetryCatalog && (
          <Button type="button" variant="outline" size="sm" onClick={onRetryCatalog}>
            {t("apikeys.error.retry")}
          </Button>
        )}
      </Alert>
    ) : !catalog.size ? (
      <p className="text-sm text-nx-ink-2">{t("apikeys.scopesPanel.catalogEmpty")}</p>
    ) : null);
  const selected = new Map(original);
  if (editing && changes && !grantsChanged) {
    for (const [key, checked] of changes) {
      // A partial catalog never authorizes the removal of an unlisted grant.
      const item = catalog.get(key);
      if (!item) continue;
      if (checked) selected.set(key, original.get(key) ?? item.code);
      else selected.delete(key);
    }
  }
  const value = [...selected.values()].join(",");
  const added = [...selected].filter(([key]) => !original.has(key)).map(([, code]) => code);
  const removed = [...original].filter(([key]) => !selected.has(key)).map(([, code]) => code);
  const requiresApproval = added.length > 0;
  const changed = requiresApproval || removed.length > 0;
  const tooLong = changed && value.length > 200;
  const canSave = editing && !disabled && changed && !requiresApproval && !tooLong;
  const saveDescription = [
    requiresApproval && "key-scopes-approval",
    recovery && "key-scopes-recovery",
  ]
    .filter(Boolean)
    .join(" ");
  const unknown = [...original.values()].filter((code) => !catalog.has(code.toLowerCase()));
  const terms = scopeTokens(query);
  const items = [...(editing ? catalog.keys() : original.keys())].map((key) => {
    const item = catalog.get(key);
    const code = (editing ? item?.code : original.get(key)) ?? key;
    const label = resolveBilingualLabel(
      item?.nameEn || item?.displayNameEn || code,
      item?.nameAr || item?.displayNameAr || item?.nameEn || item?.displayNameEn || code,
      language,
    );
    const description =
      item?.descriptionEn || item?.descriptionAr
        ? resolveBilingualLabel(
            item.descriptionEn || item.descriptionAr || "",
            item.descriptionAr || item.descriptionEn || "",
            language,
          )
        : "";
    return {
      key,
      code,
      label,
      description,
      group: item?.category || item?.module || t("apikeys.scopesPanel.other"),
    };
  });
  const rows = editing
    ? []
    : items.filter((row) =>
        matchesScope(terms, [
          row.code,
          row.label,
          row.description,
          row.group,
          ...permissionNames(catalog.get(row.key)),
        ]),
      );
  const listed = items.filter((item) => selected.has(item.key)).map((item) => item.code);
  function changeListed(codes: string[]) {
    if (!draft || !editing || disabled) return;
    const requested = new Set(codes.map((code) => code.toLowerCase()));
    const next = new Map<string, boolean>();
    for (const key of catalog.keys()) {
      const checked = requested.has(key);
      if (checked !== original.has(key)) next.set(key, checked);
    }
    setDraft({ ...draft, changes: next });
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave || detail.status !== "active") return;
    const form = event.currentTarget;
    if (await onUpdateScopes(value)) focus.close(form);
  }

  const search = (
    <div className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-nx-ink-3"
      />
      <Input
        type="search"
        className="ps-9"
        value={query}
        aria-label={t("apikeys.scopesPanel.searchPlaceholder")}
        placeholder={t("apikeys.scopesPanel.searchPlaceholder")}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault();
        }}
      />
    </div>
  );

  return (
    <Card className="flex min-w-0 flex-col gap-0 rounded-2xl">
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0 border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-4 py-3 sm:px-5">
        <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-semibold text-nx-ink">
          <ListChecks
            aria-hidden="true"
            className="size-4 shrink-0 text-nx-ink-3"
            strokeWidth={1.75}
          />
          {t("apikeys.scopesPanel.title")}
          <Badge variant="secondary" aria-live="polite">
            {known ? numbers.format(selected.size) : t("apikeys.status.unknown")}
          </Badge>
        </CardTitle>
        {editable && !editing && (
          <Button
            ref={focus.triggerRef}
            id="edit-key-scopes"
            className="gap-2"
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => {
              focus.requestFocus();
              setQuery("");
              setDraft({ baseline, changes: new Map() });
            }}
          >
            <Pencil className="size-3.5" aria-hidden="true" />
            {t("apikeys.scopesPanel.edit")}
          </Button>
        )}
      </CardHeader>
      {!known ? (
        guidance
      ) : editing ? (
        <form ref={focus.formRef} className="flex min-w-0 flex-1 flex-col" onSubmit={submit}>
          <CardContent
            aria-busy={isLoading && !catalogPaused}
            className="flex-1 space-y-3 px-4 py-4 sm:px-5"
          >
            {catalogNotice}
            {catalogChanged && (
              <Alert variant="warning">
                <AlertDescription>{t("apikeys.scopesPanel.catalogChanged")}</AlertDescription>
              </Alert>
            )}
            {grantsChanged && (
              <Alert variant="warning">
                <AlertDescription>{t("apikeys.scopesPanel.grantsChanged")}</AlertDescription>
              </Alert>
            )}
            {unknown.length > 0 && !isLoading && (
              <div className="space-y-1 rounded-nx-md bg-nx-raised p-3 text-xs text-nx-ink-2">
                <p>{t("apikeys.scopesPanel.unavailable")}</p>
                <p className="font-mono [overflow-wrap:anywhere]" dir="ltr">
                  {unknown.join(", ")}
                </p>
              </div>
            )}
            {isLoading && !catalogPaused && !catalog.size ? (
              <Skeleton shape="block" className="h-32" />
            ) : catalog.size > 0 && !grantsChanged ? (
              <ApiKeyScopePicker
                disabled={disabled}
                options={items.map(({ code, label, description, key }) => ({
                  value: code,
                  label,
                  description,
                  groupLabel: catalog.get(key)?.category,
                }))}
                permissions={[...catalog.values()]}
                selected={listed}
                retained={unknown}
                onChange={changeListed}
              />
            ) : null}
            {changed && !catalogChanged && !catalogFailed && !isLoading && (
              <section
                aria-label={t("apikeys.scopesPanel.pending")}
                className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-nx-md bg-nx-ground px-3 py-2.5 text-sm"
              >
                <h4 className="font-semibold text-nx-ink">{t("apikeys.scopesPanel.pending")}</h4>
                {(
                  [
                    ["pendingAdded", added],
                    ["pendingRemoved", removed],
                  ] as const
                ).map(
                  ([kind, codes]) =>
                    codes.length > 0 && (
                      <div key={kind} className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="me-1 text-xs font-medium text-nx-ink-2">
                          {kind === "pendingAdded"
                            ? t("apikeys.scopesPanel.pendingAdded")
                            : t("apikeys.scopesPanel.pendingRemoved")}{" "}
                          ({numbers.format(codes.length)})
                        </span>
                        {codes.map((code) => (
                          <bdi
                            dir="ltr"
                            key={code}
                            className={`min-w-0 rounded-nx-sm px-1.5 py-0.5 font-mono text-xs [overflow-wrap:anywhere] ${kind === "pendingAdded" ? "bg-nx-accent-wash text-nx-ink" : "bg-nx-surface text-nx-ink-2 line-through"}`}
                          >
                            {code}
                          </bdi>
                        ))}
                      </div>
                    ),
                )}
              </section>
            )}
            {requiresApproval && (
              <Alert variant="warning">
                <AlertDescription id="key-scopes-approval">
                  {t("apikeys.scopesPanel.approvalRequired")}
                </AlertDescription>
              </Alert>
            )}
            {changed && selected.size === 0 && (
              <p role="alert" className="text-sm text-warning">
                {t("apikeys.scopesPanel.noAccess")}
              </p>
            )}
            {tooLong && (
              <p role="alert" className="text-xs text-destructive">
                {t("apikeys.scopesPanel.tooLong")}
              </p>
            )}
          </CardContent>
          <CardFooter className="flex-wrap justify-end gap-2 border-t border-nx-line px-4 py-3">
            {guidance}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isUpdating}
              onClick={focus.cancel}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              aria-describedby={saveDescription || undefined}
              disabled={!canSave}
            >
              {isSaving ? t("common.saving") : t("common.saveChanges")}
            </Button>
          </CardFooter>
        </form>
      ) : (
        <CardContent className="space-y-3 px-4 py-4 sm:px-5">
          {catalogNotice}
          {(original.size > 5 || query) && search}
          {rows.length ? (
            <ul className="max-h-64 divide-y divide-nx-line overflow-y-auto overscroll-contain">
              {rows.map(({ code, label, description }) => (
                <li
                  key={code}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 first:pt-1 last:pb-0"
                >
                  <Badge
                    variant="secondary"
                    dir="ltr"
                    className="max-w-full whitespace-normal rounded-md border border-[color:color-mix(in_srgb,var(--nx-accent-fill)_38%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_14%,var(--nx-surface))] px-2 py-0.5 font-mono text-xs font-medium text-nx-ink [overflow-wrap:anywhere] dark:border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] dark:bg-nx-accent-wash dark:text-nx-ink"
                  >
                    {code}
                  </Badge>
                  {(label !== code || description) && (
                    <span className="min-w-0 flex-1 basis-32 text-sm text-nx-ink-2 [overflow-wrap:anywhere]">
                      {label === code ? description : label}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-nx-ink-2">
              {t(original.size ? "apikeys.scopesPanel.noPermissions" : "apikeys.scopesPanel.empty")}
            </p>
          )}
          {guidance}
        </CardContent>
      )}
    </Card>
  );
}
