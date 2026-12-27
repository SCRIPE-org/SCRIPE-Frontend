import { useSyncExternalStore } from "react";
import {
  getSessionAuthGeneration,
  subscribeSessionAuthGeneration,
} from "@core/auth/session-refresh-coordinator";
import { useAppStore } from "@core/store/useAppStore";
import { useI18n } from "@core/providers/i18n-provider";
import { useRouter } from "@core/routing/navigation";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from "@core/ui/card";
import { TwoFactorWizardModal } from "../components/TwoFactorWizardModal";
import { useCustomerAccountEnrollment } from "../viewmodels/useCustomerAccountEnrollment";
import { AccountSecurityView } from "./AccountSecurityView";

export function AccountSecurityPage() {
  const generation = useSyncExternalStore(
    subscribeSessionAuthGeneration,
    getSessionAuthGeneration,
    getSessionAuthGeneration,
  );
  const family = useAppStore((state) => state.principalType);
  // A replacement login must discard the previous setup key and backup codes, even for the same account.
  const enrollmentKey = useAppStore((state) =>
    state.principalType === "customer_account" && state.requireMfaEnrollment && state.user?.id
      ? JSON.stringify([state.user.tenantId, state.user.id, generation])
      : null,
  );
  if (family === "user") return <AccountSecurityView />;
  return enrollmentKey ? <CustomerAccountEnrollment key={enrollmentKey} /> : null;
}

function CustomerAccountEnrollment() {
  const { t } = useI18n();
  const router = useRouter();
  const vm = useCustomerAccountEnrollment();
  return (
    <main className="grid min-h-dvh place-items-center bg-nx-ground p-4">
      <Card className="w-full max-w-lg border-nx-line bg-nx-surface">
        <CardHeader>
          <CardTitle>{t("profile.security.mfaEnrollRequiredTitle")}</CardTitle>
          <CardDescription>{t("profile.security.customerEnrollment")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {vm.failed && (
            <Alert variant="warning">
              <AlertDescription>
                {vm.confirmed
                  ? t("profile.security.customerRefreshFailed")
                  : t("profile.security.customerSetupFailed")}
              </AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap gap-2">
            <Button disabled={vm.pending !== null} onClick={vm.confirmed ? vm.finish : vm.begin}>
              {vm.failed ? t("common.retry") : t("common.enable")}
            </Button>
            <Button variant="outline" onClick={() => router.replace("/logout")}>
              {t("profile.accountPortal.signOut")}
            </Button>
          </div>
        </CardContent>
      </Card>
      <TwoFactorWizardModal
        isOpen={!!vm.setup}
        setupData={vm.setup}
        onClose={vm.finish}
        onConfirm={vm.confirm}
        isConfirming={vm.pending === "confirm"}
        requireBackupAcknowledgement
      />
    </main>
  );
}
