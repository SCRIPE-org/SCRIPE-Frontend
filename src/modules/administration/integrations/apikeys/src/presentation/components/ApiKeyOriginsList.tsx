"use client";

import { useRef, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import {
  API_KEY_ALLOWED_ORIGINS_MAX_ENTRIES,
  normalizeAllowedOrigins,
  splitAllowedOriginsInput,
  validateAllowedOrigin,
  type ApiKeyEnvironment,
} from "../../domain/entities/ApiKeyMetadata";

interface ApiKeyOriginsListProps {
  value: string;
  onChange: (value: string) => void;
  environment?: ApiKeyEnvironment;
  id?: string;
  error?: string;
  disabled?: boolean;
  showLabel?: boolean;
}

/**
 * Browser CORS Allowed Origins chip-input list (`dir="ltr"`).
 * Enforces environment-scoped HTTPS policy (loopback HTTP allowed for Development only),
 * blocks wildcards/paths/queries/userinfo, and positions trailing status icons physically
 * (`right-0 pr-3` / `pr-9`) so RTL pages never overlap `https://`.
 */
export function ApiKeyOriginsList({
  value,
  onChange,
  environment = "Production",
  id = "allowedOrigins",
  error,
  disabled = false,
  showLabel = true,
}: ApiKeyOriginsListProps) {
  const { t } = useI18n();
  const fieldRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const entries = splitAllowedOriginsInput(value);
  const draftCheck = draft.trim() ? validateAllowedOrigin(draft.trim(), environment) : null;
  const isDraftValid = Boolean(draftCheck?.ok);
  const message = error || localError;

  function commitEntries(nextEntries: string[]) {
    const normalized = normalizeAllowedOrigins(nextEntries, environment);
    if (normalized.errors.length > 0) {
      setLocalError(t(`apikeys.flagship.origins.${normalized.errors[0].code}`));
      return false;
    }
    setLocalError(null);
    onChange(normalized.serialized ?? "");
    return true;
  }

  function addRaw(raw: string) {
    if (disabled) return;
    const incoming = splitAllowedOriginsInput(raw);
    if (!incoming.length) return;
    if (commitEntries([...entries, ...incoming])) {
      setDraft("");
    }
    fieldRef.current?.focus();
  }

  function removeAt(index: number) {
    if (disabled) return;
    const remaining = entries.filter((_, i) => i !== index);
    setLocalError(null);
    onChange(remaining.join(","));
    fieldRef.current?.focus();
  }

  return (
    <div className="min-w-0 space-y-2 sm:col-span-2" data-field-name={id}>
      {showLabel && (
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor={id}>{t("apikeys.flagship.origins.title")}</Label>
          <bdi dir="ltr" className="text-xs tabular-nums text-nx-ink-2">
            {entries.length}/{API_KEY_ALLOWED_ORIGINS_MAX_ENTRIES}
          </bdi>
        </div>
      )}

      {entries.length > 0 && (
        <ul className="flex min-w-0 flex-wrap gap-2">
          {entries.map((origin, index) => (
            <li
              key={`${origin}-${index}`}
              className="flex min-w-0 max-w-full items-center gap-1 rounded-nx-sm border border-nx-line bg-nx-raised ps-2.5"
            >
              <bdi dir="ltr" className="min-w-0 font-mono text-xs [overflow-wrap:anywhere]">
                {origin}
              </bdi>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-8 shrink-0"
                disabled={disabled}
                aria-label={t("apikeys.flagship.origins.remove", { origin })}
                onClick={() => removeAt(index)}
              >
                <X aria-hidden="true" className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex min-w-0 flex-wrap gap-2">
        <div className="relative min-w-0 flex-1 basis-60">
          <Input
            id={id}
            ref={fieldRef}
            disabled={disabled}
            dir="ltr"
            className="min-w-0 w-full pr-9 font-mono text-xs bg-nx-surface"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={t("apikeys.flagship.origins.placeholder")}
            value={draft}
            aria-invalid={Boolean(message)}
            aria-describedby={message ? `${id}-hint ${id}-error` : `${id}-hint`}
            onChange={(event) => {
              setDraft(event.target.value);
              if (localError) setLocalError(null);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              addRaw(draft);
            }}
            onPaste={(event) => {
              const text = event.clipboardData.getData("text/plain");
              if (!/[,،\r\n]/.test(text)) return;
              event.preventDefault();
              addRaw(text);
            }}
          />
          {isDraftValid && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-nx-success"
            >
              <Check className="size-4" strokeWidth={2.25} />
            </span>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={disabled || !draft.trim()}
          onClick={() => addRaw(draft)}
          className="gap-1.5"
        >
          <Plus aria-hidden="true" className="size-4" />
          {t("apikeys.flagship.origins.add")}
        </Button>
      </div>

      <div id={`${id}-hint`} className="space-y-1 text-xs leading-relaxed text-nx-ink-2">
        <p>{t("apikeys.flagship.origins.hint")}</p>
        <p className="text-nx-ink-3">{t("apikeys.flagship.origins.enforcedHint")}</p>
      </div>

      {message && (
        <p role="alert" id={`${id}-error`} className="text-xs font-medium text-destructive">
          {message}
        </p>
      )}
    </div>
  );
}
