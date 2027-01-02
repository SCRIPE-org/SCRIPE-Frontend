"use client";

import { useMemo } from "react";
import { Check, Loader2 } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { SignupWizardViewModel } from "../../viewmodels/useSignupWizard";

interface ProvisioningStepProps {
  wizard: SignupWizardViewModel;
}

/**
 * Auth Campus in-page provisioning progress card (`scene="success"`).
 */
export function ProvisioningStep({ wizard }: ProvisioningStepProps) {
  const { t, direction } = useI18n();

  const stages = useMemo(
    () => [
      t("signup.provisioning.creatingWorkspace"),
      t("signup.provisioning.settingDefaults"),
      t("signup.provisioning.registeringAccount"),
      t("signup.provisioning.configuringPermissions"),
      t("signup.provisioning.almostReady"),
    ],
    [t],
  );

  const current = Math.min(Math.max(wizard.provisioningStep, 0), stages.length - 1);
  const progressPct = ((current + 1) / stages.length) * 100;

  return (
    <div className="success-wrap" dir={direction} role="status" aria-live="polite">
      <div className="panel success-card text-start">
        <div className="flex flex-col items-center text-center">
          <div className="big-ck">
            <Loader2 className="h-7 w-7 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          </div>
          <h2>{stages[current]}</h2>
          <p className="mt-2 text-sm text-[var(--ink2)]">
            {t("signup.provisioning.usuallyTakes")}
          </p>
        </div>

        <div
          className="mt-6 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={stages.length}
          aria-valuenow={current + 1}
          aria-valuetext={stages[current]}
        >
          <div
            className="h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none"
            style={{ width: `${progressPct}%`, background: "var(--lime)" }}
          />
        </div>

        <ol className="mt-6 flex flex-col gap-3">
          {stages.map((stage, i) => {
            const done = i < current;
            const active = i === current;
            return (
              <li
                key={stage}
                className={`flex items-center gap-3 transition-opacity ${
                  i <= current ? "opacity-100" : "opacity-45"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold"
                  style={
                    done
                      ? {
                          borderColor: "var(--lime)",
                          color: "var(--lime-text)",
                          background: "rgba(184, 230, 46, 0.12)",
                        }
                      : active
                        ? {
                            borderColor: "var(--lime)",
                            background: "var(--lime)",
                            color: "#17250a",
                          }
                        : {
                            borderColor: "var(--line2)",
                            color: "var(--ink3)",
                          }
                  }
                >
                  {done ? (
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  ) : active ? (
                    <Loader2 className="h-3 w-3 animate-spin motion-reduce:animate-none" />
                  ) : (
                    i + 1
                  )}
                </span>
                <span
                  className={`text-sm font-medium ${
                    active ? "text-[var(--ink)]" : "text-[var(--ink2)]"
                  }`}
                >
                  {stage}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export default ProvisioningStep;
