import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(studio)/loading";
import PageError from "@/app/(studio)/error";
import { CustomizerStudioView } from "@modules/customization/branding/src/presentation/views/CustomizerStudioView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_studio/customizer")({
  component: CustomizerPage,
  head: () =>
    routeHead({
      title: "Login Customizer Studio",
      description: "Customize your tenant's login page with live preview",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});

function CustomizerPage() {
  return (
    <ModuleErrorBoundary moduleName="studio.title">
      <CustomizerStudioView />
    </ModuleErrorBoundary>
  );
}
