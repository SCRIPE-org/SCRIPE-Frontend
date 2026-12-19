import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CandidateProfileView } from "@modules/hrms/recruitment";

export const Route = createFileRoute("/_modules/hrms/recruitment/$id")({
  component: CandidateProfilePage,
  head: () =>
    routeHead({
      title: "Candidate Profile | SCRIPE HRMS",
      description:
        "View candidate profile, interview rounds, documents, activity timeline, and employee conversion",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CandidateProfilePage() {
  const params = Route.useParams();
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="recruitment.profile.title">
      <CandidateProfileView candidateId={id} />
    </ModuleErrorBoundary>
  );
}
