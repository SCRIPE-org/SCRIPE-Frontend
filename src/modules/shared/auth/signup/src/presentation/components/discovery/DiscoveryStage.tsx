"use client";

import { useEffect } from "react";
import Link from "@core/routing/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { BRAND } from "@core/config/branding";
import { useDiscovery } from "../../../presentation/viewmodels/useDiscovery";
import { QuestionPanel } from "./QuestionPanel";
import { ProfilePreview } from "./ProfilePreview";

const CURRENT_YEAR = new Date().getFullYear();

function getSlideVariants(shouldReduce: boolean) {
  return {
    enter: (dir: number) => (shouldReduce ? { opacity: 0 } : { x: dir > 0 ? 36 : -36, opacity: 0 }),
    center: shouldReduce
      ? { opacity: 1 }
      : {
          x: 0,
          opacity: 1,
          transition: { duration: 0.22, ease: [0.22, 0.8, 0.3, 1] as const },
        },
    exit: (dir: number) =>
      shouldReduce
        ? { opacity: 0 }
        : {
            x: dir > 0 ? -36 : 36,
            opacity: 0,
            transition: { duration: 0.16, ease: [0.4, 0, 1, 1] as const },
          },
  };
}

interface DiscoveryStageProps {
  /** Finish discovery -> hand collected answers + derived vertical to wizard. */
  onComplete: (result: { answers: Record<string, string[]>; businessType: string | null }) => void;
  /** Optional handler to return to the Welcome landing screen when on Q1. */
  onBack?: () => void;
  /** Reports 1-based step index & total question count to SignupShell topbar. */
  onProgressChange?: (current: number, total: number) => void;
}

/**
 * Auth Campus Discovery stage (`scene="discovery"`).
 * Renders frosted glass option cards alongside the right `YOUR PROFILE` rail,
 * keeping full adaptive Q1/Q2/Q3 live discovery and recommendation scoring.
 */
export function DiscoveryStage({
  onComplete,
  onBack,
  onProgressChange,
}: DiscoveryStageProps) {
  const { t, direction } = useI18n();
  const vm = useDiscovery();
  const shouldReduceMotion = Boolean(useReducedMotion());

  const isRtl = direction === "rtl";
  const slideDir = isRtl ? -1 : 1;

  const totalSteps = Math.max(vm.totalVisible, 1);
  const currentStep = Math.min(vm.currentIndex + 1, totalSteps);

  useEffect(() => {
    onProgressChange?.(currentStep, vm.totalVisible > 0 ? vm.totalVisible : 3);
  }, [currentStep, vm.totalVisible, onProgressChange]);

  const skipAll = () => onComplete(vm.collectResult());
  const handleNextOrFinish = () => {
    if (vm.isLastQuestion) onComplete(vm.collectResult());
    else vm.goNext();
  };

  const handleBackClick = () => {
    if (vm.canGoBack) {
      vm.goBack();
    } else if (onBack) {
      onBack();
    }
  };

  const nextLabel = vm.isLastQuestion
    ? t("signup.discovery.stage.seePlans")
    : t("signup.discovery.stage.next");

  const topLabel = t("signup.discovery.stage.topPriority");

  if (vm.isLoading) {
    return <DiscoverySkeleton />;
  }

  if (vm.isError || (!vm.currentQuestion && vm.totalVisible === 0)) {
    return (
      <div className="disc-wrap items-center justify-center">
        <div className="auth-campus-panel flex w-full max-w-md flex-col items-start gap-4 p-8">
          <div className="eyebrow">{t("signup.discovery.stage.eyebrow")}</div>
          <h2 className="text-2xl font-medium" style={{ fontFamily: "var(--serif)" }}>
            {t("signup.discovery.stage.errorTitle")}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--ink2)]">
            {t("signup.discovery.stage.errorBody")}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={vm.retry}
              className="campus-lime-btn h-11 px-5 text-sm"
            >
              {t("signup.discovery.stage.retry")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={skipAll}
              className="h-11 px-4 text-sm font-semibold text-[var(--lime-text)] underline-offset-4 hover:bg-transparent hover:underline"
            >
              {t("signup.discovery.stage.skipToPlans")}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const question = vm.currentQuestion;
  if (!question) return <DiscoverySkeleton />;

  return (
    <div className="flex flex-1 flex-col">
      <div className="disc-wrap">
        <div className="disc-main">
          <div className="eyebrow">{t("signup.discovery.stage.eyebrow")}</div>
          <AnimatePresence mode="wait" custom={slideDir} initial={false}>
            <motion.div
              key={question.key}
              custom={slideDir}
              variants={getSlideVariants(shouldReduceMotion)}
              initial="enter"
              animate="center"
              exit="exit"
              className="mt-1"
            >
              <QuestionPanel
                question={question}
                options={vm.currentVisibleOptions}
                selectedValues={vm.currentSelection}
                isSingleSelect={question.questionType === "single_select"}
                isMaxReached={vm.isMaxReached}
                topPriority={vm.topPriorityForCurrent}
                topLabel={topLabel}
                onToggle={vm.toggleOption}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <aside className="panel disc-rail" aria-label={t("signup.discovery.stage.profileTitle")}>
          <h4>{t("signup.discovery.stage.profileTitle")}</h4>

          <ProfilePreview questions={vm.visibleQuestions} answers={vm.answers} />

          <div className="rail-list">
            <div className="ri">
              <Building2 className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>{t("signup.discovery.stage.benefitTailored")}</span>
            </div>
            <div className="ri">
              <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>{t("signup.discovery.stage.benefitModules")}</span>
            </div>
            <div className="ri">
              <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>{t("signup.discovery.stage.benefitData")}</span>
            </div>
          </div>

          <div className="rail-foot">
            <Button
              type="button"
              variant="ghost"
              onClick={skipAll}
              className="h-10 w-full justify-center gap-1.5 text-sm font-semibold text-[var(--ink2)] underline underline-offset-4 hover:bg-transparent hover:text-[var(--ink)]"
            >
              <span>{t("signup.discovery.stage.skipToPlans")}</span>
              <ArrowRight className="h-3.5 w-3.5 flip" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={handleNextOrFinish}
              disabled={!vm.canAdvance}
              className="campus-lime-btn inline-flex h-12 w-full items-center justify-center gap-2 px-5 text-[15px] disabled:opacity-50"
            >
              <span>{nextLabel}</span>
              <ArrowRight className="h-4 w-4 flip" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={handleBackClick}
              disabled={!vm.canGoBack && !onBack}
              className="campus-ghost-btn inline-flex h-12 w-full items-center justify-center gap-2 px-5 text-[15px] disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4 flip" aria-hidden="true" />
              <span>{t("signup.discovery.stage.back")}</span>
            </Button>

            <p className="mt-1 text-center text-xs text-[var(--ink3)]">
              {t("signup.discovery.stage.changeAnytime")}
            </p>
          </div>
        </aside>
      </div>

      <footer className="disc-foot">
        <span>
          © {CURRENT_YEAR} {BRAND.name} — {t("signup.shell.legalFooter")}
        </span>
        <span aria-hidden="true">·</span>
        <Link href="/privacy">{t("signup.shell.privacy")}</Link>
        <Link href="/terms">{t("signup.shell.terms")}</Link>
        <Link href="/security-policy">{t("signup.shell.security")}</Link>
      </footer>
    </div>
  );
}

function DiscoverySkeleton() {
  return (
    <div className="disc-wrap">
      <div className="disc-main">
        <div className="h-4 w-32 animate-pulse rounded bg-white/10" />
        <div className="mt-5 h-12 w-3/4 animate-pulse rounded-xl bg-white/10" />
        <div className="mt-4 h-5 w-1/2 animate-pulse rounded bg-white/10" />
        <div className="disc-cards">
          {[0, 1, 2].map((i) => (
            <div key={i} className="dcard animate-pulse">
              <div className="h-14 w-14 rounded-2xl bg-white/10" />
              <div className="mt-8 h-7 w-2/3 rounded bg-white/10" />
              <div className="mt-4 h-4 w-full rounded bg-white/10" />
            </div>
          ))}
        </div>
      </div>
      <div className="panel disc-rail hidden animate-pulse lg:flex">
        <div className="h-4 w-28 rounded bg-white/10" />
        <div className="mt-5 h-16 w-full rounded-xl bg-white/10" />
        <div className="mt-auto h-12 w-full rounded-xl bg-white/10" />
      </div>
    </div>
  );
}

export default DiscoveryStage;
