import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/shell/studio/Layout";

export const Route = createFileRoute("/_studio")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});
