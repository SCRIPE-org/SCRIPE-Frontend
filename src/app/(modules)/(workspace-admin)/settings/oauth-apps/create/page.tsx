import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const OAuthAppDetailView = dynamic(() =>
  import("@modules/identity/oauth-apps").then((m) => ({ default: m.OAuthAppDetailView })),
);

export const metadata: Metadata = {
  title: "Create OAuth Application",
  description: "Register a new third-party OAuth application",
};

export default function OAuthAppCreatePage() {
  return (
    <ModuleErrorBoundary moduleName="oauthApps.createTitle">
      <OAuthAppDetailView />
    </ModuleErrorBoundary>
  );
}
