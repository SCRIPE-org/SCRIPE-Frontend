import { createFileRoute, Outlet, notFound } from "@tanstack/react-router";
import Layout from "@/app/(auth)/sileo-playground/layout";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";

export const Route = createFileRoute("/_auth/sileo-playground")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
  beforeLoad: () => {
    if (import.meta.env.PROD) throw notFound();
  },
  pendingComponent: Loading,
  errorComponent: PageError,
});
