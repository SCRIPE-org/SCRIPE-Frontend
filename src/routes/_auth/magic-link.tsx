import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";
import { Suspense } from "react";
import { MagicLinkCallbackView } from "@modules/auth/signin/src/presentation/views/MagicLinkCallbackView";

export const Route = createFileRoute("/_auth/magic-link")({
  component: MagicLinkPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function MagicLinkPage() {
  return (
    <Suspense>
      <MagicLinkCallbackView />
    </Suspense>
  );
}
