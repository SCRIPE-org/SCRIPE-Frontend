import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-party-kernel)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * MergeCandidate Page
 *
 * Server component that imports and renders the MergeCandidate list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { MergeCandidateListView } from "@modules/party-kernel/merge-candidate/src/presentation/views/MergeCandidateListView";

export const Route = createFileRoute("/_modules/party-kernel/merge-candidates")({
  component: MergeCandidatesPage,
  head: () =>
    routeHead({
      title: "Merge Candidates",
      description: "Manage Merge Candidates",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MergeCandidatesPage() {
  return (
    <ModuleErrorBoundary moduleName="mergeCandidate.title">
      <MergeCandidateListView />
    </ModuleErrorBoundary>
  );
}
