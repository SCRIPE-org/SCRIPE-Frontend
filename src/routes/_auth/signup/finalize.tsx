import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";
import { Suspense } from "react";
// The route renders the Elevate finalize screen (reuses useFinalizeViewModel
// verbatim). The legacy SignupFinalizeView was removed in the G1 cleanup pass.
import { SignupFinalizeScreen } from "@modules/auth/signup/src/presentation/views/SignupFinalizeScreen";

export const Route = createFileRoute("/_auth/signup/finalize")({
  component: SignupFinalizePage,
  head: () =>
    routeHead({
      title: "Finishing your signup — Scripe",
      description: "Confirming your payment and preparing your workspace.",
      robots: { index: false, follow: false },
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});

function SignupFinalizePage() {
  return (
    <Suspense fallback={<Loading />}>
      <SignupFinalizeScreen />
    </Suspense>
  );
}
