import { createFileRoute, Outlet, notFound } from "@tanstack/react-router";
import Layout from "@/shell/dev-poc/skeleton-poc/Layout";

export const Route = createFileRoute("/skeleton-poc")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
  beforeLoad: () => {
    if (import.meta.env.PROD) throw notFound();
  },
});
