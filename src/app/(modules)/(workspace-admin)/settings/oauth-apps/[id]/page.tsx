import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const OAuthAppDetailView = dynamic(() =>
  import("@modules/identity/oauth-apps").then((m) => ({ default: m.OAuthAppDetailView })),
);

export const metadata: Metadata = {
  title: "OAuth Application Details",
  description: "View and configure OAuth application settings",
};

interface Props {
  params: { id: string };
}

export default function OAuthAppDetailPage({ params }: Props) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="oauthApps.detailTitle">
      <OAuthAppDetailView appId={id} />
    </ModuleErrorBoundary>
  );
}
