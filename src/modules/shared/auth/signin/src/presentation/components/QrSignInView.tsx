"use client";

import { useEffect, useRef } from "react";
import QRCode from "qrcode";
import { ArrowLeft, RefreshCw, Smartphone } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { AuthSecurityNote } from "@modules/auth/core";
import { useQrSignInViewModel } from "../viewmodels/useQrSignInViewModel";
import type { TokenLoginPayload } from "../viewmodels/useTokenLogin";

const SCRIPE_MARK_SRC = "/images/auth/scripe-mark-3d.webp";
const QR_TOTAL_SECONDS = 120;

interface QrSignInViewProps {
  onSuccess: (result: TokenLoginPayload) => void;
  onBack: () => void;
  isRTL: boolean;
  tenantId?: string | null;
}

/**
 * Auth Campus QR cross-device sign-in view with crisp QR tile, centered
 * SCRIPE 3D mark, countdown bar, and refresh action.
 */
export function QrSignInView({ onSuccess, onBack, isRTL, tenantId }: QrSignInViewProps) {
  const { t } = useI18n();
  const vm = useQrSignInViewModel(onSuccess, tenantId);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const qrData = vm.qrData;
  useEffect(() => {
    if (!qrData || !canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, qrData, {
      width: 190,
      margin: 1,
      color: {
        dark: "#121a0e",
        light: "#fbfcf8",
      },
      errorCorrectionLevel: "H",
    }).catch(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      canvas.width = 190;
      canvas.height = 190;
      ctx.fillStyle = "#fbfcf8";
      ctx.fillRect(0, 0, 190, 190);
    });
  }, [qrData]);

  const isExpired = vm.status === "expired" || vm.status === "rejected";
  const maxRef = Math.max(QR_TOTAL_SECONDS, vm.timeLeft);
  const progressPct = isExpired ? 0 : Math.min(100, Math.max(0, (vm.timeLeft / maxRef) * 100));

  return (
    <div className="login-state" data-state="qr" dir={isRTL ? "rtl" : "ltr"}>
      <button type="button" className="state-back" onClick={onBack}>
        <ArrowLeft className="ic flip" aria-hidden="true" />
        <span>{t("signinCampus.backToPassword")}</span>
      </button>

      <div className="state-view state-center">
        <h1>{t("signinCampus.methods.qrTitle")}</h1>
        <p className="state-sub">{t("signinCampus.methods.qrSub")}</p>

        <div className={isExpired ? "qr-tile expired" : "qr-tile"}>
          {vm.isCreating ? (
            <div
              className="animate-pulse rounded-lg"
              style={{ width: 190, height: 190, background: "rgba(18, 26, 14, 0.08)" }}
            />
          ) : (
            <>
              <canvas ref={canvasRef} style={{ width: 190, height: 190 }} />
              <img src={SCRIPE_MARK_SRC} alt="" className="qr-logo" aria-hidden="true" />
            </>
          )}

          {vm.status === "scanned" && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[20px]"
              style={{ background: "rgba(251, 252, 248, 0.94)" }}
            >
              <Smartphone className="h-9 w-9 text-nx-success" aria-hidden="true" />
              <span className="text-[13px] font-semibold text-nx-success">
                {t("auth.qr.scannedLabel")}
              </span>
            </div>
          )}
        </div>

        <div className="qr-count">
          {isExpired ? (
            <span>{t("signinCampus.methods.qrExpired")}</span>
          ) : (
            <>
              <span>{t("signinCampus.methods.qrRefreshIn")}</span>{" "}
              <b>{vm.formatTime(vm.timeLeft)}</b>
            </>
          )}
        </div>

        <div className="qr-bar" aria-hidden="true">
          <i style={{ width: `${progressPct}%` }} />
        </div>

        {vm.error && (
          <p className="msg err mt-2 w-full" role="alert" aria-live="assertive">
            {vm.error}
          </p>
        )}

        <Button
          type="button"
          variant="ghost"
          onClick={vm.createSession}
          disabled={vm.isCreating}
          className="btn-ghost state-action"
        >
          <RefreshCw
            className={vm.isCreating ? "ic h-4 w-4 animate-spin" : "ic h-4 w-4"}
            aria-hidden="true"
          />
          <span>{t("signinCampus.methods.qrRefresh")}</span>
        </Button>

        <AuthSecurityNote>{t("signinCampus.methods.qrNote")}</AuthSecurityNote>
      </div>
    </div>
  );
}
