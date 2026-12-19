import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const PermissionsView = dynamic(() =>
  import("@modules/identity/permissions").then((m) => ({ default: m.PermissionsView })),
);

export const metadata: Metadata = {
  title: "Permissions",
  description: "View and manage system-wide permission definitions",
};

export default function PermissionsPage() {
  return (
    <ModuleErrorBoundary moduleName="permission.title">
      <PermissionsView />
    </ModuleErrorBoundary>
  );
}
