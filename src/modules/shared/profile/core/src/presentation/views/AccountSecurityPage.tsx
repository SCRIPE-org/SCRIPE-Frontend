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
  const family = useAppStore((state) => state.principalType);
  const required = useAppStore((state) => state.requireMfaEnrollment);
  const account = useAppStore((state) => state.user);
  if (family === "user") return <AccountSecurityView />;
  if (family !== "customer_account" || !required || !account?.id) return null;
  return <CustomerAccountEnrollment key={JSON.stringify([account.tenantId, account.id])} />;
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
