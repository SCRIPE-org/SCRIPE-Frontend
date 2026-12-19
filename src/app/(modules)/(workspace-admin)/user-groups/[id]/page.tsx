import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const UserGroupDetailView = dynamic(() =>
  import("@modules/identity/user-groups/src/presentation/views/UserGroupDetailView").then((m) => ({
    default: m.UserGroupDetailView,
  })),
);

export const metadata: Metadata = {
  title: "User Group Detail",
  description: "View and manage user group details, members, roles, and restrictions",
};

interface Props {
  params: { id: string };
}

export default function UserGroupDetailPage({ params }: Props) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="userGroups.detailTitle">
      <UserGroupDetailView groupId={id} />
    </ModuleErrorBoundary>
  );
}
