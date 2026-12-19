import { createFileRoute, Outlet, notFound } from "@tanstack/react-router";
import Layout from "@/app/(dev-poc)/skeleton-poc/layout";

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
