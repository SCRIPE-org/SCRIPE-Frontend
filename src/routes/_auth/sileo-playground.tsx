import { createFileRoute, Outlet, notFound } from "@tanstack/react-router";
import Layout from "@/shell/auth/sileo-playground/Layout";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";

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
