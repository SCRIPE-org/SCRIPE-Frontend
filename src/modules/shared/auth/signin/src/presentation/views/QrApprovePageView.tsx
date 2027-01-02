"use client";

import { Suspense } from "react";
import { BRAND } from "@core/config/branding";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { AuthCampusBackdrop } from "@modules/auth/core";
import { QrApprovePageContent } from "../components/QrApprovePageContent";
import "../styles/signin-campus.css";

const SCRIPE_MARK_SRC = "/images/auth/scripe-mark-3d.webp";

/**
 * QrApprovePageView — Top-level Auth Campus wrapper for the QR approval page.
 */
export function QrApprovePageView() {
  const { direction } = useI18n();
  const { resolvedTheme } = useTheme();

  return (
    <div
      data-auth-campus=""
      data-auth-mode="platform"
      data-theme={resolvedTheme}
      dir={direction}
      className="screen auth-campus-fixed items-center justify-center px-4"
    >
      <AuthCampusBackdrop scene="lifecycle" />
      <main className="auth-campus-panel lifecycle-panel w-full max-w-sm overflow-hidden p-0 text-start">
        <div
          className="flex items-center justify-center gap-2.5 border-b px-6 py-4"
          style={{ borderColor: "var(--line)" }}
        >
          <img src={SCRIPE_MARK_SRC} alt={BRAND.name} className="h-6 w-6 object-contain" />
          <p className="text-xs font-semibold uppercase tracking-[0.28em]" style={{ color: "var(--ink2)" }}>
            {BRAND.name}
          </p>
        </div>

        <div className="p-6">
          <Suspense fallback={<QrApproveLoadingState />}>
            <QrApprovePageContent />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

function QrApproveLoadingState() {
  return (
    <div className="space-y-4 text-center">
      <div className="mx-auto h-14 w-14 rounded-2xl" style={{ background: "rgba(255,255,255,0.06)" }} />
      <div className="mx-auto h-5 w-2/3 rounded" style={{ background: "rgba(255,255,255,0.06)" }} />
      <div className="mx-auto h-4 w-1/2 rounded" style={{ background: "rgba(255,255,255,0.05)" }} />
      <div className="mx-auto h-24 rounded-lg" style={{ background: "rgba(255,255,255,0.05)" }} />
      <div className="flex gap-3">
        <div className="h-12 flex-1 rounded-xl bg-destructive/10" />
        <div className="h-12 flex-1 rounded-xl bg-nx-accent-wash" />
      </div>
    </div>
  );
}
