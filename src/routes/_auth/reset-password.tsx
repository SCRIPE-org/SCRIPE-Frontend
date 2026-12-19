import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";
import { ResetPasswordView } from "@modules/auth/password-reset";

export const Route = createFileRoute("/_auth/reset-password")({
  component: ResetPasswordPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function ResetPasswordPage() {
  return <ResetPasswordView />;
}
