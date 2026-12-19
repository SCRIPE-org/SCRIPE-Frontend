import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ContactDetailView } from "@modules/crm/contacts";

export const metadata: Metadata = {
  title: "Commercial Contact Context | SCRIPE CRM",
  description:
    "View and manage CRM Contact relationship context, primary account, and linked opportunities.",
};

interface CrmContactDetailPageProps {
  params: { id: string };
}

export default function CrmContactDetailPage({ params }: CrmContactDetailPageProps) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="crmContacts.detail.title">
      <ContactDetailView contactId={id} />
    </ModuleErrorBoundary>
  );
}
