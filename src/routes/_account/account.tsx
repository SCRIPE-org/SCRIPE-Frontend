import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/shell/account/account/Layout";
import Loading from "@/shell/account/Loading";

export const Route = createFileRoute("/_account/account")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
  pendingComponent: Loading,
});
