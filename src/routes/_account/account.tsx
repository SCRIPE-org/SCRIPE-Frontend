import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/app/(account)/account/layout";
import Loading from "@/app/(account)/loading";

export const Route = createFileRoute("/_account/account")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
  pendingComponent: Loading,
});
