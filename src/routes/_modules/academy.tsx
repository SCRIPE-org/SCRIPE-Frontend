import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/app/(modules)/(workspace-academy)/academy/layout";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";

export const Route = createFileRoute("/_modules/academy")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
