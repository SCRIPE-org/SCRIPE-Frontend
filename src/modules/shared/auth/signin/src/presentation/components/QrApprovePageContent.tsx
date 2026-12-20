"use client";

import { useSearchParams, useRouter } from "@core/routing/navigation";
import { useEffect } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { QrApprovalView } from "./QrApprovalView";
import { useQrApproveViewModel } from "../viewmodels/useQrApproveViewModel";

/**
 * QrApprovePageContent — Reads ?token=/?session=<id> from URL and wires authenticated
 * approval callbacks.
 *
 * Security (`AU-01` / `SCRIPE-1113`):
 *   - Route requires an authenticated session (`shell_authenticated` in `app-route-manifest.ts`)
 *     so mobile cold-opens refresh or redirect to `/login?returnPath=...` instead of failing with 401.
 *   - Untrusted `?device=` and `?loc=` URL query parameters are intentionally IGNORED and never
 *     rendered or forwarded to the backend so attackers cannot spoof device/location metadata.
 */
export function QrApprovePageContent() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();

  const sessionToken = params.get("token") ?? params.get("session") ?? "";

  const vm = useQrApproveViewModel();

  useEffect(() => {
    if (!sessionToken) {
      router.replace("/login");
    }
  }, [sessionToken, router]);

  if (!sessionToken) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-sm" style={{ color: "var(--sx-text-mute)" }}>
          {t("auth.qr.invalidSession") ||
            "Invalid or missing session. Please scan the QR code again."}
        </p>
      </div>
    );
  }

  return (
    <QrApprovalView
      sessionId={sessionToken}
      onApprove={(token) => vm.handleApprove(token)}
      onReject={vm.handleReject}
      onComplete={vm.handleComplete}
    />
  );
}
