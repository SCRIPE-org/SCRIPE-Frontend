import { createFileRoute } from "@tanstack/react-router";
import { PublicAthleteCardView } from "@modules/academy/athletes";

export const Route = createFileRoute("/academy/card/$token")({
  component: PublicAthleteCardPage,
});

function PublicAthleteCardPage() {
  const { token } = Route.useParams();

  return <PublicAthleteCardView token={token} />;
}
