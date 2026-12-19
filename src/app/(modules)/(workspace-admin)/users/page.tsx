import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const UsersView = dynamic(() =>
  import("@modules/identity/users/src/presentation/views/UsersView").then((m) => ({
    default: m.UsersView,
  })),
);

export const metadata: Metadata = {
  title: "Users",
  description: "Manage client user accounts and their access within tenants",
};

export default function UsersPage() {
  return (
    <ModuleErrorBoundary moduleName="users.title">
      <UsersView />
    </ModuleErrorBoundary>
  );
}
