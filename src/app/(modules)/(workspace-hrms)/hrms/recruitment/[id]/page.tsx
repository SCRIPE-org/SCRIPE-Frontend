import { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CandidateProfileView } from "@modules/hrms/recruitment";

export const metadata: Metadata = {
  title: "Candidate Profile | SCRIPE HRMS",
  description:
    "View candidate profile, interview rounds, documents, activity timeline, and employee conversion",
};

interface CandidateProfilePageProps {
  params: Promise<{ id: string }>;
}

export default async function CandidateProfilePage({
  params,
}: CandidateProfilePageProps) {
  const { id } = await params;

  return (
    <ModuleErrorBoundary moduleName="recruitment.profile.title">
      <CandidateProfileView candidateId={id} />
    </ModuleErrorBoundary>
  );
}
