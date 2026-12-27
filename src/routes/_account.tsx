import { createFileRoute, Outlet } from "@tanstack/react-router";
import Layout from "@/shell/account/Layout";
import { useAppStore } from "@core/store/useAppStore";

export const Route = createFileRoute("/_account")({
  component: AccountShell,
});

function AccountShell() {
  const family = useAppStore((state) => state.principalType);
  const enrolling = useAppStore((state) => state.requireMfaEnrollment);
  // The operational command palette loads account context even while closed.
  if (family === "customer_account" && enrolling) return <Outlet />;
  if (family !== "user") return null;
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}
