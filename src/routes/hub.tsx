import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/shell/hub/hub/Layout";
import Loading from "@/shell/hub/Loading";
import PageError from "@/shell/hub/Error";

export const Route = createFileRoute("/hub")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
  pendingComponent: Loading,
  errorComponent: PageError,
});
