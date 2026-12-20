"use client";

import React from "react";
import { DetailRow } from "@core/ui/detail-row";

/**
 * Props for displaying account attribute metadata rows with overflow protection.
 */
export interface InfoRowProps {
  icon: React.ReactNode;
  label: string;
  value?: string;
  loading?: boolean;
}

/**
 * Account-setup metadata row delegating layout, truncation, and RTL parity to {@link DetailRow}.
 */
export function InfoRow({ icon, label, value, loading = false }: InfoRowProps) {
  return (
    <DetailRow
      iconNode={icon}
      label={label}
      value={value || "—"}
      loading={loading}
      className="py-1"
    />
  );
}
