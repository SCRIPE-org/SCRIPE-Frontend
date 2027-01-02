"use client";

import * as React from "react";
import { CheckCircle2, Mail } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import type { UsePasswordRecoveryViewModelReturn } from "../viewmodels/usePasswordRecoveryViewModel";

interface SuccessStepProps {
  vm: UsePasswordRecoveryViewModelReturn;
}

/**
 * Shared completion step for both magic-link dispatch confirmation and password reset success.
 */
export function SuccessStep({ vm }: SuccessStepProps) {
  const { t } = useI18n();
  const isMagicLinkSent = vm.successReason === "magic-link-sent";

  return (
    <div className="recovery-center-state">
      <div className="ring-ic done" aria-hidden="true">
        {isMagicLinkSent ? (
          <Mail className="h-6 w-6" />
        ) : (
          <CheckCircle2 className="h-6 w-6" />
        )}
      </div>

      <div>
        <h1>{isMagicLinkSent ? t("auth.magicLinkSentTitle") : t("auth.resetSuccessTitle")}</h1>
        <p className="sub">
          {isMagicLinkSent
            ? t("auth.magicLinkSentSubtitle").replace("{{email}}", vm.email)
            : t("auth.resetSuccessSubtitle")}
        </p>
      </div>

      <div className="flex w-full flex-col gap-2.5 pt-2">
        <Button type="button" onClick={() => void vm.goToLogin()} className="btn-lime">
          {isMagicLinkSent ? t("auth.backToLogin") : t("auth.goToLogin")}
        </Button>
        {vm.mode === "forgot" && (
          <Button type="button" variant="ghost" onClick={vm.restart} className="btn-ghost w-full">
            {t("auth.tryAnotherEmail")}
          </Button>
        )}
      </div>
    </div>
  );
}
