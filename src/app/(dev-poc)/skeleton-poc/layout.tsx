import type React from "react";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * Isolated dev-only layout guard for the empirical skeleton bakeoff PoC (`/skeleton-poc`).
 * Strictly returns 404 (`notFound()`) in production builds so zero PoC surfaces are ever reachable.
 */
export default function SkeletonPocLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <>{children}</>;
}
