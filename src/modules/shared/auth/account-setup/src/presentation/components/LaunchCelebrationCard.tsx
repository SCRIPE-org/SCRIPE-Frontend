"use client";

import React, { useEffect } from "react";
import { useRouter } from "@core/routing/navigation";
import confetti from "canvas-confetti";
import { ArrowRight, CheckCircle2, Shield } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@core/ui/avatar";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { BRAND } from "@core/config/branding";
import { useEffectiveReducedMotion } from "@core/hooks/use-effective-reduced-motion";
import { useI18n } from "@core/providers/i18n-provider";

export interface LaunchCelebrationCardProps {
  tenantName?: string;
  tenantCode?: string;
  username?: string;
  userName: string;
  userEmail?: string;
  profileImageUrl?: string;
}

/**
 * Launch Celebration Card (Stage 4) styled on the frosted Auth Campus success surface.
 */
export function LaunchCelebrationCard({
  tenantName,
  tenantCode,
  username,
  userName,
  userEmail,
  profileImageUrl,
}: LaunchCelebrationCardProps) {
  const { t } = useI18n();
  const router = useRouter();
  const reducedMotion = useEffectiveReducedMotion();

  useEffect(() => {
    try {
      if (reducedMotion) return;
      confetti({
        particleCount: 80,
        spread: 68,
        origin: { y: 0.6 },
        colors: ["#c6ff00", "#a8e000", "#cda961", "#eef4ec"],
      });
      const t1 = setTimeout(() => {
        confetti({
          particleCount: 40,
          angle: 60,
          spread: 52,
          origin: { x: 0 },
          colors: ["#c6ff00", "#a8e000", "#cda961"],
        });
        confetti({
          particleCount: 40,
          angle: 120,
          spread: 52,
          origin: { x: 1 },
          colors: ["#c6ff00", "#cda961", "#eef4ec"],
        });
      }, 280);
      return () => clearTimeout(t1);
    } catch {
      // Graceful fallback when canvas is unavailable
    }
  }, [reducedMotion]);

  const initials =
    userName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || "SA";

  return (
    <div className="auth-campus-panel success-card w-full max-w-lg overflow-hidden">
      <div className="big-ck" aria-hidden="true">
        <CheckCircle2 className="h-8 w-8" />
      </div>

      <h2 className="setup-title mt-5 text-4xl">
        {t("auth.accountSetup.welcomeTitle", { tenant: tenantName || BRAND.name })}
      </h2>
      <p className="mt-2 text-sm text-[var(--ink2)]">
        {t("auth.accountSetup.welcomeSubtitle")}
      </p>

      <div className="setup-recess mt-6 min-w-0 space-y-3 p-4 text-start">
        <div className="flex min-w-0 items-center gap-3.5">
          <Avatar className="h-12 w-12 shrink-0 border border-[var(--line2)]">
            {profileImageUrl ? (
              <AvatarImage src={profileImageUrl} alt={userName} className="object-cover" />
            ) : null}
            <AvatarFallback className="bg-[rgba(198,255,0,0.12)] text-sm font-bold text-[var(--lime-text)]">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-semibold text-[var(--ink)]">
                {userName || t("auth.accountSetup.operator")}
              </span>
              {username && (
                <Badge
                  variant="secondary"
                  className="max-w-[140px] shrink-0 truncate border border-[var(--line)] bg-transparent px-1.5 py-0 font-mono text-[10px] text-[var(--ink2)]"
                >
                  @{username}
                </Badge>
              )}
            </div>
            <p className="truncate text-xs text-[var(--ink3)]">
              <bdi dir="ltr">{userEmail}</bdi>
            </p>
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-2 border-t border-[var(--line)] pt-2.5 text-xs">
          <div className="min-w-0 space-y-0.5">
            <span className="text-[var(--ink3)]">{t("auth.accountSetup.organization")}</span>
            <p className="truncate font-medium text-[var(--ink)]">{tenantName || "—"}</p>
          </div>
          <div className="min-w-0 space-y-0.5">
            <span className="text-[var(--ink3)]">{t("auth.accountSetup.assignedRole")}</span>
            <p className="flex items-center gap-1 truncate font-medium text-[var(--ink)]">
              <Shield className="h-3.5 w-3.5 shrink-0 text-[var(--lime-text)]" aria-hidden="true" />
              <span className="truncate">{t("auth.accountSetup.superUserRole")}</span>
            </p>
          </div>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-[var(--ink3)]">
        {t("auth.accountSetup.securityNotice")}
      </p>

      <Button
        size="lg"
        className="btn-lime mt-5 gap-2"
        onClick={() => {
          const params = new URLSearchParams();
          if (userEmail) params.set("email", userEmail);
          if (tenantCode) params.set("_tenant", tenantCode);
          const qs = params.toString();
          router.push(qs ? `/login?${qs}` : "/login");
        }}
      >
        <span>{t("auth.accountSetup.enterWorkspace")}</span>
        <ArrowRight className="ic auth-ic-flip" aria-hidden="true" />
      </Button>
    </div>
  );
}
