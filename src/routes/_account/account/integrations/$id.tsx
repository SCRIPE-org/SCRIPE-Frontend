import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/account/account/integrations/detail-id/Loading";
import { PatDetailPageView } from "@modules/profile/core/src/presentation/views/PatDetailPageView";

export const Route = createFileRoute("/_account/account/integrations/$id")({
  component: PersonalAccessTokenDetailPage,
  pendingComponent: Loading,
});

function PersonalAccessTokenDetailPage() {
  const params = Route.useParams();
  const { id } = params;
  return <PatDetailPageView tokenId={id} />;
}
