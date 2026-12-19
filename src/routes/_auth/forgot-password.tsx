import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";
import { ForgotPasswordView } from "@modules/auth/password-reset";

export const Route = createFileRoute("/_auth/forgot-password")({
  component: ForgotPasswordPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function ForgotPasswordPage() {
  return <ForgotPasswordView />;
}
