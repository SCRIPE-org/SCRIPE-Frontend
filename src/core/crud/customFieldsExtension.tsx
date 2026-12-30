/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Core-owned extension point for the CustomFields module. `src/core` does
 * import from `src/modules/*` in places today — permission constants in
 * common/types/permissions.ts, locale registration in
 * locales/module-registry.ts, component re-exports in auth/index.ts — but none
 * of those is a hook reaching into a feature module's data layer from a
 * universally-shared UI component the way GenericCrudView would need to.
 * This typed extension point keeps that specific, higher-risk boundary clean
 * rather than adding another ad-hoc case: core defines the contract; the
 * CustomFields module implements it and self-registers via one side-effect
 * import wired into src/shell/workspace-bootstrap.ts (see the CustomFields module's
 * bootstrap.ts, Task 3) — the single composition root, not core and not a
 * peer module.
 */
"use client";

import type { CrudColumn } from "./crud-columns-actions";
import type { FieldConfig } from "@core/ui/forms/generic-form";
import { useI18n } from "@core/providers/i18n-provider";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CustomFieldValidationError,
  getCustomFieldsExtension,
  registerCustomFieldsExtension,
  type BulkColumnValuesResult,
  type CustomFieldColumnDefinition,
  type CustomFieldFormControlProps,
  type CustomFieldFormConfig,
  type CustomFieldsExtensionApi,
  type CustomFieldsSectionProps,
  type CustomFieldValueTypeName,
  type HostCustomFieldsSectionProps,
  type RestrictableCustomFieldKey,
  type UseRestrictableCustomFieldKeysArgs,
  type UseRestrictableCustomFieldKeysHook,
  type UseRestrictableCustomFieldKeysResult,
} from "./customFieldsExtensionRegistry";
import {
  MaskedCustomFieldCell,
  type MaskedCustomFieldCellProps,
} from "./components/MaskedCustomFieldCell";

export {
  CustomFieldValidationError,
  getCustomFieldsExtension,
  registerCustomFieldsExtension,
  type BulkColumnValuesResult,
  type CustomFieldColumnDefinition,
  type CustomFieldFormControlProps,
  type CustomFieldFormConfig,
  type CustomFieldsExtensionApi,
  type CustomFieldsSectionProps,
  type CustomFieldValueTypeName,
  type HostCustomFieldsSectionProps,
  type RestrictableCustomFieldKey,
  type UseRestrictableCustomFieldKeysArgs,
  type UseRestrictableCustomFieldKeysHook,
  type UseRestrictableCustomFieldKeysResult,
};

export function CustomFieldsSection(props: HostCustomFieldsSectionProps) {
  const { fieldConfigs, isLoading, refetch } = useCustomFieldsFormFields(
    props.configs ? undefined : props.entityTypeKey,
    undefined,
  );
  const resolvedConfigs = props.configs ?? fieldConfigs;
  const resolvedLoading = props.isLoading ?? isLoading;
  const api = getCustomFieldsExtension();
  const Section = api?.Section;

  if (!Section) {
    if (resolvedConfigs.length === 0 && !resolvedLoading && props.emptyMessage) {
      return <p className="text-sm text-nx-ink-2">{props.emptyMessage}</p>;
    }
    return null;
  }

  return (
    <Section
      {...props}
      configs={resolvedConfigs}
      isLoading={resolvedLoading}
      isViewMode={props.isViewMode ?? props.disabled}
      onFieldCreated={props.onFieldCreated ?? (() => void refetch())}
    />
  );
}

/**
 * Every FieldConfig this extension contributes to a form is named with this
 * prefix so GenericCrudView can split a submitted form's data back into
 * "real entity fields" vs "custom-field values" without guessing. Never
 * construct this prefix inline elsewhere — always go through these two
 * functions so the encoding has exactly one definition.
 */
const CUSTOM_FIELD_NAME_PREFIX = "__cf__";

export function encodeCustomFieldName(key: string): string {
  return `${CUSTOM_FIELD_NAME_PREFIX}${key}`;
}

export function decodeCustomFieldName(name: string): string | null {
  return name.startsWith(CUSTOM_FIELD_NAME_PREFIX)
    ? name.slice(CUSTOM_FIELD_NAME_PREFIX.length)
    : null;
}

/** Normalize policies for hosts that support the typed custom-field namespace. */
export function normalizeTypedFieldRestriction(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/^cf:\s+/, "cf:");
}

/** A typed cf: restriction must never hide a native field sharing its key. */
export function isCrudFieldRestricted(
  name: string,
  isRestricted: (key: string) => boolean,
  typed = false,
): boolean {
  const key = decodeCustomFieldName(name);
  return isRestricted(key ?? name) || (typed && key !== null && isRestricted(`cf:${key}`));
}

/**
 * Normalizes a form custom-field values dictionary (which may use encoded `__cf__<key>`
 * names from `<CustomFieldsSection>` or plain field keys) into a plain-keyed dictionary
 * suitable for `CustomFieldsExtensionApi.saveValues`.
 */
export function normalizeCustomFieldValuesForSave(
  values: Record<string, unknown> | undefined | null,
): Record<string, unknown> {
  if (!values) return {};
  const normalized: Record<string, unknown> = {};
  for (const [rawKey, rawVal] of Object.entries(values)) {
    const key = decodeCustomFieldName(rawKey) ?? rawKey;
    if (!key || rawVal === undefined) continue;
    normalized[key] = rawVal === "" ? null : rawVal;
  }
  return normalized;
}

/**
 * Always calls the same primitive hooks (useState/useEffect/useCallback)
 * regardless of registration state — it only ever delegates to PLAIN ASYNC
 * FUNCTIONS on the registered extension (getFormFields), never to another
 * hook, so Rules of Hooks holds even if this fires before the CustomFields
 * module's bootstrap import has run (in which case it just returns empty).
 *
 * KNOWN INEFFICIENCY (design doc recon finding #5, verified and deliberately
 * deferred to Wave 2): GenericCrudView mounts up to THREE independent
 * instances of this hook for the same entityTypeKey (create/edit/view), each
 * with its own useState/useEffect and no cache between them. create's
 * instance calls getFormFields(key, undefined) -> getDefinitions(key); edit
 * and view's instances call getFormFields(key, ownerId) -> getValues(key,
 * ownerId) -- a different endpoint, so this is NOT three identical requests,
 * but all three independently carry overlapping definition metadata (label,
 * placeholder, options, valueType, required) with no sharing. The correct
 * fix is a shared cache, which belongs in Wave 2 once the IValueTypeHandler
 * registry (design doc §8) restructures this contract anyway --
 * building a cache against the current shape now would likely be thrown
 * away. customFieldsExtension.fetchCount.test.tsx pins today's call count so
 * Wave 2 has a concrete before/after baseline.
 */
export function useCustomFieldsFormFields(
  entityTypeKey: string | undefined,
  ownerId: string | undefined,
): {
  fieldConfigs: FieldConfig[];
  isLoading: boolean;
  hasSettled: boolean;
  isReady: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
} {
  const { language } = useI18n();
  const activeFetchSeqRef = useRef(0);
  const activeLifecycleRef = useRef<object | null>(null);
  const lifecycleInstance = useMemo(() => ({ entityTypeKey, ownerId }), [entityTypeKey, ownerId]);
  const [state, setState] = useState(() => {
    const hasExtension = Boolean(entityTypeKey && getCustomFieldsExtension());
    return {
      fieldConfigs: [] as CustomFieldFormConfig[],
      isLoading: hasExtension,
      error: null as Error | null,
      reqEntity: entityTypeKey,
      reqOwner: ownerId,
      resolvedEntity: undefined as string | undefined,
      resolvedOwner: undefined as string | undefined,
      hasResolved: !hasExtension,
    };
  });

  if (entityTypeKey !== state.reqEntity || ownerId !== state.reqOwner) {
    const hasExtension = Boolean(entityTypeKey && getCustomFieldsExtension());
    setState({
      fieldConfigs: [],
      isLoading: hasExtension,
      error: null,
      reqEntity: entityTypeKey,
      reqOwner: ownerId,
      resolvedEntity: undefined,
      resolvedOwner: undefined,
      hasResolved: !hasExtension,
    });
  }

  const fetchFields = useCallback(
    async (isRefetch = false, seq?: number, isCancelled?: () => boolean) => {
      const api = getCustomFieldsExtension();
      const targetSeq = seq ?? activeFetchSeqRef.current;
      if (!entityTypeKey || !api) {
        if (isCancelled?.() || targetSeq !== activeFetchSeqRef.current) return;
        setState((s) =>
          s.reqEntity === entityTypeKey && s.reqOwner === ownerId
            ? {
                ...s,
                fieldConfigs: [],
                isLoading: false,
                error: null,
                resolvedEntity: entityTypeKey,
                resolvedOwner: ownerId,
                hasResolved: true,
              }
            : s,
        );
        return;
      }

      if (isRefetch) {
        setState((s) =>
          s.reqEntity === entityTypeKey && s.reqOwner === ownerId
            ? { ...s, isLoading: true, error: null }
            : s,
        );
      }

      try {
        const rawConfigs = await api.getFormFields(entityTypeKey, ownerId);
        const configs = Array.isArray(rawConfigs) ? rawConfigs : [];
        if (isCancelled?.() || targetSeq !== activeFetchSeqRef.current) return;
        setState((s) =>
          s.reqEntity === entityTypeKey && s.reqOwner === ownerId
            ? {
                ...s,
                fieldConfigs: configs,
                isLoading: false,
                error: null,
                resolvedEntity: entityTypeKey,
                resolvedOwner: ownerId,
                hasResolved: true,
              }
            : s,
        );
      } catch (err) {
        if (isCancelled?.() || targetSeq !== activeFetchSeqRef.current) return;
        setState((s) =>
          s.reqEntity === entityTypeKey && s.reqOwner === ownerId
            ? {
                ...s,
                fieldConfigs: isRefetch ? s.fieldConfigs : [],
                error: err instanceof Error ? err : new Error(String(err)),
                isLoading: false,
                resolvedEntity: isRefetch ? s.resolvedEntity : undefined,
                resolvedOwner: isRefetch ? s.resolvedOwner : undefined,
                hasResolved: isRefetch ? s.hasResolved : false,
              }
            : s,
        );
      }
    },
    [entityTypeKey, ownerId],
  );

  useEffect(() => {
    let cancelled = false;
    activeLifecycleRef.current = lifecycleInstance;
    const seq = ++activeFetchSeqRef.current;
    void fetchFields(false, seq, () => cancelled);
    return () => {
      cancelled = true;
      if (activeLifecycleRef.current === lifecycleInstance) {
        activeLifecycleRef.current = null;
      }
      if (activeFetchSeqRef.current === seq) {
        activeFetchSeqRef.current += 1;
      }
    };
  }, [fetchFields, lifecycleInstance]);

  const refetch = useCallback(() => {
    if (activeLifecycleRef.current !== lifecycleInstance) {
      return Promise.resolve();
    }
    const seq = ++activeFetchSeqRef.current;
    return fetchFields(true, seq, () => activeLifecycleRef.current !== lifecycleInstance);
  }, [fetchFields, lifecycleInstance]);

  // Switching languages must not fetch the record again or reset the form.
  const fieldConfigs = useMemo(
    () =>
      state.fieldConfigs.map((field) => {
        if (!field.arabicDisplay) return field;
        const { arabicDisplay, ...config } = field;
        if (language !== "ar") return config;
        return {
          ...config,
          label: arabicDisplay.label ?? config.label,
          placeholder: arabicDisplay.placeholder ?? config.placeholder,
          description: arabicDisplay.description ?? config.description,
        };
      }),
    [state.fieldConfigs, language],
  );

  const hasTargetExtension = Boolean(entityTypeKey && getCustomFieldsExtension());
  const matchesTarget =
    !hasTargetExtension ||
    (state.hasResolved &&
      state.resolvedEntity === entityTypeKey &&
      state.resolvedOwner === ownerId);

  return {
    fieldConfigs: entityTypeKey && matchesTarget ? fieldConfigs : [],
    isLoading: hasTargetExtension && (state.isLoading || (!matchesTarget && state.error === null)),
    hasSettled: matchesTarget,
    isReady: matchesTarget && !state.isLoading && state.error === null,
    error: state.reqEntity === entityTypeKey && state.reqOwner === ownerId ? state.error : null,
    refetch,
  };
}

/**
 * "No value set" — matches GenericTable's own formatCellValue em dash, muted
 * since this is normal, not an error/loading state. Exported (Wave 2 Step
 * 2.2 Task 5) so the CustomFields module's formatCustomFieldValue.tsx can
 * reuse the exact same empty-state markup for its own Number/Date NaN
 * guards instead of duplicating this span — modules importing a component
 * from `core` is the normal, permitted dependency direction (see
 * docs/architecture/01-modularity.md's Dependency Rule), unlike the
 * core-importing-modules direction this file's own extension point exists to
 * avoid.
 */
export function EmptyCustomFieldCell() {
  return <span className="text-muted-foreground/60">—</span>;
}

function isEmptyCustomFieldValue(value: unknown): value is null | undefined | "" {
  return value === null || value === undefined || value === "";
}

export { MaskedCustomFieldCell, type MaskedCustomFieldCellProps };

/**
 * One synthesized Column<T> for a custom field, ready to spread onto a
 * screen's own columns. `render` deliberately ignores both of its arguments
 * (`value`, the raw `row[key]` lookup GenericTable always performs, and
 * `row` beyond its `id`) and instead closes over `valuesByOwnerId`, looked up
 * by `row.id` — every row type in this system has one. See the `key` cast
 * below for why `row[column.key]` being meaningless here is safe.
 */
function buildCustomFieldColumn(
  definition: CustomFieldColumnDefinition,
  valuesByOwnerId: Record<string, Record<string, unknown>>,
  language: string,
  t: (key: string, params?: Record<string, string | number>) => string,
  /** Wave 5 row 5.3 — per owner, the keys a rule hides for that record. */
  hiddenKeysByOwnerId?: Record<string, string[]> | null,
  entityTypeKey?: string,
): CrudColumn<any> {
  return {
    // Synthetic key: no row type in the host screen has a real property
    // named after a custom field's machine key. GenericTable evaluates
    // `row[column.key]` unconditionally before calling `render` (even though
    // `render` is supplied here), so the `undefined` this produces is simply
    // discarded — `render` below never reads its `value` argument. The cast
    // exists to satisfy `Column<T>`'s `key: keyof T` constraint at the call
    // site, the same "synthetic key + cast" shape used for dynamic keys
    // elsewhere in this codebase (e.g. `as keyof Settings` in
    // core/settings/merge-engine.ts).
    key: definition.key,
    label: language === "ar" && definition.labelAr ? definition.labelAr : definition.labelEn,
    // Matches the numeric-column convention already established across this
    // table (end-aligned, tabular figures) rather than inventing a new one.
    className: definition.valueType === "Number" ? "text-end tabular-nums" : undefined,
    render: (_value: unknown, row: any) => {
      // ── Wave 5 row 5.3 ──────────────────────────────────────────────────────────────────────
      //
      // PER ROW, not per column: the same field can be hidden for one record and shown for the next,
      // which is exactly why the column itself is never dropped. Rendered as the ordinary empty cell
      // rather than a distinct "hidden" marker — a field that does not apply to this record reads as
      // having no value, and a special marker would draw attention to precisely the thing the rule
      // exists to keep out of the way.
      //
      // Defence in depth only: the server has already nulled the value, so removing this changes
      // nothing about what is transmitted.
      const hiddenForRow = hiddenKeysByOwnerId?.[row?.id];
      if (hiddenForRow?.some((key) => key.toLowerCase() === definition.key.toLowerCase())) {
        return <EmptyCustomFieldCell />;
      }

      const raw = valuesByOwnerId[row?.id]?.[definition.key];
      if (isEmptyCustomFieldValue(raw)) {
        return <EmptyCustomFieldCell />;
      }

      if (
        raw === "••••••••" ||
        (definition.sensitivity !== undefined && definition.sensitivity >= 2)
      ) {
        return (
          <MaskedCustomFieldCell
            entityTypeKey={entityTypeKey}
            ownerId={row?.id}
            fieldKey={definition.key}
            initialMaskedValue={typeof raw === "string" && raw.includes("•") ? raw : "••••••••"}
            valueType={definition.valueType}
            language={language}
            t={t}
          />
        );
      }

      // Wave 2 Step 2.2 Task 5: the former inline Number/Boolean/Date/
      // Text-and-Select-fallthrough switch now lives in the CustomFields
      // module (formatCustomFieldValue.tsx) behind this extension point —
      // see formatValueForDisplay's own doc comment above for why it is
      // optional and what the String(raw) fallback below covers.
      const formatted = getCustomFieldsExtension()?.formatValueForDisplay?.(
        definition.valueType,
        raw,
        language,
        t,
      );
      return formatted !== undefined ? formatted : String(raw);
    },
  };
}

/**
 * Active custom-field definitions for entityTypeKey, synthesized into
 * ready-to-spread table Columns whose cells are pre-resolved from a single
 * bulk fetch over `ownerIds` (the caller's current page of row ids) — backs
 * GenericCrudView's dynamic custom-field table columns, the table-column
 * counterpart of useCustomFieldsFormFields above. Same unconditional-hooks
 * contract: always calls the same primitive hooks regardless of registration
 * state or entityTypeKey, so Rules of Hooks holds even before the
 * CustomFields module's bootstrap import has run (in which case it just
 * returns no columns).
 */
export function useCustomFieldColumns(
  entityTypeKey: string | undefined,
  ownerIds: string[],
): {
  columns: CrudColumn<any>[];
  isLoading: boolean;
  error: Error | null;
} {
  const { t, language } = useI18n();

  // `ownerIds` is a fresh array reference on every render (a new page of
  // viewModel.items, a new sort/filter/search) even when its CONTENTS are
  // unchanged. Depending on the array itself would refetch on every render;
  // joining it into one string reduces the dependency to a primitive that
  // only changes when the actual SET of ids changes — pagination, sort,
  // filter, search, whatever changed the page. "," cannot appear inside
  // an encrypted id, so two different id lists never collide onto one key.
  const ownerIdsKey = ownerIds.join(",");

  const [state, setState] = useState({
    definitions: [] as CustomFieldColumnDefinition[],
    valuesByOwnerId: {} as Record<string, Record<string, unknown>>,
    hiddenKeysByOwnerId: {} as Record<string, string[]>,
    isLoading: !!entityTypeKey && ownerIdsKey !== "",
    error: null as Error | null,
    reqEntity: entityTypeKey,
    reqOwnerKey: ownerIdsKey,
  });

  if (entityTypeKey !== state.reqEntity || ownerIdsKey !== state.reqOwnerKey) {
    setState((s) => ({
      ...s,
      isLoading: !!entityTypeKey && ownerIdsKey !== "",
      error: null,
      reqEntity: entityTypeKey,
      reqOwnerKey: ownerIdsKey,
    }));
  }

  const fetchColumns = useCallback(
    async (isRefetch = false) => {
      const api = getCustomFieldsExtension();
      const targetOwnerIds = ownerIdsKey ? ownerIdsKey.split(",") : [];
      if (!entityTypeKey || !api || targetOwnerIds.length === 0) {
        if (isRefetch) {
          setState((s) => ({
            ...s,
            definitions: [],
            valuesByOwnerId: {},
            hiddenKeysByOwnerId: {},
            isLoading: false,
            error: null,
          }));
        }
        return;
      }

      if (isRefetch) {
        setState((s) => ({ ...s, isLoading: true, error: null }));
      }

      try {
        const result = await api.getBulkColumnValues(entityTypeKey, targetOwnerIds);
        setState((s) => ({
          ...s,
          definitions: result.columns.slice().sort((a, b) => a.sortOrder - b.sortOrder),
          valuesByOwnerId: result.valuesByOwnerId,
          hiddenKeysByOwnerId: result.hiddenKeysByOwnerId ?? {},
          isLoading: false,
        }));
      } catch (err) {
        setState((s) => ({
          ...s,
          error: err instanceof Error ? err : new Error(String(err)),
          isLoading: false,
        }));
      }
    },
    [entityTypeKey, ownerIdsKey],
  );

  useEffect(() => {
    void fetchColumns(false);
  }, [fetchColumns]);

  const { definitions, valuesByOwnerId, hiddenKeysByOwnerId } = state;
  const columns = useMemo<CrudColumn<any>[]>(
    () =>
      definitions.map((definition) =>
        buildCustomFieldColumn(
          definition as CustomFieldColumnDefinition,
          valuesByOwnerId,
          language,
          t,
          hiddenKeysByOwnerId,
          entityTypeKey,
        ),
      ),
    [definitions, valuesByOwnerId, hiddenKeysByOwnerId, language, t, entityTypeKey],
  );

  return { columns, isLoading: state.isLoading, error: state.error };
}

/**
 * Core validation helper that delegates to the registered CustomFields extension.
 */
export function assertSelectCustomFieldValuesValid(
  fieldConfigs: FieldConfig[],
  values: Record<string, unknown>,
  t: (key: string, params?: any) => string,
): void {
  const ext = getCustomFieldsExtension();
  if (ext?.assertValuesValid) {
    ext.assertValuesValid(fieldConfigs, values, t);
    return;
  }

  for (const fc of fieldConfigs) {
    if (fc.type === "select") {
      const raw = values[fc.name] ?? fc.defaultValue ?? "";
      if (raw === undefined || raw === null) continue;
      const text = String(raw).trim();
      if (text === "") continue;
      const allowedLabels = fc.options?.map((opt) => opt.label) ?? [];
      if (!allowedLabels.includes(text)) {
        throw new CustomFieldValidationError(
          t("customField.values.selectInvalidOption", {
            value: text,
            field: fc.label ?? fc.name,
          }),
        );
      }
    } else if (fc.type === "multi-select") {
      const raw = values[fc.name] ?? fc.defaultValue ?? [];
      if (!Array.isArray(raw) || raw.length === 0) continue;
      const allowedLabels = fc.options?.map((opt) => opt.label) ?? [];
      for (const item of raw) {
        const text = String(item).trim();
        if (text !== "" && !allowedLabels.includes(text)) {
          throw new CustomFieldValidationError(
            t("customField.values.selectInvalidOption", {
              value: text,
              field: fc.label ?? fc.name,
            }),
          );
        }
      }
    }
  }
}
