"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useEffectiveQueryScope } from "@core/cache";
import { useCrudFormFields } from "@core/crud/hooks/useCrudFormFields";
import { decodeCustomFieldName } from "@core/crud/customFieldsExtension";
import { submitCrudCreate } from "@core/crud/submitCrudForm";
import { usePermissions } from "@core/hooks/use-permissions";
import { useI18n } from "@core/providers/i18n-provider";
import { apiKeyGuide, type GuideLabel } from "../apiKeyGuide";
import { ApiKeyQuotaError } from "./useApiKeyIssuance";
import { useFormLifecycleGuard } from "@core/record-experience/useFormLifecycleGuard";
import { isSudoCancelledError } from "@core/store/useSudoStore";
import { useFormErrorFocus } from "@core/ui/forms/useFormErrorFocus";
import { initializeFormData, withFieldDefaults, toSubmitData } from "@core/ui/forms/form-values";
import { validateForm } from "@core/ui/forms/form-validation";
import type { CrudConfig } from "@core/crud/crud-config";
import type { ApiKey } from "../../domain/entities/ApiKey";
import {
  isApiKeyEnvironment,
  normalizeAllowedOrigins,
  type AllowedOriginErrorCode,
  type ApiKeyEnvironment,
} from "../../domain/entities/ApiKeyMetadata";
import { normalizeApiKeyAddresses, validateApiKeyAddresses } from "./apiKeyAddresses";
import { useIsApiKeyFieldRestricted } from "./useApiKeyRestrictedFields";
import { maxApiKeyDays, noExpiry, validApiKeyDays } from "./apiKeyExpiry";
import type { useApiKeysViewModel } from "./useApiKeysViewModel";

type FieldIssue =
  | "required"
  | "invalidPhone"
  | "invalidEmail"
  | "invalidFormat"
  | "nameRequired"
  | "addressNeeded"
  | "noScopesSelected"
  | "integerRange"
  | { guide: GuideLabel }
  | { originError: AllowedOriginErrorCode }
  | { kind: "fieldLength" | "invalidDays"; max: number };

// Keep only known validation codes. Native validation text and custom pattern
// messages may use a different language from the active workspace.
function sharedIssue(key: string): FieldIssue {
  switch (key) {
    case "validation.required":
      return "required";
    case "validation.invalidPhone":
      return "invalidPhone";
    case "validation.invalidEmail":
      return "invalidEmail";
    default:
      return "invalidFormat";
  }
}

function issueText(issue: FieldIssue, t: ReturnType<typeof useI18n>["t"]) {
  switch (issue) {
    case "required":
      return t("validation.required");
    case "invalidPhone":
      return t("validation.invalidPhone");
    case "invalidEmail":
      return t("validation.invalidEmail");
    case "invalidFormat":
      return t("validation.patternMismatch");
    case "addressNeeded":
      return t("apikeys.guide.addressNeeded");
    case "nameRequired":
      return t("apikeys.settings.nameRequired");
    case "noScopesSelected":
      return t("apikeys.noScopesSelected");
    case "integerRange":
      return t("apikeys.settings.integerRange", { min: 0, max: 2147483647 });
    default:
      if ("originError" in issue) return t(`apikeys.flagship.origins.${issue.originError}`);
      if ("guide" in issue) return apiKeyGuide(t)(issue.guide);
      return issue.kind === "fieldLength"
        ? t("apikeys.guide.fieldLength", { max: issue.max })
        : t("apikeys.guide.invalidDays", { max: issue.max });
  }
}

type Values = Record<string, unknown>;
export type CreationProps = Pick<
  ReturnType<typeof useApiKeysViewModel>,
  "vm" | "catalog" | "unconfirmed" | "hasReceipt"
> & { config: CrudConfig<ApiKey> };

export const steps = ["basics", "permissions", "security", "review"] as const;
type Step = (typeof steps)[number];
function stage(name: string): Step {
  switch (name) {
    case "name":
    case "description":
    case "environment":
    case "useCase":
    case "iconKey":
    case "iconColor":
    case "ownerUserId":
      return "basics";
    case "scopes":
      return "permissions";
    case "expiryDays":
    case "rateLimitPerMinute":
    case "monthlyQuota":
    case "ipWhitelist":
    case "allowedOrigins":
    case "notifyOnExpiry":
    case "notifyOnUnusualActivity":
      return "security";
    default:
      return "review";
  }
}

export function useApiKeyCreationGuide({
  vm,
  config,
  catalog,
  unconfirmed,
  hasReceipt,
}: CreationProps) {
  const { t } = useI18n();
  const { scope } = useEffectiveQueryScope({ requireAuth: true });
  const restricted = useIsApiKeyFieldRestricted();
  const { hasPermission, hasAnyPermission } = usePermissions();
  const { dialogFields } = useCrudFormFields<ApiKey>({
    config,
    model: vm,
    hostRecord: null,
    intent: "view",
    isFieldRestricted: restricted,
    effectiveIsFieldRestricted: restricted,
  });
  const {
    createFieldsWithCustom: fields,
    customFieldsForCreate: discovery,
    writableEntityTypeKey,
  } = dialogFields;
  const defaults = config.createInitialValues ?? {};
  const lifecycle = useFormLifecycleGuard<Values>({
    tenantId: scope?.tenantScope,
    actorId: scope?.actorId,
    registryKey: "integrations.api-key",
    recordId: "create",
    disableDraftPersistence: true,
    initialValues: initializeFormData(fields, defaults),
  });
  const draft = withFieldDefaults(fields, lifecycle.values, defaults);
  const visible = fields.filter(
    (f) =>
      (!f.isVisible || f.isVisible(draft)) &&
      (!f.requiredPermission || hasPermission(f.requiredPermission)) &&
      (!f.requiredPermissions?.length || hasAnyPermission(f.requiredPermissions)),
  );
  // Restrict the review and the payload, including values entered before a grant changed.
  const values: Values = Object.fromEntries(visible.map((f) => [f.name, draft[f.name]]));
  const [listRequired, setListRequired] = useState(false);
  const [customExpiry, setCustomExpiry] = useState(false);
  const [step, setStep] = useState<Step>("basics");
  const [issues, setIssues] = useState<Record<string, FieldIssue>>({});
  const errors = Object.fromEntries(
    Object.entries(issues).map(([name, issue]) => [name, issueText(issue, t)]),
  );
  function clearIssue(name: string) {
    setIssues((previous) => {
      const remaining = { ...previous };
      delete remaining[name];
      return remaining;
    });
  }
  const [rejection, setRejection] = useState<
    ApiKeyQuotaError["translationKey"] | "apikeys.createRejected" | null
  >(null);
  const [pending, setPending] = useState(false);
  const [issued, setIssued] = useState(false);
  const submitting = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const { formRef, focusFirstErrorField } = useFormErrorFocus();
  const index = steps.indexOf(step);
  const reviewing = step === "review";
  const restrictNetwork = listRequired || !!draft.ipWhitelist;
  // Dropping a hidden limit (including zero) would widen the request at review.
  const lostRestriction =
    (restrictNetwork && !("ipWhitelist" in values)) ||
    ["rateLimitPerMinute", "monthlyQuota"].some(
      (name) => !(name in values) && String(draft[name] ?? "").trim() !== "",
    );
  const blocked =
    !("name" in values && "scopes" in values && "expiryDays" in values) || lostRestriction;
  const selected = Array.isArray(values.scopes) ? (values.scopes as string[]) : [];
  const options = visible.find((f) => f.name === "scopes")?.options ?? [];
  const available = new Set(options.map((option) => option.value));
  const ipList = String(values.ipWhitelist ?? "");
  const addresses = normalizeApiKeyAddresses(ipList);
  const stale = selected.some((code) => !available.has(code));
  const catalogNotice: GuideLabel | null = catalog.isPaused
    ? "catalogPaused"
    : catalog.isError
      ? "catalogError"
      : catalog.isPending || catalog.isFetching
        ? "catalogLoading"
        : !options.length
          ? "catalogEmpty"
          : null;
  const customNotice: GuideLabel | null = !writableEntityTypeKey
    ? null
    : discovery.error
      ? "customUnavailable"
      : !discovery.isReady
        ? "customLoading"
        : null;
  const locked = issued || unconfirmed;
  const scopeIssue: GuideLabel | null = stale
    ? "catalogChanged"
    : selected.join(",").length > 200
      ? "scopeLength"
      : null;
  const addressIssue = validateApiKeyAddresses(ipList);
  const expirySelected =
    (!customExpiry && values.expiryDays === noExpiry) ||
    validApiKeyDays(values.expiryDays, maxApiKeyDays());
  const busy = pending || vm.isCreating;
  const invalidCatalog = !issued && (reviewing || step === "permissions") && !!catalogNotice;
  const disabled =
    blocked ||
    busy ||
    unconfirmed ||
    invalidCatalog ||
    (reviewing && (!!customNotice || (!issued && !!scopeIssue)));
  const currentFields = visible.filter((field) => stage(field.name) === step);
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [step]);

  // A failed metadata save can be corrected, but must never change the issued key.
  function canChange(name: string) {
    return (
      !issued ||
      (decodeCustomFieldName(name) !== null && currentFields.some((field) => field.name === name))
    );
  }

  function change(name: string, value: unknown, extra?: Values) {
    if (busy || unconfirmed || !canChange(name)) return;
    const update = visible
      .find((f) => f.name === name)
      ?.onChange?.(value, { ...values, [name]: value, ...extra });
    lifecycle.setFieldValue(name, value);
    for (const [key, next] of Object.entries({
      ...extra,
      ...(update && typeof update === "object" ? update : {}),
    }))
      if (canChange(key)) lifecycle.setFieldValue(key, next);
    clearIssue(name);
    setRejection(null);
  }

  function chooseNetwork(value: string) {
    if (busy || locked || !("ipWhitelist" in values) || ipList) return;
    setListRequired(value === "listed");
    clearIssue("ipWhitelist");
  }

  function chooseExpiry(value: unknown) {
    if (busy || locked) return;
    const custom = value === "custom";
    setCustomExpiry(custom);
    change("expiryDays", custom ? "" : value);
  }

  function changeDays(value: string) {
    const days = value.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15));
    change("expiryDays", days);
  }

  function back(target: Step) {
    if (locked || busy || steps.indexOf(target) >= index) return;
    setIssues({});
    setRejection(null);
    setStep(target);
  }

  function cancel() {
    if (busy) return;
    const close = () => vm.setIsCreateModalOpen(false);
    if (locked) close();
    else lifecycle.guardNavigation(close);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || submitting.current) return;
    const { newErrors: sharedErrors, firstNativeInvalid } = validateForm(
      reviewing && !issued ? visible : currentFields,
      values,
      event.currentTarget,
      (key) => key,
    );
    const newErrors: Record<string, FieldIssue> = {};
    for (const [name, key] of Object.entries(sharedErrors)) newErrors[name] = sharedIssue(key);
    if (!issued) {
      for (const field of reviewing ? visible : currentFields) {
        const value = values[field.name];
        if (field.name === "name" && !String(value ?? "").trim()) newErrors.name = "nameRequired";
        if (field.name === "ipWhitelist") {
          if (addressIssue) newErrors.ipWhitelist = { guide: addressIssue };
          else if (restrictNetwork && !addresses) newErrors.ipWhitelist = "addressNeeded";
        } else if (field.name === "allowedOrigins" && typeof value === "string" && value.trim()) {
          const env: ApiKeyEnvironment = isApiKeyEnvironment(values.environment)
            ? values.environment
            : "Production";
          const normalizedOrigins = normalizeAllowedOrigins(value, env);
          if (normalizedOrigins.errors.length > 0) {
            newErrors.allowedOrigins = { originError: normalizedOrigins.errors[0].code };
          }
        } else if (field.maxLength && typeof value === "string" && value.length > field.maxLength)
          newErrors[field.name] = { kind: "fieldLength", max: field.maxLength };
        if (field.name === "expiryDays" && customExpiry) {
          const maxDays = maxApiKeyDays();
          if (!validApiKeyDays(value, maxDays))
            newErrors.expiryDays = { kind: "invalidDays", max: maxDays };
        }
        if (field.name === "scopes") {
          if (!selected.length) newErrors.scopes = "noScopesSelected";
          else if (scopeIssue) newErrors.scopes = { guide: scopeIssue };
        }
        if (
          ["rateLimitPerMinute", "monthlyQuota"].includes(field.name) &&
          value != null &&
          value !== ""
        ) {
          const n = Number(value);
          if (!Number.isInteger(n) || n < 0 || n > 2147483647)
            newErrors[field.name] = "integerRange";
        }
      }
    }
    setIssues(newErrors);
    const invalid = visible.find((f) => newErrors[f.name]);
    if (invalid) {
      setStep(stage(invalid.name));
      focusFirstErrorField(
        invalid.name === "expiryDays" && customExpiry ? "customDays" : invalid.name,
      );
      return;
    }
    if (firstNativeInvalid) {
      firstNativeInvalid.focus();
      return;
    }
    if (!reviewing) {
      setStep(steps[index + 1]);
      return;
    }
    submitting.current = true;
    setPending(true);
    setRejection(null);
    try {
      await submitCrudCreate(vm, {
        data: toSubmitData(
          visible,
          Object.fromEntries(
            Object.entries(
              "ipWhitelist" in values ? { ...values, ipWhitelist: addresses } : values,
            ).filter(([, value]) => value !== undefined),
          ),
        ),
        isRestricted: restricted,
        discovery,
        entityTypeKey: writableEntityTypeKey,
        typedCustomFieldRestrictions: config.typedCustomFieldRestrictions,
      });
    } catch (cause) {
      if (hasReceipt()) setIssued(true);
      else if (!isSudoCancelledError(cause))
        setRejection(
          cause instanceof ApiKeyQuotaError ? cause.translationKey : "apikeys.createRejected",
        );
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return {
    step,
    index,
    reviewing,
    currentFields,
    customExpiry,
    permanent: values.expiryDays === noExpiry,
    chooseExpiry,
    restrictNetwork,
    chooseNetwork,
    changeDays,
    visible,
    values,
    selected,
    options,
    permissions: catalog.data,
    addresses,
    errors,
    notice: rejection ? t(rejection) : "",
    blocked,
    lostRestriction,
    issued,
    locked,
    disabled,
    busy,
    heading,
    formRef,
    submit,
    back,
    cancel,
    change,
    discovery,
    catalogNotice,
    addressIssue,
    scopeIssue,
    expirySelected,
    customNotice,
    writableEntityTypeKey,
    dirtyGuardDialog: lifecycle.dirtyGuardDialog,
  };
}
