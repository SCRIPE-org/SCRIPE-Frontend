/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { ArrowLeft, Mail } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import { AuthSecurityNote } from "@modules/auth/core";

interface MagicLinkRequestFormProps {
  isLoading: boolean;
  error: string;
  onBack: () => void;
  onSubmit: (email: string) => void;
  isRTL: boolean;
  initialEmail?: string;
  placeholder?: string;
}

/**
 * Auth Campus magic-link request view with frosted security notice.
 */
export function MagicLinkRequestForm({
  isLoading,
  error,
  onBack,
  onSubmit,
  isRTL,
  initialEmail = "",
  placeholder,
}: MagicLinkRequestFormProps) {
  const { t } = useI18n();
  const [email, setEmail] = useState(initialEmail);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim() && !isLoading) {
      onSubmit(email.trim());
    }
  };

  return (
    <div className="login-state" data-state="magic" dir={isRTL ? "rtl" : "ltr"}>
      <button type="button" className="state-back" onClick={onBack} disabled={isLoading}>
        <ArrowLeft className="ic flip" aria-hidden="true" />
        <span>{t("signinCampus.backToPassword")}</span>
      </button>

      <div className="state-view">
        <h1>{t("signinCampus.methods.magicTitle")}</h1>
        <p className="state-sub">{t("signinCampus.methods.magicSub")}</p>

        {error && (
          <p className="msg err mb-3 mt-0" role="alert" aria-live="assertive">
            {error.startsWith("auth.") ? t(error as any) : error}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <Label htmlFor="magic-link-email" className="fl">
            {t("signinCampus.methods.magicEmailLabel")}
          </Label>
          <div className={error ? "field field-error" : "field"}>
            <Input
              id="magic-link-email"
              type="email"
              dir="ltr"
              placeholder={placeholder ?? t("signinCampus.emailPlaceholderPlatform")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              disabled={isLoading}
            />
            <Mail className="ic fic" aria-hidden="true" />
          </div>

          <Button
            type="submit"
            disabled={isLoading || !email.trim()}
            className="auth-campus-btn-lime signin-btn"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <LoadingSpinner size="inline" showText={false} />
                {t("common.loading") || "Sending…"}
              </span>
            ) : (
              t("signinCampus.methods.magicSend")
            )}
          </Button>
        </form>

        <AuthSecurityNote>{t("signinCampus.methods.magicNote")}</AuthSecurityNote>
      </div>
    </div>
  );
}
