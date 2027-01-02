"use client";

import { Play, RefreshCw, RotateCcw } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { Button } from "@core/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@core/ui/dialog";
import type { ResumeSessionResult } from "../../../domain/entities";

interface ResumeSignupModalProps {
  info: ResumeSessionResult;
  onResume: () => void;
  onChangePlan: () => void;
  onStartFresh: () => void | Promise<void>;
}

/**
 * Auth Campus frosted glass resume-session dialog.
 */
export function ResumeSignupModal({
  info,
  onResume,
  onChangePlan,
  onStartFresh,
}: ResumeSignupModalProps) {
  const { t, direction } = useI18n();
  const { resolvedTheme } = useTheme();

  const planLabel = info.billingCycle
    ? info.billingCycle === "yearly"
      ? t("signup.billing.yearly")
      : t("signup.billing.monthly")
    : null;
  const snapshot = [planLabel, info.currency].filter(Boolean).join(" · ");

  return (
    <Dialog open onOpenChange={() => {}}>
      <DialogContent
        dir={direction}
        data-auth-campus=""
        data-theme={resolvedTheme}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="w-[min(28rem,calc(100vw-2rem))] max-w-none border-none bg-transparent p-0 shadow-none [&>button]:hidden"
      >
        <div className="auth-campus-panel p-8 text-center">
          <div className="mb-5 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--lime)] bg-[rgba(184,230,46,0.12)] text-[var(--lime-text)]">
              <Play className="h-6 w-6 flip" aria-hidden="true" />
            </div>
          </div>

          <DialogTitle
            id="resume-modal-title"
            className="text-center text-2xl font-medium text-[var(--ink)]"
            style={{ fontFamily: "var(--serif)" }}
          >
            {t("signup.resume.title")}
          </DialogTitle>
          <DialogDescription className="mt-2 text-center text-sm leading-relaxed text-[var(--ink2)]">
            {t("signup.resume.subtitle")}
          </DialogDescription>

          {snapshot && (
            <div className="mt-5 rounded-xl border border-[var(--line)] bg-white/[0.04] px-4 py-3">
              <p className="text-xs text-[var(--ink3)]">{t("signup.resume.pendingPlanLabel")}</p>
              <p className="mt-0.5 text-sm font-semibold text-[var(--ink)]">{snapshot}</p>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={onResume}
              className="campus-lime-btn inline-flex h-11 w-full items-center justify-center gap-2 text-sm"
            >
              <Play className="h-4 w-4 flip" aria-hidden="true" />
              <span>{t("signup.resume.continue")}</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={onChangePlan}
              className="campus-ghost-btn inline-flex h-11 w-full items-center justify-center gap-2 text-sm"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{t("signup.resume.changePlan")}</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={() => void onStartFresh()}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-[var(--ink2)] hover:bg-white/5 hover:text-[var(--ink)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("signup.resume.startFresh")}</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ResumeSignupModal;
