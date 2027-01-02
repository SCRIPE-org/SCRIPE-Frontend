"use client";

import React from "react";
import { ArrowLeft, CheckCircle2, Lock, Sparkles } from "lucide-react";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { DynamicCustomField } from "../DynamicCustomField";
import type { useAccountSetupViewModel } from "../../viewmodels/useAccountSetupViewModel";

export interface SetupStep3AttributesProps {
  vm: ReturnType<typeof useAccountSetupViewModel>;
  hasCustomFields: boolean;
}

/**
 * Step 3: Organization Attributes & Compliance (Dynamic Custom Fields) on Auth Campus surface.
 */
export function SetupStep3Attributes({ vm, hasCustomFields }: SetupStep3AttributesProps) {
  const { t } = useI18n();

  return (
    <div className="min-w-0 space-y-5">
      <div className="setup-recess flex items-start gap-3 p-3.5 text-xs text-[var(--ink2)]">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lime-text)]" aria-hidden="true" />
        <p>{t("auth.accountSetup.complianceNotice")}</p>
      </div>

      {vm.isLoadingCustomFields ? (
        <output className="block py-8 text-center text-sm text-[var(--ink2)]">
          {t("auth.accountSetup.loadingAttributes")}
        </output>
      ) : hasCustomFields ? (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {vm.customFields.map((field) => (
            <DynamicCustomField
              key={field.key}
              field={field}
              value={vm.customFieldValues[field.key]}
              onChange={(val) => vm.setCustomFieldValue(field.key, val)}
              invalid={vm.attributesTouched && Boolean(vm.customFieldErrors[field.key])}
              error={vm.attributesTouched ? vm.customFieldErrors[field.key] : undefined}
            />
          ))}
        </div>
      ) : (
        <div className="setup-recess p-6 text-center text-sm text-[var(--ink2)]">
          <CheckCircle2
            className="mx-auto mb-2 h-6 w-6 text-[var(--lime-text)]"
            aria-hidden="true"
          />
          {t("auth.accountSetup.noAttributesNeeded")}
        </div>
      )}

      <div className="flex items-center gap-3 pt-2">
        <Button
          type="button"
          variant="ghost"
          className="btn-ghost flex-1 gap-1.5"
          onClick={vm.goToPrevStep}
        >
          <ArrowLeft className="ic auth-ic-flip" aria-hidden="true" />
          <span>{t("auth.accountSetup.back")}</span>
        </Button>

        <Button
          type="button"
          className="btn-lime w-auto flex-1 gap-1.5"
          disabled={!vm.isAttributesValid}
          loading={vm.pageState === "activating"}
          onClick={vm.activate}
        >
          <span>{t("auth.accountSetup.completeSetup")}</span>
          <Sparkles className="ic" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
