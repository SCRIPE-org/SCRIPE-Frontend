import { Suspense } from "react";
import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { RecruitmentDirectoryView } from "@modules/hrms/recruitment";

export const metadata: Metadata = {
  title: "Recruitment & Interviews | SCRIPE HRMS",
  description:
    "Candidate pipeline, interview scheduling, evaluations, CV documents, and official employee conversion",
};

export default function RecruitmentPage() {
  return (
    <ModuleErrorBoundary moduleName="recruitment.title">
      <Suspense fallback={null}>
        <RecruitmentDirectoryView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
