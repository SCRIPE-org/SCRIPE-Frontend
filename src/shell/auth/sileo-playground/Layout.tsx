import type { ReactNode } from "react";

export const developmentOnly = true;

export default function SileoPlaygroundLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
