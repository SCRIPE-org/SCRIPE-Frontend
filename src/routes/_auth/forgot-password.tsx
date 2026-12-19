import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
import { ForgotPasswordView } from "@modules/auth/password-reset";

export const Route = createFileRoute("/_auth/forgot-password")({
  component: ForgotPasswordPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function ForgotPasswordPage() {
  return <ForgotPasswordView />;
}
