import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CandidateProfileView } from "@modules/hrms/recruitment";

export const Route = createFileRoute("/_modules/(hrms)/hrms/recruitment/$id")({
  component: CandidateProfilePage,
  head: () =>
    routeHead({
      title: "Candidate Profile | SCRIPE HRMS",
      description:
        "View candidate profile, interview rounds, documents, activity timeline, and employee conversion",
    }),
  pendingComponent: DetailRecordPending,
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
