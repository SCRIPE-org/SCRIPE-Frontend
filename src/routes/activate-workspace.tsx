import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/hub/Loading";
import PageError from "@/shell/hub/Error";
import ActivateWorkspaceView from "@modules/entitlements/activate-workspace/src/presentation/views/ActivateWorkspaceView";

export const Route = createFileRoute("/activate-workspace")({
  component: Page,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function Page() {
  return <ActivateWorkspaceView />;
}
