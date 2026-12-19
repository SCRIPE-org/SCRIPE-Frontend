import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const RoleDetailView = dynamic(
  () => import("@modules/identity/roles/src/presentation/views/RoleDetailView"),
);

export const metadata: Metadata = {
  title: "Role Details",
  description: "View and manage role permissions and settings",
};

interface Props {
  params: { id: string };
}

export default function RolePage({ params }: Props) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="roles.roleDetails">
      <RoleDetailView roleId={id} />
    </ModuleErrorBoundary>
  );
}
