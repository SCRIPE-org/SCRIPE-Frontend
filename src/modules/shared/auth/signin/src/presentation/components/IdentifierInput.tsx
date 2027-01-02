"use client";

import { Mail } from "lucide-react";
import { Label } from "@core/ui/label";
import { Input } from "@core/ui/input";

interface IdentifierInputProps {
  value: string;
  onChange: (val: string) => void;
  disabled: boolean;
  hasError: boolean;
  placeholder?: string;
  t: (key: string) => string;
}

/**
 * Auth Campus identifier (username or email) input with trailing mail icon.
 */
export function IdentifierInput({
  value,
  onChange,
  disabled,
  hasError,
  placeholder,
  t,
}: IdentifierInputProps) {
  return (
    <div>
      <Label htmlFor="identifier" className="fl">
        {t("signinCampus.emailOrUsername")}
      </Label>
      <div className={hasError ? "field field-error" : "field"}>
        <Input
          id="identifier"
          type="text"
          inputMode="email"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          dir="ltr"
          aria-invalid={hasError || undefined}
          aria-describedby={hasError ? "login-error" : undefined}
          placeholder={placeholder ?? t("signinCampus.emailPlaceholderPlatform")}
          disabled={disabled}
          autoComplete="username"
          autoFocus
        />
        <Mail className="ic fic" aria-hidden="true" />
      </div>
    </div>
  );
}
