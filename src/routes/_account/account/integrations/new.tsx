import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/account/account/integrations/new/Loading";
import { PatCreatePageView } from "@modules/profile/core/src/presentation/views/PatCreatePageView";

export const Route = createFileRoute("/_account/account/integrations/new")({
  component: NewPersonalAccessTokenPage,
  pendingComponent: Loading,
});

function NewPersonalAccessTokenPage() {
  return <PatCreatePageView />;
}
