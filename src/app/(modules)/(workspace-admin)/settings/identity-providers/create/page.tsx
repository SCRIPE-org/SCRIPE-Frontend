import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const IdentityProviderDetailView = dynamic(() =>
  import("@modules/identity/identity-providers").then((m) => ({
    default: m.IdentityProviderDetailView,
  })),
);

export const metadata: Metadata = {
  title: "Create Identity Provider",
  description: "Configure a new external identity provider for SSO",
};

export default function IdentityProviderCreatePage() {
  return (
    <ModuleErrorBoundary moduleName="identityProviders.createTitle">
      <IdentityProviderDetailView />
    </ModuleErrorBoundary>
  );
}
