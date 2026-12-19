import type { ReactNode } from "react";

export const developmentOnly = true;

export default function SkeletonPocLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
