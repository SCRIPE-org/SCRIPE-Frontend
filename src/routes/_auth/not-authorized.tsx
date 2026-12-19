import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";
import NotAuthorizedView from "@/core/ui/pages/NotAuthorizedView";

export const Route = createFileRoute("/_auth/not-authorized")({
  component: NotAuthorizedPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function NotAuthorizedPage() {
  return <NotAuthorizedView />;
}
