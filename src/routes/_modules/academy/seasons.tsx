import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademySeasonsView } from "@modules/academy/seasons/src/presentation/views/AcademySeasonsView";

export const Route = createFileRoute("/_modules/academy/seasons")({
  validateSearch: (search): { seasonId?: string; tab?: "overview" | "settings" } => {
    const seasonId = Array.isArray(search.seasonId) ? search.seasonId[0] : search.seasonId;
    const tab = Array.isArray(search.tab) ? search.tab[0] : search.tab;
    return {
      seasonId: typeof seasonId === "string" && seasonId ? seasonId : undefined,
      tab: tab === "settings" || tab === "overview" ? tab : undefined,
    };
  },
  component: SeasonsPage,
  head: () =>
    routeHead({
      title: "Academy Seasons",
      description: "Manage academy terms and delivery seasons.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function SeasonsPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.seasons">
      <AcademySeasonsView />
    </ModuleErrorBoundary>
  );
}
