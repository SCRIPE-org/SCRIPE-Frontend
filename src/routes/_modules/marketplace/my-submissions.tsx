import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/app/(modules)/(workspace-marketplace)/marketplace/my-submissions/layout";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-marketplace)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";

export const Route = createFileRoute("/_modules/marketplace/my-submissions")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
  head: () =>
    routeHead({
      title: "My Submissions | Marketplace",
      description: "Manage your app submissions and reviews.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
