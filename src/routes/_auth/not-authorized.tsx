import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
import NotAuthorizedView from "@/core/ui/pages/NotAuthorizedView";

export const Route = createFileRoute("/_auth/not-authorized")({
  component: NotAuthorizedPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function NotAuthorizedPage() {
  return <NotAuthorizedView />;
}
