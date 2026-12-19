import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const TemplateFormView = dynamic<{ templateId?: string }>(() =>
  import("@modules/communication/templates").then((m) => ({ default: m.TemplateFormView })),
);

export const metadata: Metadata = {
  title: "Edit Template",
  description: "Edit message template details",
};

interface Props {
  params: { id: string };
}

export default function EditTemplatePage({ params }: Props) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="messaging.templates.editTitle">
      <TemplateFormView templateId={id} />
    </ModuleErrorBoundary>
  );
}
