import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const IdentityProviderDetailView = dynamic(() =>
  import("@modules/identity/identity-providers").then((m) => ({
    default: m.IdentityProviderDetailView,
  })),
);

export const metadata: Metadata = {
  title: "Identity Provider Details",
  description: "View and configure identity provider settings",
};

interface Props {
  params: { id: string };
}

export default function IdentityProviderDetailPage({ params }: Props) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="identityProviders.detailTitle">
      <IdentityProviderDetailView providerId={id} />
    </ModuleErrorBoundary>
  );
}
