import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const AdminsView = dynamic(() =>
  import("@modules/identity/admin").then((m) => ({ default: m.AdminsView })),
);

export const metadata: Metadata = {
  title: "Admins",
  description: "Manage system administrators and their access levels",
};

export default function AdminsPage() {
  return (
    <ModuleErrorBoundary moduleName="admin.title">
      <AdminsView />
    </ModuleErrorBoundary>
  );
}
