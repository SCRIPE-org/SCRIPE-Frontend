import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/app/(modules)/(workspace-marketplace)/marketplace/my-profile/layout";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-marketplace)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";

export const Route = createFileRoute("/_modules/marketplace/my-profile")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
  head: () =>
    routeHead({
      title: "My Profile | Marketplace",
      description: "Manage your developer profile and organization details.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
