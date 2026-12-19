import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/app/(account)/layout";

export const Route = createFileRoute("/_account")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});
