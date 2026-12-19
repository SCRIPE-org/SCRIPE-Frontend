import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/app/(studio)/layout";

export const Route = createFileRoute("/_studio")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});
