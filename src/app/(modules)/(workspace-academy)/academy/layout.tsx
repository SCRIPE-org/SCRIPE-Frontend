import React from "react";
import { AcademyWorkspaceGate } from "@modules/academy/shared";

export default function AcademyWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AcademyWorkspaceGate>{children}</AcademyWorkspaceGate>;
}
