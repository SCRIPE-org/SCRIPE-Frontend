import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const CustomizerStudioView = dynamic(() =>
  import("@modules/customization/branding/src/presentation/views/CustomizerStudioView").then(
    (m) => ({ default: m.CustomizerStudioView }),
  ),
);

export const metadata: Metadata = {
  title: "Login Customizer Studio",
  description: "Customize your tenant's login page with live preview",
};

export default function CustomizerPage() {
  return (
    <ModuleErrorBoundary moduleName="studio.title">
      <CustomizerStudioView />
    </ModuleErrorBoundary>
  );
}
