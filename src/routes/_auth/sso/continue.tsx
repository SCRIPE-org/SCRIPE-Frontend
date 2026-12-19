import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
import { SsoContinueView } from "@modules/auth/signin/src/presentation/views/SsoContinueView";
import { Suspense } from "react";
import { ShellBootstrapSkeleton } from "@core/ui/skeleton-composites";

export const Route = createFileRoute("/_auth/sso/continue")({
  component: SsoContinuePage,
  head: () =>
    routeHead({
      title: "Continue Sign-In | SCRIPE",
      description: "Completing central SSO sign-in continuation",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});

function SsoContinuePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-nx-ground p-4">
          <div className="w-full max-w-md">
            <ShellBootstrapSkeleton variant="card" />
          </div>
        </div>
      }
    >
      <SsoContinueView />
    </Suspense>
  );
}
