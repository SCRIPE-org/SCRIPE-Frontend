import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const IdentityProvidersView = dynamic(() =>
  import("@modules/identity/identity-providers").then((m) => ({
    default: m.IdentityProvidersView,
  })),
);

export const metadata: Metadata = {
  title: "Identity Providers",
  description: "Configure external SSO identity providers (OIDC, OAuth2, SAML)",
};

export default function IdentityProvidersPage() {
  return (
    <ModuleErrorBoundary moduleName="identityProviders.title">
      <IdentityProvidersView />
    </ModuleErrorBoundary>
  );
}
