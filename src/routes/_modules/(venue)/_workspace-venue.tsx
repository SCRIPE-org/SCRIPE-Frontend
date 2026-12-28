import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/shell/modules/workspace-venue/Layout";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
