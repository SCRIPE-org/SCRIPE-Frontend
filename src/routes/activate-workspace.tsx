import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(hub)/loading";
import PageError from "@/app/(hub)/error";
import ActivateWorkspaceView from "@modules/entitlements/activate-workspace/src/presentation/views/ActivateWorkspaceView";

export const Route = createFileRoute("/activate-workspace")({
  component: Page,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function Page() {
  return <ActivateWorkspaceView />;
}
