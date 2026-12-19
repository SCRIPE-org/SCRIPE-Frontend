import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { RecruitmentDirectoryView } from "@modules/hrms/recruitment";

export const Route = createFileRoute("/_modules/hrms/recruitment/")({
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
