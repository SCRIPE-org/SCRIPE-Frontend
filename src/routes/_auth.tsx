import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/shell/auth/Layout";

export const Route = createFileRoute("/_auth")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});
