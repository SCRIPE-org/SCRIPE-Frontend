"use client";

import { useState } from "react";
import { matchesScope, permissionNames, scopeTokens } from "../viewmodels/apiKeyScopeSearch";
import { ListChecks, Pencil, Search } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useIsApiKeyFieldRestricted } from "../viewmodels/useApiKeyRestrictedFields";
import type { PermissionCatalogItem } from "@core/hooks/use-permission-catalog";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Checkbox } from "@core/ui/checkbox";
import { Label } from "@core/ui/label";
import { Input } from "@core/ui/input";
import { Skeleton } from "@core/ui/skeleton";
import { resolveBilingualLabel } from "@core/common/utils";
import type { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";

type Permission = PermissionCatalogItem & {
  category?: string;
  descriptionEn?: string;
  descriptionAr?: string;
};

interface ApiKeyScopesPanelProps {
  detail: ApiKeyDetail;
  isUpdating: boolean;
  isSaving?: boolean;
  recovery?: string;
  onUpdateScopes: (scopes: string) => Promise<boolean> | void;
  canUpdate: boolean;
  permissions?: Permission[];
  isLoading?: boolean;
  catalogFailed?: boolean;
  onRetryCatalog?: () => void;
}

export function ApiKeyScopesPanel({
  detail,
  isUpdating,
  isSaving = false,
  recovery,
  onUpdateScopes,
  canUpdate,
  permissions = [],
  isLoading = false,
  catalogFailed = false,
  onRetryCatalog,
}: ApiKeyScopesPanelProps) {
  const { t, language } = useI18n();
  const restricted = useIsApiKeyFieldRestricted();
  const [changes, setChanges] = useState<Map<string, boolean> | null>(null);
  const [query, setQuery] = useState("");
  if (restricted("scopes")) return null;

  // Membership is case-insensitive. Retain the first spelling of each stored grant on save.
  const original = new Map<string, string>();
  for (const code of detail.scopesList) {
    const key = code.toLowerCase();
    if (!original.has(key)) original.set(key, code);
  }
  const catalog = new Map<string, Permission>();
  for (const permission of permissions) {
    if (!permission.code) continue;
    const key = permission.code.toLowerCase();
    if (!catalog.has(key)) catalog.set(key, permission);
  }
  const editable = canUpdate && detail.status === "active";
  const editing = editable && changes !== null;
  const catalogChanged =
    editing &&
    !isLoading &&
    !catalogFailed &&
    catalog.size > 0 &&
    [...changes.keys()].some((key) => !catalog.has(key));
  const disabled = isUpdating || isLoading || catalogFailed || !catalog.size || catalogChanged;
  const guidance = recovery && (
    <Alert variant="warning" className="basis-full">
      <AlertDescription id="key-scopes-recovery">{recovery}</AlertDescription>
    </Alert>
  );
  const catalogNotice =
    editable &&
    !isLoading &&
    (catalogFailed ? (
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
  if (editing) {
    for (const [key, checked] of changes) {
      // A partial catalog never authorizes the removal of an unlisted grant.
      const item = catalog.get(key);
      if (!item) continue;
      if (checked) selected.set(key, original.get(key) ?? item.code);
      else selected.delete(key);
    }
  }
  const value = [...selected.values()].join(",");
  const changed =
    selected.size !== original.size || [...selected.keys()].some((key) => !original.has(key));
  const tooLong = changed && value.length > 200;
  const unknown = [...original.values()].filter((code) => !catalog.has(code.toLowerCase()));
  const terms = scopeTokens(query);
  const rows = [...(editing ? catalog.keys() : original.keys())]
    .map((key) => {
      const item = catalog.get(key);
      const code = (editing ? item?.code : original.get(key)) ?? key;
      const label = resolveBilingualLabel(
        item?.nameEn || item?.displayNameEn || code,
        item?.nameAr || item?.displayNameAr || item?.nameEn || item?.displayNameEn || code,
        language,
      );
      const description = item?.descriptionEn
        ? resolveBilingualLabel(
            item.descriptionEn,
            item.descriptionAr || item.descriptionEn,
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
    })
    .filter((row) =>
      matchesScope(terms, [
        row.code,
        row.label,
        row.description,
        row.group,
        ...permissionNames(catalog.get(row.key)),
      ]),
    );
  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const group = groups.get(row.group);
    if (group) group.push(row);
    else groups.set(row.group, [row]);
  }

  function toggle(keys: string[], checked: boolean) {
    if (!editing || disabled) return;
    const next = new Map(changes);
    for (const key of keys) {
      if (original.has(key) === checked) next.delete(key);
      else next.set(key, checked);
    }
    setChanges(next);
  }

  function close() {
    setQuery("");
    setChanges(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || disabled || !changed || tooLong || detail.status !== "active") return;
    if (await onUpdateScopes(value)) close();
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
    <Card className="flex min-w-0 flex-col">
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0 p-4 pb-3 sm:px-5">
        <CardTitle className="flex flex-wrap items-center gap-2 text-base font-bold">
          <ListChecks
            aria-hidden="true"
            className="size-8 rounded-nx-md bg-nx-accent-wash p-1.5 text-nx-accent"
          />
          {t("apikeys.scopesPanel.title")}
          <Badge variant="secondary" aria-live="polite">
            {selected.size}
          </Badge>
        </CardTitle>
        {editable && !editing && (
          <Button
            id="edit-key-scopes"
            className="gap-2"
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => {
              setQuery("");
              setChanges(new Map());
            }}
          >
            <Pencil className="size-3.5" aria-hidden="true" />
            {t("apikeys.scopesPanel.edit")}
          </Button>
        )}
      </CardHeader>
      {editing ? (
        <form className="flex min-w-0 flex-1 flex-col" onSubmit={submit}>
          <CardContent className="flex-1 space-y-3 px-4 pb-4 sm:px-5">
            {catalogNotice}
            {catalogChanged && (
              <Alert variant="warning">
                <AlertDescription>{t("apikeys.scopesPanel.catalogChanged")}</AlertDescription>
              </Alert>
            )}
            {search}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-nx-ink-2">
                {t("apikeys.scopesPanel.selected")} · {selected.size}
              </span>
              <div className="flex flex-wrap gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled || rows.every(({ key }) => selected.has(key))}
                  onClick={() =>
                    toggle(
                      rows.map(({ key }) => key),
                      true,
                    )
                  }
                >
                  {t("apikeys.scopesPanel.selectVisible")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled || rows.every(({ key }) => !selected.has(key))}
                  onClick={() =>
                    toggle(
                      rows.map(({ key }) => key),
                      false,
                    )
                  }
                >
                  {t("apikeys.scopesPanel.clearVisible")}
                </Button>
              </div>
            </div>
            {unknown.length > 0 && !isLoading && (
              <div className="space-y-1 rounded-nx-md bg-nx-raised p-3 text-xs text-nx-ink-2">
                <p>{t("apikeys.scopesPanel.unavailable")}</p>
                <p className="font-mono [overflow-wrap:anywhere]" dir="ltr">
                  {unknown.join(", ")}
                </p>
              </div>
            )}
            {isLoading ? (
              <Skeleton shape="block" className="h-32" />
            ) : !catalog.size ? null : rows.length === 0 ? (
              <p className="py-6 text-center text-sm text-nx-ink-2">
                {t("apikeys.scopesPanel.noPermissions")}
              </p>
            ) : (
              <div className="max-h-80 space-y-3 overflow-y-auto overscroll-contain p-1">
                {[...groups].map(([group, items]) => (
                  <fieldset key={group} className="min-w-0">
                    <legend className="mb-1 text-xs font-medium text-nx-ink-2">{group}</legend>
                    {items.map(({ key, code, label, description }) => (
                      <div
                        key={code}
                        className="flex items-start gap-2.5 rounded-nx-md px-2 py-2 hover:bg-nx-hover"
                      >
                        <Checkbox
                          id={"scope-" + code}
                          className="mt-0.5"
                          checked={selected.has(key)}
                          disabled={disabled}
                          onCheckedChange={(checked) => toggle([key], checked === true)}
                        />
                        <Label
                          htmlFor={"scope-" + code}
                          aria-disabled={disabled}
                          className="flex min-w-0 flex-1 cursor-pointer flex-col items-start gap-1 [overflow-wrap:anywhere] aria-disabled:cursor-not-allowed"
                        >
                          <bdi>{label}</bdi>
                          {label !== code && (
                            <span dir="ltr" className="font-mono text-xs text-nx-ink-2">
                              {code}
                            </span>
                          )}
                          {description && (
                            <span className="text-xs font-normal text-nx-ink-2">{description}</span>
                          )}
                        </Label>
                      </div>
                    ))}
                  </fieldset>
                ))}
              </div>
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
            <Button type="button" size="sm" variant="outline" disabled={isUpdating} onClick={close}>
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              aria-describedby={recovery ? "key-scopes-recovery" : undefined}
              disabled={!changed || tooLong || disabled}
            >
              {isSaving ? t("common.saving") : t("common.saveChanges")}
            </Button>
          </CardFooter>
        </form>
      ) : (
        <CardContent className="space-y-2 px-4 pb-4 sm:px-5">
          {catalogNotice}
          {(original.size > 1 || query) && search}
          {rows.length ? (
            <ul className="max-h-64 divide-y divide-nx-line overflow-y-auto overscroll-contain">
              {rows.map(({ code, label, description }) => (
                <li
                  key={code}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 first:pt-1 last:pb-0"
                >
                  <Badge
                    variant="success"
                    dir="ltr"
                    className="max-w-full whitespace-normal font-mono [overflow-wrap:anywhere]"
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
