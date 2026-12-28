import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { RecruitmentDirectoryView } from "@modules/hrms/recruitment";

export const Route = createFileRoute("/_modules/(hrms)/hrms/recruitment/")({
  component: RecruitmentPage,
  head: () =>
    routeHead({
      title: "Recruitment & Interviews | SCRIPE HRMS",
      description:
        "Candidate pipeline, interview scheduling, evaluations, CV documents, and official employee conversion",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function RecruitmentPage() {
  return (
    <ModuleErrorBoundary moduleName="recruitment.title">
      <Suspense fallback={null}>
        <RecruitmentDirectoryView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
