import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const ApiKeyDetailView = dynamic(() =>
  import("@modules/integrations/apikeys").then((m) => ({ default: m.ApiKeyDetailView })),
);

export const metadata: Metadata = {
  title: "API Key Details",
  description: "View API key details, usage, and security settings",
};

export default function ApiKeyDetailPage() {
  return (
    <div className="flex h-full w-full flex-col">
      <ModuleErrorBoundary moduleName="apikeys.detailTitle">
        <ApiKeyDetailView />
      </ModuleErrorBoundary>
    </div>
  );
}
