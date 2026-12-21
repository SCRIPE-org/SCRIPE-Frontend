import { useQueryClient } from "@tanstack/react-query";
import { isPasswordChangedSignInRequired } from "@core/auth/auth-failure-classifier";
import { toast } from "@core/ui/sileo-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { forceLogout } from "@core/providers/route-guard/session-exit";
import { useRouter } from "@core/routing/navigation";

export function usePasswordChangeRecovery() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const router = useRouter();

  return (error: unknown): boolean => {
    if (!isPasswordChangedSignInRequired(error)) return false;

    const tenant = new URLSearchParams(window.location.search).get("_tenant");
    const params = new URLSearchParams({ logged_out: "1" });
    if (tenant) params.set("_tenant", tenant);

    forceLogout();
    queryClient.clear();
    toast.success(t("profile.security.passwordChangedSignInRequired"));
    router.replace("/login?" + params.toString());
    return true;
  };
}
