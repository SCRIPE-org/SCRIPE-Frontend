import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
import { SsoCallbackView } from "@modules/auth/signin/src/presentation/views/SsoCallbackView";
import { Suspense } from "react";
import { ShellBootstrapSkeleton } from "@core/ui/skeleton-composites";

export const Route = createFileRoute("/_auth/sso/callback")({
  component: SsoCallbackPage,
  head: () =>
    routeHead({
      title: "SSO Login | SCRIPE",
      description: "Processing SSO authentication",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});

function SsoCallbackPage() {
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
      <SsoCallbackView />
    </Suspense>
  );
}
