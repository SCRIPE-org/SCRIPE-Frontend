import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
import { Suspense } from "react";
import { ShellBootstrapSkeleton } from "@core/ui/skeleton-composites";
import SamlAcsCallbackView from "@modules/auth/signin/src/presentation/views/SamlAcsCallbackView";

export const Route = createFileRoute("/_auth/sso/saml/callback")({
  component: SamlCallbackPage,
  head: () =>
    routeHead({
      title: "SAML Redirecting | SCRIPE",
      description: "Processing your SAML Sign-in...",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});

function SamlCallbackPage() {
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
      <SamlAcsCallbackView />
    </Suspense>
  );
}
