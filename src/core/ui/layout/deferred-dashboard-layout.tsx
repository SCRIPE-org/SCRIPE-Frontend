import { lazy, Suspense, type ReactNode } from "react";

const Dashboard = lazy(() =>
  import("./dashboard-layout").then(({ DashboardLayout }) => ({ default: DashboardLayout })),
);

// A denied route or 404 can use the full shell without loading it on every public page.
export function DeferredDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Dashboard>{children}</Dashboard>
    </Suspense>
  );
}
