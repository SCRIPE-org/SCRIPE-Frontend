"use client";

import { ShieldCheck } from "lucide-react";

export interface AuthSecurityNoteProps {
  children: React.ReactNode;
  variant?: "state" | "forgot";
  className?: string;
}

/**
 * Quiet shield-prefixed security notice anchored at the foot of Auth Campus
 * method states and recovery panels.
 */
export function AuthSecurityNote({
  children,
  variant = "state",
  className,
}: AuthSecurityNoteProps) {
  if (variant === "forgot") {
    return (
      <div className={className ? `forgot-note ${className}` : "forgot-note"}>
        <p className="fn">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{children}</span>
        </p>
      </div>
    );
  }

  return (
    <div className={className ? `state-note ${className}` : "state-note"}>
      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
