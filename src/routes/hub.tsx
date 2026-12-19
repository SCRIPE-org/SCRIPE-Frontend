import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/app/(hub)/hub/layout";
import Loading from "@/app/(hub)/loading";
import PageError from "@/app/(hub)/error";

export const Route = createFileRoute("/hub")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
  pendingComponent: Loading,
  errorComponent: PageError,
});
