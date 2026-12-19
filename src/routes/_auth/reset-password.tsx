import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
import { ResetPasswordView } from "@modules/auth/password-reset";

export const Route = createFileRoute("/_auth/reset-password")({
  component: ResetPasswordPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function ResetPasswordPage() {
  return <ResetPasswordView />;
}
