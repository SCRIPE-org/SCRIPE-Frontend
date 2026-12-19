import { LoadingRegion } from "@core/ui/loading-region";
import { LegacyHubLaunchpadFallback } from "@modules/home/presentation/legacy-hub/LegacyHubLaunchpadFallback";

/** Route-level Suspense fallback for `/hub/legacy` matching the pre-V05.1 squircle grid. */
export default function LegacyHubLoading() {
  return (
    <LoadingRegion
      loading={true}
      testId="legacy-hub-route-loading"
      className="flex min-h-0 flex-1 flex-col bg-nx-ground"
    >
      <LegacyHubLaunchpadFallback embeddedInLoadingRegion />
    </LoadingRegion>
  );
}
