import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";
import { LoginView } from "@modules/auth";

export const Route = createFileRoute("/_auth/login")({
  component: LoginPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function LoginPage() {
  return <LoginView />;
}
