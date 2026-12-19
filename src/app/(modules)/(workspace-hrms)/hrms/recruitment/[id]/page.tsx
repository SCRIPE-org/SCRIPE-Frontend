import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CandidateProfileView } from "@modules/hrms/recruitment";

export const metadata: Metadata = {
  title: "Candidate Profile | SCRIPE HRMS",
  description:
    "View candidate profile, interview rounds, documents, activity timeline, and employee conversion",
};

interface CandidateProfilePageProps {
  params: { id: string };
}

export default function CandidateProfilePage({ params }: CandidateProfilePageProps) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="recruitment.profile.title">
      <CandidateProfileView candidateId={id} />
    </ModuleErrorBoundary>
  );
}
