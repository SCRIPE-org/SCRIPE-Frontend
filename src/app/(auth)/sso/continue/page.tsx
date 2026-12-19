import type { Metadata } from "@core/routing/metadata";
import { SsoContinueView } from "@modules/auth/signin/src/presentation/views/SsoContinueView";
import { Suspense } from "react";
import { ShellBootstrapSkeleton } from "@core/ui/skeleton-composites";

export const metadata: Metadata = {
  title: "Continue Sign-In | SCRIPE",
  description: "Completing central SSO sign-in continuation",
};

export default function SsoContinuePage() {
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
