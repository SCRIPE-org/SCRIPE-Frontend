import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
import { QrApprovePageView } from "@modules/auth/signin/src/presentation/views/QrApprovePageView";

/**
 * /qr-approve — QR Code Sign-in Approval Page (authenticated mobile side).
 *
 * Protected by `shell_authenticated` in `app-route-manifest.ts` so cold-opens refresh
 * session tokens or redirect to `/login?returnPath=...`. Untrusted `?device=` / `?loc=`
 * query parameters are intentionally ignored.
 */

export const Route = createFileRoute("/_auth/qr-approve")({
  component: QrApprovePage,
  head: () =>
    routeHead({
      title: "Approve Sign-in — SCRIPE",
      description: "Approve or reject a QR code sign-in request on your account.",
      robots: { index: false, follow: false },
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});

function QrApprovePage() {
  return <QrApprovePageView />;
}
