import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(account)/account/integrations/new/loading";
import { PatCreatePageView } from "@modules/profile/core/src/presentation/views/PatCreatePageView";

export const Route = createFileRoute("/_account/account/integrations/new")({
  component: NewPersonalAccessTokenPage,
  pendingComponent: Loading,
});

function NewPersonalAccessTokenPage() {
  return <PatCreatePageView />;
}
