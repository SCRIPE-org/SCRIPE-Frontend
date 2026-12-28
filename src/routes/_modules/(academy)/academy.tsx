import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/shell/modules/workspace-academy/academy/Layout";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";

export const Route = createFileRoute("/_modules/(academy)/academy")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});
