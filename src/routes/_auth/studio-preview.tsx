import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";
/**
 * Studio Preview Page — Isolated login page preview for the Customizer Studio
 *
 * This page has NO auth logic. It renders the login UI visuals
 * and receives design token updates via postMessage from the studio.
 */
import { LoginPreviewShell } from "@modules/customization/branding/src/presentation/components/LoginPreviewShell";

export const Route = createFileRoute("/_auth/studio-preview")({
  component: StudioPreviewPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function StudioPreviewPage() {
  return <LoginPreviewShell />;
}
