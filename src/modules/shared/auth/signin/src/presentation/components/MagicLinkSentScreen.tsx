"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, Mail, RefreshCw } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { AuthSecurityNote } from "@modules/auth/core";

interface MagicLinkSentScreenProps {
  email: string;
  onBack: () => void;
  onResend: (email: string) => Promise<void>;
  isRTL: boolean;
}

const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Auth Campus magic-link confirmation state with frosted mail ring icon and resend timer.
 */
export function MagicLinkSentScreen({ email, onBack, onResend, isRTL }: MagicLinkSentScreenProps) {
  const { t } = useI18n();
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN_SECONDS);
  const [isResending, setIsResending] = useState(false);
  const [resendError, setResendError] = useState("");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const handleResend = useCallback(async () => {
    if (countdown > 0 || isResending) return;
    setIsResending(true);
    setResendError("");
    try {
      await onResend(email);
      setCountdown(RESEND_COOLDOWN_SECONDS);
      intervalRef.current = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
    } catch {
      setResendError(t("auth.connectionError"));
    } finally {
      setIsResending(false);
    }
  }, [countdown, isResending, onResend, email, t]);

  const resendLabel =
    countdown > 0
      ? t("signinCampus.methods.magicResendIn", { seconds: countdown })
      : t("signinCampus.methods.magicResend");

  return (
    <div className="login-state" data-state="magic" dir={isRTL ? "rtl" : "ltr"}>
      <button type="button" className="state-back" onClick={onBack}>
        <ArrowLeft className="ic flip" aria-hidden="true" />
        <span>{t("signinCampus.backToPassword")}</span>
      </button>

      <div className="state-view state-center">
        <span className="ring-ic">
          <Mail className="ic h-6 w-6" aria-hidden="true" />
        </span>

        <h1>{t("signinCampus.methods.magicCheckInbox")}</h1>
        <p className="state-sub">
          {t("signinCampus.methods.magicSentTo")}{" "}
          <bdi className="font-semibold" style={{ color: "var(--ink)" }}>
            {email}
          </bdi>
        </p>

        {resendError && (
          <p className="msg err mb-2 mt-0 w-full" role="alert">
            {resendError}
          </p>
        )}

        <Button
          type="button"
          variant="ghost"
          onClick={handleResend}
          disabled={countdown > 0 || isResending}
          className="btn-ghost state-action"
        >
          <RefreshCw
            className={isResending ? "ic h-4 w-4 animate-spin" : "ic h-4 w-4"}
            aria-hidden="true"
          />
          <span>{resendLabel}</span>
        </Button>

        <AuthSecurityNote>{t("signinCampus.methods.magicNote")}</AuthSecurityNote>
      </div>
    </div>
  );
}
