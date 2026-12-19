import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/app/(modules)/layout";

export const Route = createFileRoute("/_modules")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});
