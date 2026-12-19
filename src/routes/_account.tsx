import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/shell/account/Layout";

export const Route = createFileRoute("/_account")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});
