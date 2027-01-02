"use client";

import React from "react";
import { Building2, Check, KeyRound, Lock, ShieldCheck, Sparkles, User } from "lucide-react";
import { cn } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { BRAND } from "@core/config/branding";
import { useI18n } from "@core/providers/i18n-provider";
import type { SetupStep } from "../viewmodels/useAccountSetupViewModel";

export interface DesktopSetupSidebarProps {
  currentStep: SetupStep;
  hasCustomFields: boolean;
  tenantName?: string;
  tenantCode?: string;
  username?: string;
  userEmail?: string;
  onStepClick?: (step: SetupStep) => void;
}

/**
 * Frosted Auth Campus left hero sidebar for split-screen account setup.
 */
export function DesktopSetupSidebar({
  currentStep,
  hasCustomFields,
  tenantName,
  tenantCode,
  username,
  userEmail,
  onStepClick,
}: DesktopSetupSidebarProps) {
  const { t } = useI18n();

  const steps = [
    {
      id: 1 as SetupStep,
      title: t("auth.accountSetup.step1Security"),
      desc: t("auth.accountSetup.step1Hint"),
      icon: KeyRound,
    },
    {
      id: 2 as SetupStep,
      title: t("auth.accountSetup.step2Profile"),
      desc: t("auth.accountSetup.step2Hint"),
      icon: User,
    },
    ...(hasCustomFields
      ? [
          {
            id: 3 as SetupStep,
            title: t("auth.accountSetup.step3Attributes"),
            desc: t("auth.accountSetup.step3Hint"),
            icon: ShieldCheck,
          },
        ]
      : []),
    {
      id: 4 as SetupStep,
      title: t("auth.accountSetup.step4Celebration"),
      desc: t("auth.accountSetup.step4Hint"),
      icon: Sparkles,
    },
  ];

  return (
    <aside className="auth-campus-panel setup-sidebar hidden lg:flex">
      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line2)] bg-[rgba(198,255,0,0.08)] text-[var(--lime-text)]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-bold text-[var(--ink)]">
                  {tenantName || BRAND.name}
                </span>
                {tenantCode && (
                  <Badge
                    variant="outline"
                    className="border-[var(--line2)] px-1.5 py-0 font-mono text-[10px] text-[var(--lime-text)]"
                  >
                    {tenantCode}
                  </Badge>
                )}
              </div>
              <p className="text-[11px] font-medium text-[var(--ink3)]">
                {t("auth.accountSetup.platformTagline")}
              </p>
            </div>
          </div>

          <div className="pt-2">
            <h2 className="setup-title text-3xl">{t("auth.accountSetup.sidebarTitle")}</h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink2)]">
              {t("auth.accountSetup.sidebarDesc")}
            </p>
          </div>
        </div>

        {(userEmail || username) && (
          <div className="setup-recess min-w-0 space-y-1.5 p-3.5">
            <div className="flex items-center justify-between text-[11px] text-[var(--ink3)]">
              <span>{t("auth.accountSetup.setupOperator")}</span>
              <Badge
                variant="secondary"
                className="border border-[var(--line)] bg-transparent px-1.5 py-0 text-[9.5px] font-medium text-[var(--ink2)]"
              >
                {t("auth.accountSetup.roleUser")}
              </Badge>
            </div>
            <div className="truncate text-xs font-semibold text-[var(--ink)]">{userEmail}</div>
            {username && (
              <div className="truncate font-mono text-[11px] text-[var(--ink3)]">@{username}</div>
            )}
          </div>
        )}

        <div className="space-y-2.5 pt-2">
          <span className="text-[11px] font-semibold text-[var(--ink3)]">
            {t("auth.accountSetup.onboardingStages")}
          </span>
          <nav aria-label={t("auth.accountSetup.onboardingStages")} className="ps-0.5">
            <div className="space-y-4">
              {steps.map((step) => {
                const isDone = currentStep > step.id || currentStep === 4;
                const isCurrent = currentStep === step.id;
                const Icon = step.icon;

                return (
                  <div key={step.id} className="flex items-start gap-3.5">
                    <Button
                      variant="ghost"
                      type="button"
                      onClick={() => onStepClick?.(step.id)}
                      disabled={step.id > currentStep}
                      aria-current={isCurrent ? "step" : undefined}
                      aria-label={`${step.id}: ${step.title}`}
                      className={cn(
                        "setup-step-btn",
                        isDone && !isCurrent && "done",
                        isCurrent && "current",
                        step.id > currentStep && "cursor-not-allowed opacity-55",
                      )}
                    >
                      {isDone && !isCurrent ? (
                        <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                      ) : (
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      )}
                    </Button>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <span
                        className={cn(
                          "block text-xs font-semibold",
                          isCurrent
                            ? "text-[var(--ink)]"
                            : isDone
                              ? "text-[var(--ink2)]"
                              : "text-[var(--ink3)]",
                        )}
                      >
                        {step.title}
                      </span>
                      <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink3)]">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </nav>
        </div>
      </div>

      <div className="mt-6 space-y-2 border-t border-[var(--line)] pt-5">
        <div className="flex items-center gap-2 text-[11px] text-[var(--ink2)]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--lime-text)]" aria-hidden="true" />
          <span>{t("auth.accountSetup.securityBadge1")}</span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-[var(--ink2)]">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--ink3)]" aria-hidden="true" />
          <span>{t("auth.accountSetup.securityBadge2")}</span>
        </div>
      </div>
    </aside>
  );
}
