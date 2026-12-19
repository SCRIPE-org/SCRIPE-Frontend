import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const OAuthAppsView = dynamic(() =>
  import("@modules/identity/oauth-apps").then((m) => ({
    default: m.OAuthAppsView,
  })),
);

export const metadata: Metadata = {
  title: "OAuth Applications",
  description: "Manage third-party applications that authenticate via SCRIPE (OIDC Server)",
};

export default function OAuthAppsPage() {
  return (
    <ModuleErrorBoundary moduleName="oauthApps.title">
      <OAuthAppsView />
    </ModuleErrorBoundary>
  );
}
