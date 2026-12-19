import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/shell/modules/Layout";

export const Route = createFileRoute("/_modules")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});
