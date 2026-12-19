import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const AppListingsView = dynamic(() =>
  import("@modules/marketplace").then((m) => ({ default: m.AppListingsView })),
);

export const metadata: Metadata = {
  title: "App Listings | Marketplace",
  description:
    "Browse and manage all marketplace app listings — publish, feature, and set pricing.",
};

export default function MarketplacePage() {
  return (
    <ModuleErrorBoundary moduleName="marketplace.title">
      <AppListingsView />
    </ModuleErrorBoundary>
  );
}
