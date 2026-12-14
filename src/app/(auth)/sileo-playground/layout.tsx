import { notFound } from "next/navigation";
import type { ReactNode } from "react";

export const dynamic = "force-dynamic";

/**
 * Defense-in-depth server guard complementing src/proxy.ts so /sileo-playground
 * always returns 404 in production even if middleware were bypassed.
 */
export default function SileoPlaygroundLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <>{children}</>;
}
