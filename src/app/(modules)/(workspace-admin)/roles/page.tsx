import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const RolesView = dynamic(() =>
  import("@modules/identity/roles").then((m) => ({ default: m.RolesView })),
);

export const metadata: Metadata = {
  title: "Roles",
  description: "Configure roles and their associated permissions",
};

export default function RolesPage() {
  return (
    <ModuleErrorBoundary moduleName="roles.title">
      <RolesView />
    </ModuleErrorBoundary>
  );
}
