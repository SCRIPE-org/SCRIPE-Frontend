import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { SessionDetailView } from "@modules/academy/sessions";

export const metadata: Metadata = { title: "Academy Session Details" };

export default function SessionPage({ params }: { params: { id: string } }) {
  const { id } = params;
  return (
    <ModuleErrorBoundary moduleName="academy.sessions.detail">
      <SessionDetailView id={id} />
    </ModuleErrorBoundary>
  );
}
