/**
 * MergeCandidate Page
 *
 * Server component that imports and renders the MergeCandidate list view.
 */
import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { MergeCandidateListView } from "@modules/party-kernel/merge-candidate/src/presentation/views/MergeCandidateListView";

export const metadata: Metadata = {
  title: "Merge Candidates",
  description: "Manage Merge Candidates",
};

export default function MergeCandidatesPage() {
  return (
    <ModuleErrorBoundary moduleName="mergeCandidate.title">
      <MergeCandidateListView />
    </ModuleErrorBoundary>
  );
}
