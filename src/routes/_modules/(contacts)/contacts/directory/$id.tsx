import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ContactProfileView } from "@modules/contacts/contact/src/presentation/views/ContactProfileView";

export const Route = createFileRoute("/_modules/(contacts)/contacts/directory/$id")({
  component: ContactProfilePage,
  head: () =>
    routeHead({
      title: "Contact Profile | SCRIPE",
      description: "Comprehensive contact identity, channels, roles, and relationships.",
    }),
  pendingComponent: DetailRecordPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ContactProfilePage() {
  const params = Route.useParams();
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="contact.profile.title">
      <ContactProfileView contactId={id} />
    </ModuleErrorBoundary>
  );
}
