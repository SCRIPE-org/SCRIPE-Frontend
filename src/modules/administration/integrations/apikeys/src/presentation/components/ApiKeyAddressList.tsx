"use client";

import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { apiKeyGuide } from "../apiKeyGuide";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import {
  apiKeyAddressLimit,
  apiKeyOpenNetwork,
  normalizeApiKeyAddresses,
  validateApiKeyAddresses,
} from "../viewmodels/apiKeyAddresses";

export function ApiKeyNetworkNotice({ value }: { value: string }) {
  const { t } = useI18n();
  const coverage = apiKeyOpenNetwork(value);
  if (!coverage) return null;
  const message = ({ v4: "openV4", v6: "openV6", both: "openBoth" } as const)[coverage];
  return (
    <Alert variant="warning" className="mt-2">
      <AlertDescription>{apiKeyGuide(t)(message)}</AlertDescription>
    </Alert>
  );
}

interface ApiKeyAddressListProps {
  value: string;
  onChange: (value: string, editingFrom: number | null) => void;
  editingFrom?: number | null;
  id?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
}

export function ApiKeyAddressList({
  value,
  onChange,
  editingFrom: savedBoundary,
  id = "ipWhitelist",
  hint,
  error,
  disabled,
}: ApiKeyAddressListProps) {
  const { t } = useI18n();
  const field = useRef<HTMLInputElement>(null);
  // The form owns the entire string, including uncommitted edits. Only the
  // boundary between chips and the editable suffix needs restoring on remount.
  const [localBoundary, setLocalBoundary] = useState<number | null>(null);
  const editingFrom = savedBoundary === undefined ? localBoundary : savedBoundary;
  const [attempted, setAttempted] = useState(false);
  const entries = value ? value.split(",") : [];
  const added = entries.slice(0, editingFrom ?? entries.length);
  const pending = editingFrom === null ? "" : entries.slice(editingFrom).join(",");
  const length = normalizeApiKeyAddresses(value).length;
  const issue = attempted || length > apiKeyAddressLimit ? validateApiKeyAddresses(value) : null;
  const plainIpv6 = entries.some(
    (item) => item.includes(":") && !item.includes("/") && !validateApiKeyAddresses(item),
  );
  const message = error || (issue && apiKeyGuide(t)(issue));

  function update(addresses: string[], input: string, commit = false) {
    if (disabled) return;
    const next = input ? [...addresses, input].join(",") : addresses.join(",");
    const invalid = commit && validateApiKeyAddresses(next);
    setAttempted(!!invalid);
    const committed = commit && !invalid;
    const boundary = committed || !input ? null : addresses.length;
    if (savedBoundary === undefined) setLocalBoundary(boundary);
    onChange(committed ? normalizeApiKeyAddresses(next) : next, boundary);
  }

  function add() {
    if (!pending.trim() || disabled) return;
    update(added, pending, true);
    field.current?.focus();
  }

  return (
    <div className="min-w-0 space-y-2 sm:col-span-2" data-field-name={id}>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={id}>{t("apikeys.guide.addresses")}</Label>
        <bdi dir="ltr" className="text-xs tabular-nums text-nx-ink-2">
          {length}/{apiKeyAddressLimit}
        </bdi>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {!!added.length && (
          <ul className="flex min-w-0 flex-wrap gap-2">
            {added.map((address, index) => (
              <li
                className="flex min-w-0 max-w-full items-center gap-1 rounded-full border border-nx-accent-fill-border/60 bg-nx-accent-fill/10 ps-3"
                key={address + "-" + index}
              >
                <bdi dir="ltr" className="min-w-0 font-mono text-xs [overflow-wrap:anywhere]">
                  {address}
                </bdi>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-9 shrink-0"
                  disabled={disabled}
                  aria-label={t("apikeys.guide.addressRemove", { address })}
                  onClick={() => {
                    update(
                      added.filter((_, i) => i !== index),
                      pending,
                    );
                    field.current?.focus();
                  }}
                >
                  <X aria-hidden="true" className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex min-w-0 flex-1 basis-60 gap-2">
          <Input
            id={id}
            ref={field}
            disabled={disabled}
            dir="ltr"
            className="min-w-0 flex-1 font-mono"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={t("apikeys.guide.addressPlaceholder")}
            value={pending}
            aria-invalid={!!message}
            aria-describedby={message ? id + "-hint " + id + "-error" : id + "-hint"}
            onChange={(event) => update(added, event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              add();
            }}
            onPaste={(event) => {
              const text = event.clipboardData.getData("text/plain");
              if (!/[,،\r\n]/.test(text)) return;
              event.preventDefault();
              const input = event.currentTarget;
              const pasted = normalizeApiKeyAddresses(text);
              const next =
                pending.slice(0, input.selectionStart ?? 0) +
                pasted +
                pending.slice(input.selectionEnd ?? pending.length);
              update(added, next, true);
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={disabled || !pending.trim()}
            onClick={add}
          >
            <Plus aria-hidden="true" className="size-4" />
            {t("apikeys.guide.addressAdd")}
          </Button>
        </div>
      </div>
      <div id={id + "-hint"} className="text-xs leading-relaxed text-nx-ink-2">
        {hint ?? t("apikeys.guide.addressHint")}
        {plainIpv6 && (
          <span className="mt-1 block font-medium text-nx-ink">
            {t("apikeys.guide.addressExact")}
          </span>
        )}
        <ApiKeyNetworkNotice value={value} />
      </div>
      {message && (
        <p role="alert" id={id + "-error"} className="text-sm text-destructive">
          {message}
        </p>
      )}
    </div>
  );
}
