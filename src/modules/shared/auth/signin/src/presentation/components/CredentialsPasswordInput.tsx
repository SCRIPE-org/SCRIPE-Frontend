"use client";

import { Label } from "@core/ui/label";
import { Input } from "@core/ui/input";
import { Button } from "@core/ui/button";
import { Eye, EyeOff } from "lucide-react";

interface CredentialsPasswordInputProps {
  value: string;
  onChange: (val: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  disabled: boolean;
  hasError: boolean;
  t: (key: string) => string;
}

/**
 * Auth Campus password input with RTL-safe logical positioning and eye toggle.
 */
export function CredentialsPasswordInput({
  value,
  onChange,
  showPassword,
  onToggleShowPassword,
  disabled,
  hasError,
  t,
}: CredentialsPasswordInputProps) {
  return (
    <div>
      <Label htmlFor="password" className="fl pw-fl">
        {t("auth.password")}
      </Label>
      <div className={hasError ? "field field-error relative" : "field relative"}>
        <Input
          id="password"
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          aria-invalid={hasError || undefined}
          aria-describedby={hasError ? "login-error" : undefined}
          className="ps-4 pe-12 text-start [&::-ms-reveal]:hidden"
          style={{ textAlign: "start" }}
          placeholder="••••••••••••"
          disabled={disabled}
          autoComplete="current-password"
        />
        <Button
          type="button"
          variant="ghost"
          className="eye end-1"
          onClick={onToggleShowPassword}
          disabled={disabled}
          aria-pressed={showPassword}
          aria-controls="password"
          aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
        >
          {showPassword ? (
            <EyeOff className="ic h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="ic h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </div>
    </div>
  );
}
