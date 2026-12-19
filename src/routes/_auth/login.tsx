import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
import { LoginView } from "@modules/auth/signin/src/presentation/views/LoginView";

export const Route = createFileRoute("/_auth/login")({
  component: LoginPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function LoginPage() {
  return <LoginView />;
}
