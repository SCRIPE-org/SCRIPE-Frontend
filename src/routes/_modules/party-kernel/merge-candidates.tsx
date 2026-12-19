import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-party-kernel/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * MergeCandidate Page
 *
 * TanStack route that imports and renders the MergeCandidate list view.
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
